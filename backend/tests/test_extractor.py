from __future__ import annotations

import asyncio
from typing import Any

from app.extractor import _YOUTUBE_FALLBACK_CLIENTS, YtDlpService
from app.url_policy import Platform


def test_tiktok_extraction_uses_ytdlp(monkeypatch, base_settings, media_info: dict[str, Any]) -> None:
    service = YtDlpService(base_settings)
    calls: list[tuple[str, Platform | None]] = []

    def forbidden_fast_path(*args, **kwargs):
        raise AssertionError("TikTok extraction must not use a third-party metadata API")

    async def fake_run_json(url: str, platform: Platform | None = None, **kwargs):
        calls.append((url, platform))
        return media_info

    monkeypatch.setattr(service, "_resolve_tiktok_fast", forbidden_fast_path, raising=False)
    monkeypatch.setattr(service, "_run_json", fake_run_json)

    result = asyncio.run(
        service.extract("https://www.tiktok.com/@creator/video/123456789", Platform.TIKTOK)
    )

    assert result.platform is Platform.TIKTOK
    assert calls == [("https://www.tiktok.com/@creator/video/123456789", Platform.TIKTOK)]


def test_youtube_uses_po_token_provider_and_client_order(base_settings) -> None:
    service = YtDlpService(base_settings)

    base_args = service._base_args()
    assert "--extractor-args" in base_args
    assert "youtubepot-bgutilhttp:base_url=http://127.0.0.1:4416" in base_args

    platform_args = service._platform_args(
        "https://www.youtube.com/watch?v=abcdefghijk", Platform.YOUTUBE
    )
    # The default client is the fast one; broader clients are only used as a fallback.
    assert "youtube:player_client=web_safari" in platform_args
    assert _YOUTUBE_FALLBACK_CLIENTS == "mweb,tv,web_safari"

