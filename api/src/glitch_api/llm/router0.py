"""Router0Provider — one ``POST {GLITCH_LLM_BASE_URL}/chat/completions`` per ``complete()``.

router0 is our OpenAI-compatible LLM gateway; every LLM call goes through it.

- Plain OpenAI chat-completions body: ``model``, ``messages``, ``max_tokens`` and, for
  structured output, ``response_format``. No ``temperature``: current Claude models
  (e.g. claude-haiku-5-5) reject sampling parameters upstream.
- Total budget ``request.timeout_s`` (default 7 s) enforced around the whole request.
- ``max_tokens`` bounded by ``GLITCH_LLM_MAX_OUTPUT_TOKENS``.
- Zero app-level retries (spec: free-write latency budget).
- Error messages are fixed, actionable strings; never the key, the prompt or raw output.
"""

from __future__ import annotations

import asyncio
import time
from typing import Any, Literal

import httpx

from glitch_api.config import Settings
from glitch_api.llm.base import (
    LLMAuthError,
    LLMError,
    LLMInvalidOutputError,
    LLMModelNotFoundError,
    LLMProviderError,
    LLMRateLimitError,
    LLMRequest,
    LLMResult,
    LLMTimeoutError,
)

MISSING_KEY_MESSAGE = "GLITCH_LLM_API_KEY missing — add the router0 key to .env"
AUTH_MESSAGE = "router0 key rejected — check GLITCH_LLM_API_KEY in .env"
MODEL_MESSAGE = "model not found — check GLITCH_LLM_MODEL"
RATE_MESSAGE = "router0 rate limit hit"
TIMEOUT_MESSAGE = "router0 did not answer within the time budget"
NETWORK_MESSAGE = "could not reach router0"


def _error_detail(payload: Any) -> str:
    if isinstance(payload, dict):
        err = payload.get("error")
        if isinstance(err, dict):
            return str(err.get("message", ""))[:300].lower()
    return ""


def classify_status(status: int, detail: str, model: str) -> LLMError:
    """Map an upstream HTTP status (+ lower-cased error text) to an LLMError."""
    if status in (401, 403):
        return LLMAuthError(AUTH_MESSAGE, status=status, model=model)
    if status == 404 or "model not found" in detail or "not a valid model" in detail:
        return LLMModelNotFoundError(MODEL_MESSAGE, status=status, model=model)
    if status == 408:
        return LLMTimeoutError(TIMEOUT_MESSAGE, status=status, model=model)
    if status == 429:
        return LLMRateLimitError(RATE_MESSAGE, status=status, model=model)
    return LLMProviderError(f"router0 returned HTTP {status}", status=status, model=model)


def _as_int(value: Any) -> int:
    try:
        return max(0, int(value or 0))
    except (TypeError, ValueError):
        return 0


class Router0Provider:
    name: Literal["router0"] = "router0"

    def __init__(
        self,
        settings: Settings,
        *,
        transport: httpx.AsyncBaseTransport | None = None,
        client: httpx.AsyncClient | None = None,
    ) -> None:
        if not settings.has_llm_key:
            raise LLMAuthError(MISSING_KEY_MESSAGE)
        self.settings = settings
        self.model = settings.llm_model
        self.url = settings.llm_base_url.rstrip("/") + "/chat/completions"
        self._client = client or httpx.AsyncClient(transport=transport, timeout=settings.llm_timeout_s)

    def _headers(self) -> dict[str, str]:
        key = self.settings.llm_api_key
        assert key is not None
        return {
            "Authorization": f"Bearer {key.get_secret_value()}",
            "Content-Type": "application/json",
        }

    def build_body(self, request: LLMRequest) -> dict[str, Any]:
        body: dict[str, Any] = {
            "model": self.model,
            "messages": [m.model_dump() for m in request.messages],
            "max_tokens": min(request.max_tokens, self.settings.llm_max_output_tokens),
        }
        if request.json_schema is not None:
            if self.settings.llm_response_format == "json_schema":
                body["response_format"] = {
                    "type": "json_schema",
                    "json_schema": {"name": request.schema_name, "strict": True, "schema": request.json_schema},
                }
            else:
                body["response_format"] = {"type": "json_object"}
        return body

    async def complete(self, request: LLMRequest) -> LLMResult:
        body = self.build_body(request)
        timeout = request.timeout_s
        start = time.perf_counter()
        try:
            resp = await asyncio.wait_for(
                self._client.post(self.url, json=body, headers=self._headers(), timeout=timeout),
                timeout=timeout,
            )
        except (TimeoutError, httpx.TimeoutException) as exc:
            raise LLMTimeoutError(TIMEOUT_MESSAGE, model=self.model) from exc
        except httpx.HTTPError as exc:
            raise LLMProviderError(f"{NETWORK_MESSAGE} ({type(exc).__name__})", model=self.model) from exc
        latency_ms = round((time.perf_counter() - start) * 1000, 2)

        try:
            payload = resp.json()
        except ValueError:
            payload = None

        if resp.status_code != 200:
            raise classify_status(resp.status_code, _error_detail(payload), self.model)
        if not isinstance(payload, dict):
            raise LLMInvalidOutputError("router0 returned a non-JSON body", model=self.model)
        if "error" in payload:
            # Defensive: a gateway can answer 200 with an error object.
            err = payload["error"] if isinstance(payload["error"], dict) else {}
            code = err.get("code")
            raise classify_status(code if isinstance(code, int) else 502, _error_detail(payload), self.model)

        choices = payload.get("choices")
        if not isinstance(choices, list) or not choices or not isinstance(choices[0], dict):
            raise LLMInvalidOutputError("router0 returned no choices", model=self.model)
        message = choices[0].get("message")
        content = message.get("content") if isinstance(message, dict) else None
        if not isinstance(content, str) or not content.strip():
            raise LLMInvalidOutputError("router0 returned empty content", model=self.model)

        usage = payload.get("usage") if isinstance(payload.get("usage"), dict) else {}
        model_used = payload.get("model")
        return LLMResult(
            text=content,
            provider="router0",
            model_requested=self.model,
            model_used=str(model_used) if isinstance(model_used, str) and model_used else self.model,
            prompt_tokens=_as_int(usage.get("prompt_tokens")),
            completion_tokens=_as_int(usage.get("completion_tokens")),
            latency_ms=latency_ms,
        )

    async def aclose(self) -> None:
        await self._client.aclose()
