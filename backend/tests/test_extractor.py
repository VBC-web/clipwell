from __future__ import annotations

import asyncio
import httpx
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


def test_tiktok_extraction_uses_fast_resolver(monkeypatch, base_settings) -> None:
    """TikTok extraction uses the direct+tikwm resolver, not yt-dlp."""

    from app.tiktok import TikTokMedia

    service = YtDlpService(base_settings)
    yt_dlp_calls = []

    async def exploding_run_json(*args, **kwargs):
        yt_dlp_calls.append(args)
        raise AssertionError("yt-dlp must not be invoked for TikTok extraction")

    monkeypatch.setattr(service, "_run_json", exploding_run_json)

    media = TikTokMedia(
        video_id="123456789",
        title="Test TikTok",
        author_unique_id="testuser",
        duration_seconds=30,
        cover_url="https://cdn.tiktokcdn.com/cover.jpg",
        play_url="https://cdn.tiktokcdn-us.com/play.mp4",
        wmplay_url="https://cdn.tiktokcdn.com/wm.mp4",
        music_url="https://cdn.tiktokcdn-in.com/music.mp3",
        play_size=1000000,
        wm_size=1200000,
        height=720,
        is_photo=False,
    )

    async def fake_resolve_tiktok(url, s):
        return media

    monkeypatch.setattr(
        "app.extractor.resolve_tiktok",
        fake_resolve_tiktok,
    )

    result = asyncio.run(
        service.extract("https://www.tiktok.com/@creator/video/123456789", Platform.TIKTOK)
    )

    assert result.platform is Platform.TIKTOK
    assert result.title == "Test TikTok"
    assert result.uploader == "testuser"
    assert result.duration_seconds == 30
    assert result.captions == []
    assert yt_dlp_calls == []
    option_ids = [o.id for o in result.options]
    assert "vnowm" in option_ids
    assert "vwm" in option_ids
    assert "audio-original" in option_ids


def test_tiktok_extraction_photo_is_rejected(monkeypatch, base_settings) -> None:
    """TikTok photo posts raise unsupported_media."""

    from app.tiktok import TikTokMedia

    service = YtDlpService(base_settings)

    media = TikTokMedia(
        video_id="photo123",
        title=None,
        author_unique_id=None,
        duration_seconds=None,
        cover_url=None,
        play_url=None,
        wmplay_url=None,
        music_url=None,
        play_size=None,
        wm_size=None,
        height=None,
        is_photo=True,
    )

    async def fake_resolve_tiktok(url, s):
        return media

    monkeypatch.setattr(
        "app.extractor.resolve_tiktok",
        fake_resolve_tiktok,
    )

    with pytest.raises(AppError) as excinfo:
        asyncio.run(
            service.extract("https://www.tiktok.com/@creator/photo/123", Platform.TIKTOK)
        )
    assert excinfo.value.code == "unsupported_media"
    assert excinfo.value.status_code == 422


def test_tiktok_duration_limit(monkeypatch, base_settings) -> None:
    """TikTok duration limit is enforced."""

    from app.tiktok import TikTokMedia

    settings = base_settings.model_copy(update={"max_duration_seconds": 60})
    service = YtDlpService(settings)

    media = TikTokMedia(
        video_id="long123",
        title="Long TikTok",
        author_unique_id="user",
        duration_seconds=300,
        cover_url=None,
        play_url="https://cdn.tiktokcdn-us.com/play.mp4",
        wmplay_url=None,
        music_url=None,
        play_size=None,
        wm_size=None,
        height=None,
        is_photo=False,
    )

    async def fake_resolve_tiktok(url, s):
        return media

    monkeypatch.setattr(
        "app.extractor.resolve_tiktok",
        fake_resolve_tiktok,
    )

    with pytest.raises(AppError) as excinfo:
        asyncio.run(
            service.extract("https://www.tiktok.com/@creator/video/long123", Platform.TIKTOK)
        )
    assert excinfo.value.code == "media_too_long"
    assert excinfo.value.status_code == 422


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


def test_tiktok_direct_universal_data(monkeypatch) -> None:
    """Direct resolver parses __UNIVERSAL_DATA_FOR_REHYDRATION__."""

    from app.tiktok import _resolve_direct

    html = (
        '<html><body><script id="SIGI_STATE"></script>'
        '<script id="__UNIVERSAL_DATA_FOR_REHYDRATION__">'
        '{"__DEFAULT_SCOPE__":{"webapp":{"video-detail":{"itemInfo":{"itemStruct":{'
        '"id":"vid123","desc":"Hello world","author":{"uniqueId":"testuser"},'
        '"duration":45,"video":{'
        '"downloadAddrs":["https://cdn.tiktokcdn-us.com/play.mp4"],'
        '"playAddr":{"url":"https://cdn.tiktokcdn.com/wm.mp4"},'
        '"downloadAddr":{"url":"https://cdn.tiktokcdn-eu.com/alt.mp4"},'
        '"dynamicCover":{"url":"https://cdn.tiktokcdn.com/cover.jpg"},'
        '"cover":{"url":"https://cdn.tiktokcdn.com/cover2.jpg"},'
        '"originCover":{"url":"https://cdn.tiktokcdn-in.com/cover3.jpg"},'
        '"height":720},'
        '"music":{"playUrl":"https://cdn.tiktokcdn.com/music.mp3"}}}}}}}'
        "</script></body></html>"
    )

    def handler(request: httpx.Request) -> httpx.Response:
        return httpx.Response(200, text=html)

    transport = httpx.MockTransport(handler)
    media = asyncio.run(_resolve_direct("https://www.tiktok.com/@user/video/vid123", transport=transport))

    assert media.video_id == "vid123"
    assert media.title == "Hello world"
    assert media.author_unique_id == "testuser"
    assert media.duration_seconds == 45
    assert media.play_url == "https://cdn.tiktokcdn-us.com/play.mp4"
    assert media.wmplay_url == "https://cdn.tiktokcdn.com/wm.mp4"
    assert media.music_url == "https://cdn.tiktokcdn.com/music.mp3"
    assert media.cover_url == "https://cdn.tiktokcdn.com/cover.jpg"
    assert media.height == 720
    assert media.is_photo is False


def test_tiktok_direct_sigi_state(monkeypatch) -> None:
    """Direct resolver falls back to legacy SIGI_STATE."""

    from app.tiktok import _resolve_direct

    html = (
        '<html><body>'
        '<script id="SIGI_STATE">'
        '{"ItemModule":{"vid456":{'
        '"desc":"Sigi video","author":{"uniqueId":"sigiuser"},'
        '"duration":30,"video":{'
        '"downloadAddrs":["https://cdn.tiktokcdn.com/sigi.mp4"],'
        '"playAddr":{"url":"https://cdn.tiktokcdn-us.com/sigiwm.mp4"},'
        '"height":1080},'
        '"music":{"playUrl":"https://cdn.tiktokcdn-eu.com/sigimusic.mp3"}}}}'
        "</script></body></html>"
    )

    def handler(request: httpx.Request) -> httpx.Response:
        return httpx.Response(200, text=html)

    transport = httpx.MockTransport(handler)
    media = asyncio.run(_resolve_direct("https://www.tiktok.com/@user/video/vid456", transport=transport))

    assert media.video_id == "vid456"
    assert media.title == "Sigi video"
    assert media.author_unique_id == "sigiuser"
    assert media.play_url == "https://cdn.tiktokcdn.com/sigi.mp4"
    assert media.height == 1080


def test_tiktok_direct_regex_fallback(monkeypatch) -> None:
    """Direct resolver uses regex fallback when no JSON is present."""

    from app.tiktok import _resolve_direct

    html = (
        '<html><body>'
        '"playAddr":"https://cdn.tiktokcdn-us.com/regexplay.mp4",'
        '"uniqueId":"regexuser","desc":"Regex video","duration":60'
        "</body></html>"
    )

    def handler(request: httpx.Request) -> httpx.Response:
        return httpx.Response(200, text=html)

    transport = httpx.MockTransport(handler)
    media = asyncio.run(_resolve_direct("https://www.tiktok.com/@user/video/vid789", transport=transport))

    assert media.video_id == "vid789"
    assert media.title == "Regex video"
    assert media.author_unique_id == "regexuser"
    assert media.duration_seconds == 60
    assert media.play_url == "https://cdn.tiktokcdn-us.com/regexplay.mp4"


def test_tiktok_direct_geo_redirect(monkeypatch) -> None:
    """Direct resolver fails fast on /in/about region landing."""

    from app.tiktok import _resolve_direct

    def handler(request: httpx.Request) -> httpx.Response:
        return httpx.Response(200, text="<html>Region blocked</html>")

    transport = httpx.MockTransport(handler)
    with pytest.raises(AppError) as excinfo:
        asyncio.run(_resolve_direct("https://www.tiktok.com/in/about/vid", transport=transport))
    assert excinfo.value.code == "geo_blocked"
    assert excinfo.value.status_code == 422


def test_tiktok_direct_shell_page(monkeypatch) -> None:
    """Direct resolver fails on shell page without data."""

    from app.tiktok import _resolve_direct

    def handler(request: httpx.Request) -> httpx.Response:
        return httpx.Response(200, text="<html>captcha verify</html>")

    transport = httpx.MockTransport(handler)
    with pytest.raises(AppError) as excinfo:
        asyncio.run(_resolve_direct("https://www.tiktok.com/@user/video/vid", transport=transport))
    assert excinfo.value.code == "platform_blocked"
    assert excinfo.value.status_code == 502


def test_tiktok_direct_403(monkeypatch) -> None:
    """Direct resolver maps 403 to platform_blocked."""

    from app.tiktok import _resolve_direct

    def handler(request: httpx.Request) -> httpx.Response:
        return httpx.Response(403, text="Forbidden")

    transport = httpx.MockTransport(handler)
    with pytest.raises(AppError) as excinfo:
        asyncio.run(_resolve_direct("https://www.tiktok.com/@user/video/vid", transport=transport))
    assert excinfo.value.code == "platform_blocked"
    assert excinfo.value.status_code == 502


def test_tiktok_tikwm_success(monkeypatch, base_settings) -> None:
    """tikwm API success maps fields correctly."""

    from app.tiktok import _resolve_tikwm

    payload = {
        "code": 0,
        "msg": "success",
        "data": {
            "video_id": "tikwm1",
            "title": "Tikwm video",
            "duration": 50,
            "author": {"unique_id": "tikwmuser"},
            "cover": "https://cdn.tiktokcdn.com/tikwmcover.jpg",
            "play": "https://cdn.tiktokcdn-us.com/tikwmplay.mp4",
            "wmplay": "https://cdn.tiktokcdn.com/tikwmwm.mp4",
            "size": 2000000,
            "wm_size": 2200000,
            "music": {"play_url": "https://cdn.tiktokcdn-eu.com/tikwmmusic.mp3"},
        },
    }

    def handler(request: httpx.Request) -> httpx.Response:
        assert "url=" in str(request.url)
        return httpx.Response(200, json=payload)

    transport = httpx.MockTransport(handler)
    media = asyncio.run(
        _resolve_tikwm(
            "https://www.tiktok.com/@user/video/tikwm1",
            base_settings,
            transport=transport,
        )
    )

    assert media.video_id == "tikwm1"
    assert media.title == "Tikwm video"
    assert media.author_unique_id == "tikwmuser"
    assert media.duration_seconds == 50
    assert media.play_url == "https://cdn.tiktokcdn-us.com/tikwmplay.mp4"
    assert media.wmplay_url == "https://cdn.tiktokcdn.com/tikwmwm.mp4"
    assert media.music_url == "https://cdn.tiktokcdn-eu.com/tikwmmusic.mp3"
    assert media.play_size == 2000000
    assert media.wm_size == 2200000


def test_tiktok_tikwm_code_not_zero(monkeypatch, base_settings) -> None:
    """tikwm API code != 0 maps to unavailable/private_media."""

    from app.tiktok import _resolve_tikwm

    payload = {"code": -1, "msg": "video has been deleted", "data": {}}

    def handler(request: httpx.Request) -> httpx.Response:
        return httpx.Response(200, json=payload)

    transport = httpx.MockTransport(handler)
    with pytest.raises(AppError) as excinfo:
        asyncio.run(
            _resolve_tikwm(
                "https://www.tiktok.com/@user/video/deleted",
                base_settings,
                transport=transport,
            )
        )
    assert excinfo.value.code == "private_media"
    assert excinfo.value.status_code == 422


def test_tiktok_tikwm_photo(monkeypatch, base_settings) -> None:
    """tikwm photo payload (images, no play) => is_photo."""

    from app.tiktok import _resolve_tikwm

    payload = {
        "code": 0,
        "msg": "success",
        "data": {
            "video_id": "photo1",
            "title": "Photo post",
            "author": {"unique_id": "photouser"},
            "images": ["https://cdn.tiktokcdn.com/img1.jpg"],
            "cover": "https://cdn.tiktokcdn.com/photocover.jpg",
        },
    }

    def handler(request: httpx.Request) -> httpx.Response:
        return httpx.Response(200, json=payload)

    transport = httpx.MockTransport(handler)
    media = asyncio.run(
        _resolve_tikwm(
            "https://www.tiktok.com/@user/video/photo1",
            base_settings,
            transport=transport,
        )
    )

    assert media.is_photo is True
    assert media.play_url is None
    assert media.wmplay_url is None


def test_tiktok_tikwm_disabled(base_settings) -> None:
    """tikwm disabled raises extraction_failed."""

    from app.tiktok import _resolve_tikwm

    settings = base_settings.model_copy(update={"tikwm_api_base_url": ""})
    with pytest.raises(AppError) as excinfo:
        asyncio.run(
            _resolve_tikwm(
                "https://www.tiktok.com/@user/video/x",
                settings,
            )
        )
    assert excinfo.value.code == "extraction_failed"
    assert excinfo.value.status_code == 502


def test_tiktok_resolver_race(monkeypatch, base_settings) -> None:
    """Race mode returns first success and cancels loser."""

    from app.tiktok import TikTokMedia, resolve_tiktok

    service_settings = base_settings.model_copy(update={"tiktok_provider": "race"})

    direct_calls = []
    tikwm_calls = []

    async def slow_direct(url, **kwargs):
        direct_calls.append(url)
        await asyncio.sleep(10)
        return TikTokMedia(
            video_id="slow", title=None, author_unique_id=None, duration_seconds=None,
            cover_url=None, play_url=None, wmplay_url=None, music_url=None,
            play_size=None, wm_size=None, height=None, is_photo=False,
        )

    async def fast_tikwm(url, settings, **kwargs):
        tikwm_calls.append(url)
        return TikTokMedia(
            video_id="fast", title="Fast", author_unique_id="u", duration_seconds=10,
            cover_url=None, play_url="https://cdn.tiktokcdn-us.com/fast.mp4",
            wmplay_url=None, music_url=None, play_size=None, wm_size=None, height=None,
            is_photo=False,
        )

    monkeypatch.setattr("app.tiktok._resolve_direct", slow_direct)
    monkeypatch.setattr("app.tiktok._resolve_tikwm", fast_tikwm)

    media = asyncio.run(resolve_tiktok("https://www.tiktok.com/@user/video/x", service_settings))
    assert media.video_id == "fast"
    assert len(tikwm_calls) == 1
    assert len(direct_calls) == 1  # started but cancelled


def test_tiktok_resolver_fallback(monkeypatch, base_settings) -> None:
    """Fallback mode tries direct first, then tikwm."""

    from app.tiktok import TikTokMedia, resolve_tiktok

    service_settings = base_settings.model_copy(update={"tiktok_provider": "fallback"})

    calls = []

    async def failing_direct(url, **kwargs):
        calls.append("direct")
        raise AppError("extraction_failed", "direct failed", status_code=502)

    async def succeeding_tikwm(url, settings, **kwargs):
        calls.append("tikwm")
        return TikTokMedia(
            video_id="fb", title="Fallback", author_unique_id=None, duration_seconds=5,
            cover_url=None, play_url="https://cdn.tiktokcdn-us.com/fb.mp4",
            wmplay_url=None, music_url=None, play_size=None, wm_size=None, height=None,
            is_photo=False,
        )

    monkeypatch.setattr("app.tiktok._resolve_direct", failing_direct)
    monkeypatch.setattr("app.tiktok._resolve_tikwm", succeeding_tikwm)

    media = asyncio.run(resolve_tiktok("https://www.tiktok.com/@user/video/x", service_settings))
    assert media.video_id == "fb"
    assert calls == ["direct", "tikwm"]


def test_tiktok_resolver_single_modes(monkeypatch, base_settings) -> None:
    """Direct-only and tikwm-only modes work."""

    from app.tiktok import TikTokMedia, resolve_tiktok

    media = TikTokMedia(
        video_id="single", title=None, author_unique_id=None, duration_seconds=None,
        cover_url=None, play_url="https://cdn.tiktokcdn-us.com/single.mp4",
        wmplay_url=None, music_url=None, play_size=None, wm_size=None, height=None,
        is_photo=False,
    )

    calls = []
    async def direct_only(url, **kwargs):
        calls.append("direct")
        return media

    async def tikwm_only(url, settings, **kwargs):
        calls.append("tikwm")
        return media

    for mode, expected_call in [("direct", "direct"), ("tikwm", "tikwm")]:
        settings = base_settings.model_copy(update={"tiktok_provider": mode})
        monkeypatch.setattr("app.tiktok._resolve_direct", direct_only)
        monkeypatch.setattr("app.tiktok._resolve_tikwm", tikwm_only)
        calls.clear()
        result = asyncio.run(resolve_tiktok("https://www.tiktok.com/@user/video/x", settings))
        assert result.video_id == "single"
        assert calls == [expected_call]


def test_tiktok_resolver_both_fail(monkeypatch, base_settings) -> None:
    """Both providers fail => extraction_failed."""

    from app.tiktok import resolve_tiktok

    settings = base_settings.model_copy(update={"tiktok_provider": "race"})

    async def fail_both(*args, **kwargs):
        raise AppError("extraction_failed", "no data", status_code=502)

    monkeypatch.setattr("app.tiktok._resolve_direct", fail_both)
    monkeypatch.setattr("app.tiktok._resolve_tikwm", fail_both)

    with pytest.raises(AppError) as excinfo:
        asyncio.run(resolve_tiktok("https://www.tiktok.com/@user/video/x", settings))
    assert excinfo.value.code == "extraction_failed"


def test_cdn_validation_rejects_evil_urls() -> None:
    """CDN suffix validation rejects non-TikTok and non-https URLs."""

    from app.tiktok import _validate_cdn_url

    assert _validate_cdn_url("https://cdn.tiktokcdn.com/video.mp4") == "https://cdn.tiktokcdn.com/video.mp4"
    assert _validate_cdn_url("https://cdn.tiktokcdn-us.com/video.mp4") == "https://cdn.tiktokcdn-us.com/video.mp4"
    assert _validate_cdn_url("https://cdn.tiktokcdn-eu.com/video.mp4") == "https://cdn.tiktokcdn-eu.com/video.mp4"
    assert _validate_cdn_url("https://cdn.tiktokcdn-in.com/video.mp4") == "https://cdn.tiktokcdn-in.com/video.mp4"
    assert _validate_cdn_url("http://cdn.tiktokcdn.com/video.mp4") is None  # not https
    assert _validate_cdn_url("https://evil.example/video.mp4") is None  # not tiktokcdn
    assert _validate_cdn_url("https://cdn.tiktokcdn.com.evil.example/video.mp4") is None
    assert _validate_cdn_url(None) is None
    assert _validate_cdn_url("") is None


