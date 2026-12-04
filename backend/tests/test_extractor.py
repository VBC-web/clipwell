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


def test_youtube_audio_download_retries_with_fallback_client(
    tmp_path, base_settings
) -> None:
    script = tmp_path / "fallback_ytdlp.py"
    script.write_text(
        "import sys\n"
        "from pathlib import Path\n"
        "args = sys.argv[1:]\n"
        "if 'youtube:player_client=web_safari' in args:\n"
        "    print('ERROR: [youtube] abc: No video formats found!', file=sys.stderr)\n"
        "    raise SystemExit(1)\n"
        "target = Path(args[args.index('-o') + 1].replace('%(ext)s', 'webm'))\n"
        "target.parent.mkdir(parents=True, exist_ok=True)\n"
        "target.write_bytes(b'audio-bytes')\n"
        "print('[download] 100.0% of 1.00KiB in 00:00')\n"
        "raise SystemExit(0)\n",
        encoding="utf-8",
    )
    settings = base_settings.model_copy(update={"ytdlp_path": str(script)})
    service = YtDlpService(settings)

    result = asyncio.run(
        service.download_audio(
            "https://www.youtube.com/watch?v=abcdefghijk",
            Platform.YOUTUBE,
            tmp_path / "audio-work",
            timeout=10,
        )
    )

    assert result.name == "audio.webm"
    assert result.read_bytes() == b"audio-bytes"

