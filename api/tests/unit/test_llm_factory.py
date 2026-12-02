"""Provider selection."""

from __future__ import annotations

from glitch_api.llm.factory import build_provider, get_provider, reset_provider
from glitch_api.llm.fake import FakeProvider
from glitch_api.llm.router0 import Router0Provider


def test_auto_without_key_selects_fake(make_settings) -> None:
    provider = build_provider(make_settings())
    assert isinstance(provider, FakeProvider)
    assert provider.name == "fake"


def test_auto_with_key_selects_router0(make_settings) -> None:
    provider = build_provider(make_settings(llm_api_key="r0-test"))
    assert isinstance(provider, Router0Provider)
    assert provider.name == "router0"
    assert provider.model == "claude-haiku-4-5"
    assert provider.url == "https://api.router0.smalltech.in/v1/chat/completions"


def test_forcing_router0_uses_the_configured_model(make_settings) -> None:
    provider = build_provider(make_settings(llm_provider="router0", llm_api_key="r0-test", llm_model="claude-sonnet-5-5"))
    assert isinstance(provider, Router0Provider) and provider.model == "claude-sonnet-5-5"


def test_fake_latency_is_passed_through(make_settings) -> None:
    provider = build_provider(make_settings(fake_latency_ms=25))
    assert isinstance(provider, FakeProvider) and provider.latency_ms == 25


def test_get_provider_is_a_resettable_singleton(make_settings) -> None:
    settings = make_settings()
    try:
        assert get_provider(settings) is get_provider(settings)
        first = get_provider(settings)
        reset_provider()
        assert get_provider(settings) is not first
    finally:
        reset_provider()
