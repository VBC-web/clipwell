from __future__ import annotations

import asyncio
import json
from pathlib import Path
from typing import Any

import pytest

from app.extractor import (
    _YOUTUBE_FALLBACK_CLIENTS,
    YtDlpService,
    _classify_error,
    _unwrap_single_post,
)
from app.errors import AppError
from app.formats import OptionPlan
from app.url_policy import Platform


@pytest.mark.parametrize(
    ("stderr", "expected_code"),
    [
        (
            "ERROR: [youtube] abc: Sign in to confirm you're not a bot. Use --cookies-from-browser",
            "platform_blocked",
        ),
        (
            "ERROR: [youtube] abc: PoTokenProviderError: bgutil provider rejected request",
            "platform_blocked",
        ),
        (
            "ERROR: [youtube] abc: Video unavailable. This video is private",
            "private_media",
        ),
        (
            "ERROR: [youtube] abc: Sign in to confirm your age. This video may be inappropriate for some users.",
            "restricted_media",
        ),
        (
            "ERROR: [youtube] abc: Requested format is not available",
            "unsupported_media",
        ),
        (
            "ERROR: [youtube] abc: bgutil script provider timed out after 15.0 seconds",
            "extract_timeout",
        ),
    ],
)
def test_ytdlp_errors_map_to_client_safe_messages(stderr: str, expected_code: str) -> None:
    error = _classify_error(stderr)
    assert error.code == expected_code
    # Raw yt-dlp output must never reach the client.
    assert "ERROR" not in error.message
    assert "--cookies" not in error.message
    assert "PoTokenProviderError" not in error.message


def test_multi_media_tweet_collapses_to_its_first_item() -> None:
    """A tweet with several photos/videos arrives as a playlist of one status."""
    url = "https://x.com/creator/status/1234567890"
    playlist = {
        "_type": "playlist",
        "entries": [
            {"id": "1", "webpage_url": url, "formats": [{"url": "https://video.twimg.com/1.mp4"}]},
            {"id": "2", "webpage_url": url, "formats": [{"url": "https://video.twimg.com/2.mp4"}]},
        ],
    }
    info = _unwrap_single_post(playlist, url)
    assert info["id"] == "1"
    assert info["formats"][0]["url"].endswith("1.mp4")


def test_real_playlists_are_left_untouched() -> None:
    playlist = {
        "_type": "playlist",
        "entries": [
            {"webpage_url": "https://youtu.be/aaa"},
            {"webpage_url": "https://youtu.be/bbb"},
        ],
    }
    assert _unwrap_single_post(playlist, "https://www.youtube.com/playlist?list=PL1") is playlist


def test_twitter_download_asks_for_only_the_first_media_item(base_settings) -> None:
    service = YtDlpService(base_settings)
    args = service._platform_args("https://x.com/creator/status/1234567890", Platform.TWITTER)
    assert args[args.index("--playlist-items") + 1] == "1"
    assert "--playlist-items" not in service._platform_args(
        "https://www.instagram.com/p/abc123/", Platform.INSTAGRAM
    )


def test_extract_serves_the_first_item_of_a_carousel_tweet(
    monkeypatch, base_settings, media_info: dict[str, Any]
) -> None:
    service = YtDlpService(base_settings)
    url = "https://x.com/creator/status/1234567890"
    playlist = {
        "_type": "playlist",
        "entries": [
            dict(media_info, id="1", title="First photo", webpage_url=url),
            dict(media_info, id="2", title="Second photo", webpage_url=url),
        ],
    }

    async def fake_run_json(request_url: str, platform: Platform | None = None, **kwargs):
        return playlist

    monkeypatch.setattr(service, "_run_json", fake_run_json)
    result = asyncio.run(service.extract(url, Platform.TWITTER))
    assert result.title == "First photo"
    assert result.platform is Platform.TWITTER


def test_playlist_guard_does_not_reject_a_carousel_tweet(base_settings, media_info: dict[str, Any]) -> None:
    """The playlist guard runs inside _run_json, before extract() can unwrap.

    The fixture below stands in for yt-dlp: it is what a real multi-media
    tweet returns, so this covers the subprocess path end to end.
    """

    url = "https://x.com/creator/status/1234567890"
    fixture = Path(str(base_settings.ytdlp_path)).with_name("fixture.json")
    playlist = {
        "_type": "playlist",
        "title": "Carousel post",
        "entries": [dict(media_info, id="1", title="First photo", webpage_url=url)],
    }
    fixture.write_text(json.dumps(playlist), encoding="utf-8")

    service = YtDlpService(base_settings)
    result = asyncio.run(service.extract(url, Platform.TWITTER))
    assert result.title == "First photo"
    assert result.options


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


def test_twitch_and_kick_skip_duration_limit(base_settings, media_info: dict[str, Any]) -> None:
    settings = base_settings.model_copy(update={"max_duration_seconds": 4 * 3600})
    service = YtDlpService(settings)
    long_info = dict(media_info, duration=12 * 3600)

    async def fake_run_json(url: str, platform: Platform | None = None, **kwargs):
        return long_info

    service._run_json = fake_run_json  # type: ignore[method-assign]

    for platform, url in (
        (Platform.TWITCH, "https://www.twitch.tv/videos/123456"),
        (Platform.KICK, "https://kick.com/channel?video=abc123"),
    ):
        result = asyncio.run(service.extract(url, platform))
        assert result.duration_seconds == 12 * 3600

    with pytest.raises(AppError) as excinfo:
        asyncio.run(
            service.extract(
                "https://www.youtube.com/watch?v=abcdefghijk", Platform.YOUTUBE
            )
        )
    assert excinfo.value.code == "media_too_long"


def test_unlimited_platform_downloads_skip_size_cap(tmp_path, base_settings) -> None:
    script = tmp_path / "big_ytdlp.py"
    script.write_text(
        "import sys\n"
        "from pathlib import Path\n"
        "args = sys.argv[1:]\n"
        "template = Path(args[args.index('-o') + 1])\n"
        "workdir = template.parent\n"
        "workdir.mkdir(parents=True, exist_ok=True)\n"
        "(workdir / 'args.txt').write_text('\\n'.join(args), encoding='utf-8')\n"
        "target = Path(str(template).replace('%(ext)s', 'mp4'))\n"
        "target.write_bytes(b'x' * (2 * 1024 * 1024))\n"
        "print('[download] 100.0% of 2.00MiB')\n"
        "raise SystemExit(0)\n",
        encoding="utf-8",
    )
    settings = base_settings.model_copy(
        update={"ytdlp_path": str(script), "max_file_size_mb": 1}
    )
    service = YtDlpService(settings)
    plan = OptionPlan(
        id="v720",
        kind="video",
        label="720p",
        ext="mp4",
        selector="best[height<=720]",
    )

    workdir = tmp_path / "twitch-work"
    result = asyncio.run(
        service.download(
            "https://www.twitch.tv/videos/123456",
            plan,
            workdir,
            lambda percent, eta=None: None,
            platform=Platform.TWITCH,
        )
    )

    assert result.stat().st_size == 2 * 1024 * 1024
    recorded = (workdir / "args.txt").read_text(encoding="utf-8").splitlines()
    assert "--max-filesize" not in recorded

    with pytest.raises(AppError) as excinfo:
        asyncio.run(
            service.download(
                "https://www.youtube.com/watch?v=abcdefghijk",
                plan,
                tmp_path / "youtube-work",
                lambda percent, eta=None: None,
                platform=Platform.YOUTUBE,
            )
        )
    assert excinfo.value.code == "file_too_large"


def test_youtube_uses_po_token_provider_and_client_order(base_settings) -> None:
    service = YtDlpService(base_settings)

    base_args = service._base_args()
    assert "--extractor-args" not in base_args

    platform_args = service._platform_args(
        "https://www.youtube.com/watch?v=abcdefghijk", Platform.YOUTUBE
    )
    assert "--extractor-args" in platform_args
    assert "youtubepot-bgutilhttp:base_url=http://127.0.0.1:4416" in platform_args
    # The HTTP provider is the only supported path; the packaged script
    # providers must be pointed away so yt-dlp never spawns Deno to check them.
    assert any(
        arg.startswith("youtubepot-bgutilscript:server_home=") for arg in platform_args
    )
    # yt-dlp's own client order is the default: forcing one client can return
    # no playable formats and forces an expensive second fetch.
    assert not any(arg.startswith("youtube:player_client=") for arg in platform_args)
    assert _YOUTUBE_FALLBACK_CLIENTS == "mweb,tv,web_safari"

    # An explicit override is still honoured when an operator sets it.
    overridden = service._platform_args(
        "https://www.youtube.com/watch?v=abcdefghijk",
        Platform.YOUTUBE,
        player_client="web_safari",
    )
    assert "youtube:player_client=web_safari" in overridden

    # Other platforms must not receive YouTube-only extractor arguments.
    tiktok_args = service._platform_args(
        "https://www.tiktok.com/@creator/video/123456789", Platform.TIKTOK
    )
    assert not any("youtubepot" in arg for arg in tiktok_args)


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


def test_youtube_download_reuses_extraction_client(tmp_path, base_settings) -> None:
    script = tmp_path / "client_ytdlp.py"
    script.write_text(
        "import sys\n"
        "from pathlib import Path\n"
        "args = sys.argv[1:]\n"
        "if 'youtube:player_client=web_safari' in args:\n"
        "    print('ERROR: [youtube] abc: Sign in to confirm you are not a bot', file=sys.stderr)\n"
        "    raise SystemExit(1)\n"
        "target = Path(args[args.index('-o') + 1].replace('%(ext)s', 'mp4'))\n"
        "target.parent.mkdir(parents=True, exist_ok=True)\n"
        "target.write_bytes(b'video-bytes')\n"
        "print('[download] 100.0% of 1.00KiB')\n"
        "raise SystemExit(0)\n",
        encoding="utf-8",
    )
    settings = base_settings.model_copy(update={"ytdlp_path": str(script)})
    service = YtDlpService(settings)
    plan = OptionPlan(
        id="v360",
        kind="video",
        label="360p",
        ext="mp4",
        selector="best[height<=360]",
    )

    result = asyncio.run(
        service.download(
            "https://www.youtube.com/watch?v=abcdefghijk",
            plan,
            tmp_path / "video-work",
            lambda percent, eta=None: None,
            platform=Platform.YOUTUBE,
            player_client=_YOUTUBE_FALLBACK_CLIENTS,
        )
    )

    assert result.name == "media.mp4"
    assert result.read_bytes() == b"video-bytes"


def test_youtube_download_uses_cached_info(tmp_path, base_settings) -> None:
    script = tmp_path / "info_ytdlp.py"
    script.write_text(
        "import sys\n"
        "from pathlib import Path\n"
        "args = sys.argv[1:]\n"
        "if '--load-info-json' not in args:\n"
        "    print('ERROR: expected cached info', file=sys.stderr)\n"
        "    raise SystemExit(1)\n"
        "if any(arg.startswith('https://') for arg in args):\n"
        "    print('ERROR: unexpected live URL', file=sys.stderr)\n"
        "    raise SystemExit(1)\n"
        "target = Path(args[args.index('-o') + 1].replace('%(ext)s', 'mp4'))\n"
        "target.parent.mkdir(parents=True, exist_ok=True)\n"
        "target.write_bytes(b'cached-video')\n"
        "print('[download] 100.0% of 1.00KiB')\n"
        "raise SystemExit(0)\n",
        encoding="utf-8",
    )
    settings = base_settings.model_copy(update={"ytdlp_path": str(script)})
    service = YtDlpService(settings)
    plan = OptionPlan(
        id="v360",
        kind="video",
        label="360p",
        ext="mp4",
        selector="best[height<=360]",
    )

    result = asyncio.run(
        service.download(
            "https://www.youtube.com/watch?v=abcdefghijk",
            plan,
            tmp_path / "cached-work",
            lambda percent, eta=None: None,
            platform=Platform.YOUTUBE,
            info_json='{"_type":"video","id":"abc","formats":[]}',
        )
    )

    assert result.name == "media.mp4"
    assert result.read_bytes() == b"cached-video"
    assert not (tmp_path / "cached-work" / "source.info.json").exists()


def test_warm_pot_provider_generates_a_token(base_settings) -> None:
    import http.server
    import json
    import threading

    seen: list[dict[str, Any]] = []

    class Handler(http.server.BaseHTTPRequestHandler):
        def do_POST(self) -> None:  # noqa: N802 - stdlib naming
            length = int(self.headers.get("Content-Length", "0"))
            seen.append({"path": self.path, "body": json.loads(self.rfile.read(length))})
            payload = json.dumps({"poToken": "warm-token"}).encode()
            self.send_response(200)
            self.send_header("Content-Type", "application/json")
            self.send_header("Content-Length", str(len(payload)))
            self.end_headers()
            self.wfile.write(payload)

        def log_message(self, *args: Any) -> None:
            return

    server = http.server.ThreadingHTTPServer(("127.0.0.1", 0), Handler)
    thread = threading.Thread(target=server.serve_forever, daemon=True)
    thread.start()
    try:
        settings = base_settings.model_copy(
            update={"pot_provider_url": f"http://127.0.0.1:{server.server_port}"}
        )
        service = YtDlpService(settings)
        assert service.pot_provider_ready is None
        assert asyncio.run(service.warm_pot_provider(timeout=5)) is True
        assert service.pot_provider_ready is True
    finally:
        server.shutdown()
        thread.join(timeout=5)

    assert seen and seen[0]["path"] == "/get_pot"
    assert seen[0]["body"]["content_binding"] == "clipwell-warmup"


def test_warm_pot_provider_reports_failure(base_settings) -> None:
    settings = base_settings.model_copy(
        update={"pot_provider_url": "http://127.0.0.1:9"}
    )
    service = YtDlpService(settings)
    assert asyncio.run(service.warm_pot_provider(timeout=1)) is False
    assert service.pot_provider_ready is False


def test_hedged_extraction_returns_fast_primary(base_settings, monkeypatch) -> None:
    service = YtDlpService(base_settings)
    calls: list[list[str] | None] = []

    async def fake_run(url, platform=None, timeout=None, extra_args=None, player_client=None):
        calls.append(extra_args)
        return {"id": "primary"}

    monkeypatch.setattr(service, "_run_json", fake_run)
    info = asyncio.run(
        service._run_json_hedged(
            "https://www.tiktok.com/@creator/video/1",
            Platform.TIKTOK,
            fallback_args=["fallback"],
            head_start=0.2,
        )
    )

    assert info["id"] == "primary"
    # The healthy host answers before the head start elapses, so no duplicate
    # request is made.
    assert calls == [None]


def test_hedged_extraction_uses_fallback_when_primary_stalls(
    base_settings, monkeypatch
) -> None:
    service = YtDlpService(base_settings)
    calls: list[list[str] | None] = []

    async def fake_run(url, platform=None, timeout=None, extra_args=None, player_client=None):
        calls.append(extra_args)
        if extra_args is None:
            await asyncio.sleep(5)
            return {"id": "slow"}
        return {"id": "fast"}

    monkeypatch.setattr(service, "_run_json", fake_run)
    info = asyncio.run(
        service._run_json_hedged(
            "https://www.tiktok.com/@creator/video/1",
            Platform.TIKTOK,
            fallback_args=["fallback"],
            head_start=0.05,
        )
    )

    assert info["id"] == "fast"
    assert calls == [None, ["fallback"]]


