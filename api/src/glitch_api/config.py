"""Settings (prefix ``GLITCH_``) read from the repo-root ``.env`` plus real env vars.

The ``.env`` path is resolved from this file's location, never the CWD, so every runner
(``uv run`` in ``api/``, Playwright's ``cd ../api``, Docker) sees the same file.
"""

from __future__ import annotations

import os
from pathlib import Path
from typing import Any, Literal

from fastapi import Request
from pydantic import SecretStr, field_validator, model_validator
from pydantic_settings import BaseSettings, SettingsConfigDict

from glitch_api.llm.base import FAKE_MODEL_SLUG

# api/src/glitch_api/config.py → parents[3] is the repo root.
REPO_ROOT: Path = Path(__file__).resolve().parents[3]
ROOT_ENV_FILE: Path = REPO_ROOT / ".env"

DEFAULT_CORS_ORIGINS = (
    "https://glitch.smalltech.in,"
    "https://smalltechorg.github.io,"
    "http://127.0.0.1:8090,http://localhost:8090,"
    "http://127.0.0.1:8092,http://localhost:8092"
)

ProviderChoice = Literal["auto", "router0", "fake"]
ResolvedProvider = Literal["router0", "fake"]

# router0: our OpenAI-compatible LLM gateway (POST {base}/chat/completions).
DEFAULT_LLM_BASE_URL = "https://api.router0.smalltech.in/v1"
# claude-haiku-4-5, not claude-haiku-5-5: through router0, Haiku 5.5 always thinks before it
# answers (the gateway has no switch to turn that off). The thinking eats the 700-token
# answer budget, and with a bigger budget about a third of calls overrun the 7 s limit.
DEFAULT_LLM_MODEL = "claude-haiku-4-5"


class ConfigError(RuntimeError):
    """Invalid configuration detected at startup. Messages never contain secret values."""


def _split_csv(value: str) -> list[str]:
    return [part.strip() for part in value.split(",") if part.strip()]


class Settings(BaseSettings):
    model_config = SettingsConfigDict(
        env_prefix="GLITCH_",
        env_file=ROOT_ENV_FILE,
        env_file_encoding="utf-8",
        extra="ignore",
    )

    env: Literal["dev", "prod"] = "dev"
    host: str = "127.0.0.1"
    port: int = 8787
    llm_provider: ProviderChoice = "auto"
    # All LLM traffic goes through router0 (OpenAI-compatible chat completions).
    llm_api_key: SecretStr | None = None
    llm_base_url: str = DEFAULT_LLM_BASE_URL
    llm_model: str = DEFAULT_LLM_MODEL
    llm_response_format: Literal["json_schema", "json_object"] = "json_schema"
    llm_timeout_s: float = 7.0
    llm_max_output_tokens: int = 700
    device_daily_cap: int = 10
    global_daily_cap: int = 500
    cors_origins: str = DEFAULT_CORS_ORIGINS
    log_level: Literal["DEBUG", "INFO", "WARNING", "ERROR"] = "INFO"
    log_file: str | None = None
    fake_latency_ms: int = 0
    # First play of a content game draws at random from v3 + the cached case files (no
    # generation, no energy). E2E turns it off so first plays stay deterministic v3.
    first_play_random: bool = True
    # Phase 2: shared blob store (scenario cache; durable counters from slice P2-D2).
    blob_backend: Literal["local", "gcs"] = "local"
    cache_dir: str = "api/.cache"  # relative paths resolve against the repo root
    gcs_bucket: str | None = None
    blob_prefix: str = ""  # optional key prefix inside the bucket / cache dir

    # ---- normalisation -------------------------------------------------------------
    @field_validator(
        "env",
        "llm_provider",
        "llm_response_format",
        "log_level",
        "blob_backend",
        mode="before",
    )
    @classmethod
    def _strip_enum(cls, value: Any) -> Any:
        """Drop inline ``# comments`` and whitespace that .env editors leave behind."""
        if isinstance(value, str):
            value = value.split("#", 1)[0].strip()
        return value

    @field_validator("log_level", mode="before")
    @classmethod
    def _upper_level(cls, value: Any) -> Any:
        return value.upper() if isinstance(value, str) else value

    @field_validator("llm_api_key", mode="before")
    @classmethod
    def _blank_key_is_none(cls, value: Any) -> Any:
        if isinstance(value, SecretStr):
            value = value.get_secret_value()
        if isinstance(value, str) and not value.strip():
            return None
        if isinstance(value, str):
            return value.strip()
        return value

    @field_validator("log_file", "gcs_bucket", mode="before")
    @classmethod
    def _blank_log_file_is_none(cls, value: Any) -> Any:
        if isinstance(value, str) and not value.strip():
            return None
        return value

    @model_validator(mode="after")
    def _cloud_run_port(self) -> Settings:
        """Cloud Run injects ``PORT``; it wins only when ``GLITCH_PORT`` is not set."""
        if "port" not in self.model_fields_set:
            cloud_port = os.environ.get("PORT", "").strip()
            if cloud_port:
                self.port = int(cloud_port)
        return self

    # ---- derived -------------------------------------------------------------------
    @property
    def has_llm_key(self) -> bool:
        return self.llm_api_key is not None and bool(self.llm_api_key.get_secret_value())

    @property
    def resolved_provider(self) -> ResolvedProvider:
        """The provider. ``auto``: router0 when GLITCH_LLM_API_KEY is set, else the demo."""
        if self.llm_provider == "auto":
            return "router0" if self.has_llm_key else "fake"
        return self.llm_provider

    @property
    def primary_model(self) -> str:
        """Model id the provider calls (what /health reports)."""
        return self.llm_model if self.resolved_provider == "router0" else FAKE_MODEL_SLUG

    @property
    def cors_origin_list(self) -> list[str]:
        return _split_csv(self.cors_origins)

    @property
    def cache_path(self) -> Path:
        """``GLITCH_CACHE_DIR`` as an absolute path (relative = from the repo root)."""
        path = Path(self.cache_dir).expanduser()
        return path if path.is_absolute() else REPO_ROOT / path

    def startup_check(self) -> None:
        """Raise ConfigError for configurations the server must refuse to boot with."""
        if self.llm_provider == "router0" and not self.has_llm_key:
            raise ConfigError(
                "GLITCH_LLM_PROVIDER=router0 but GLITCH_LLM_API_KEY is missing — add it to .env"
            )
        if self.blob_backend == "gcs" and not self.gcs_bucket:
            raise ConfigError(
                "GLITCH_BLOB_BACKEND=gcs but GLITCH_GCS_BUCKET is missing — set it in .env "
                "or in the deploy command's --set-env-vars"
            )
        if self.env == "prod" and self.resolved_provider == "fake":
            raise ConfigError(
                "GLITCH_ENV=prod cannot run the fake demo provider — set GLITCH_LLM_API_KEY "
                "(the router0 key)"
            )
        if self.env == "prod" and self.blob_backend != "gcs":
            # Cloud Run's filesystem is ephemeral: a local backend would lose the durable
            # energy counters and the scenario cache on every cold start / redeploy.
            raise ConfigError(
                "GLITCH_ENV=prod requires GLITCH_BLOB_BACKEND=gcs and GLITCH_GCS_BUCKET=<bucket> "
                "(the local backend loses counters + scenario cache on every Cloud Run cold start) — "
                "set them in .env or in the deploy command's --set-env-vars (see README → Deploy)"
            )


_settings: Settings | None = None


def get_settings() -> Settings:
    global _settings
    if _settings is None:
        _settings = Settings()
    return _settings


def reset_settings() -> None:
    global _settings
    _settings = None


def app_settings(request: Request) -> Settings:
    """FastAPI dependency: the Settings instance the running app was created with."""
    return request.app.state.settings
