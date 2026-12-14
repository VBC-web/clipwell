from __future__ import annotations

import asyncio
import importlib.metadata
import json
import logging
import mimetypes
import os
import re
import shutil
import signal
import subprocess
import sys
import time
import urllib.request
from dataclasses import dataclass
from pathlib import Path
from typing import Any, Callable
from urllib.parse import urlsplit

import httpx

from .config import Settings
from .errors import AppError
from .formats import OptionPlan, build_options
from .models import CaptionTrackOut
from .subtitles import SubtitleResult, convert_subtitle

from .url_policy import PLATFORMS, Platform
from .tiktok import (
    TikTokMedia,
    _CHROME_UA,
    _validate_tiktok_hop,
    build_tiktok_options,
    resolve_tiktok,
)

logger = logging.getLogger("clipwell.extractor")

# Only used when the normal client order cannot read a video. Broader client
# sets trade speed for resilience.
_YOUTUBE_FALLBACK_CLIENTS = "mweb,tv,web_safari"
_YOUTUBE_RETRY_CODES = {
    "platform_blocked",
    "extract_failed",
    "unsupported_media",
    "extract_timeout",
}

_PROGRESS_RE = re.compile(r"\[download\]\s+(\d{1,3}(?:\.\d+)?)%")
_LANG_RE = re.compile(r"^[A-Za-z0-9][A-Za-z0-9._-]{0,34}$")
_CONTROL_RE = re.compile(r"[\x00-\x08\x0b\x0c\x0e-\x1f\x7f]")
_MEDIA_EXT_RE = re.compile(r"^[a-z0-9]{1,6}$")
# Throwaway binding used only for the startup warmup token.
_POT_WARMUP_BINDING = "clipwell-warmup"

_ERROR_RULES: list[tuple[re.Pattern[str], str, str, int]] = [
    (
        re.compile(
            r"confirm your age|sign in to confirm your age|age[- ]?restrict|age[- ]?gated|"
            r"inappropriate for some users",
            re.I,
        ),
        "restricted_media",
        "This video is age-restricted and can't be downloaded without sign-in.",
        422,
    ),
    (
        re.compile(
            r"sign in to confirm|not a bot|bot check|confirm you(?:'| a)?re not a bot|cookies",
            re.I,
        ),
        "platform_blocked",
        "This platform is asking for a browser sign-in or bot check. Clipwell does not use accounts "
        "or cookies, so this public link cannot be read right now. Try again later or use the "
        "platform's own download option.",
        502,
    ),
    (
        # A PO-token timeout is a provider problem, not evidence that the video
        # is blocked, so it must be checked before the generic bgutil rule.
        re.compile(r"timed out|timeout", re.I),
        "extract_timeout",
        "The platform took too long to respond. Try again in a moment.",
        504,
    ),
    (
        # The bgutil provider is the only access-token source. If it is down,
        # yt-dlp may surface one of these messages instead of a bot check.
        re.compile(r"po token|po_token|pot provider|bgutil|get_pot|provider rejected", re.I),
        "platform_blocked",
        "This platform is asking for a browser sign-in or bot check. Clipwell does not use accounts "
        "or cookies, so this public link cannot be read right now. Try again later or use the "
        "platform's own download option.",
        502,
    ),
    (
        re.compile(r"not available in your country|geo[- ]?block|geo[- ]?restrict", re.I),
        "geo_blocked",
        "This video is not available from the server's region. Clipwell cannot bypass geographic "
        "restrictions.",
        422,
    ),
    (
        re.compile(
            r"private video|video unavailable|this video is unavailable|removed by the uploader|"
            r"deleted|does not exist|http error 404|account.*terminated|members[- ]only",
            re.I,
        ),
        "private_media",
        "This video is private or deleted.",
        422,
    ),
    (
        re.compile(r"rate.?limit|too many requests|http error 429", re.I),
        "platform_rate_limited",
        "The platform is rate-limiting requests from this server. Give it a few minutes and try again.",
        429,
    ),
    (
        re.compile(
            r"unsupported url|no video formats|no video|no suitable|no formats|"
            r"requested format is not available",
            re.I,
        ),
        "unsupported_media",
        "That page does not expose a public video stream. Paste a direct link to a public video, reel, "
        "clip or VOD.",
        422,
    ),
    (
        # TikTok returns "Video not available, status code 0" when it serves an
        # empty shell page instead of video data. This is not a deleted video —
        # it means TikTok is blocking the server's IP or returning a challenge.
        # Do not tell the visitor the video was deleted when it may not be.
        re.compile(r"status code 0|empty.*page|shell.*page", re.I),
        "extraction_failed",
        "The platform did not return video data for this link. It may be "
        "temporarily blocked or restricted. Try again in a moment.",
        502,
    ),
    (
        re.compile(r"ip address is blocked|blocked from accessing this post", re.I),
        "platform_blocked",
        "This platform is blocking requests from this server. Clipwell does not "
        "use accounts or cookies, so this public link cannot be read right now. "
        "Try again later or use the platform's own download option.",
        502,
    ),
    (
        re.compile(r"not available|removed|unavailable", re.I),
        "unavailable",
        "That post is unavailable. It may have been deleted, made private or moved.",
        422,
    ),
    (
        re.compile(r"ffmpeg (?:is )?not (?:found|installed)|ffprobe", re.I),
        "service_unavailable",
        "The server is missing FFmpeg, so this format cannot be prepared. Contact the site operator.",
        503,
    ),
]


@dataclass(slots=True)
class Extraction:
    platform: Platform
    source_url: str
    title: str
    description: str | None
    uploader: str | None
    duration_seconds: int | None
    thumbnail_url: str | None
    is_live: bool
    options: list[OptionPlan]
    captions: list[CaptionTrackOut]
    player_client: str | None = None
    info_json: str | None = None


_DOWNLOAD_INFO_KEYS = (
    "_type",
    "id",
    "title",
    "webpage_url",
    "original_url",
    "extractor",
    "extractor_key",
    "duration",
    "url",
    "ext",
)


def _slim_download_info(info: dict[str, Any]) -> dict[str, Any]:
    """Keep only the fields yt-dlp needs to download from cached info.

    The full dump can exceed half a megabyte (comments, thumbnails, subtitle
    manifests). Formats and the basic identity fields are enough for
    `--load-info-json`, which skips a second extraction on download.
    """

    slim = {key: info[key] for key in _DOWNLOAD_INFO_KEYS if key in info}
    formats = info.get("formats")
    if isinstance(formats, list):
        slim["formats"] = formats
    return slim


def _as_int(value: Any) -> int | None:
    try:
        number = int(float(value))
    except (TypeError, ValueError):
        return None
    return number if number > 0 else None


def _clean_text(value: Any, limit: int, *, multiline: bool = True) -> str | None:
    if not isinstance(value, str):
        return None
    text = value.replace("\r\n", "\n").replace("\r", "\n")
    text = _CONTROL_RE.sub("", text)
    if not multiline:
        text = re.sub(r"\s+", " ", text)
    else:
        text = re.sub(r"\n{3,}", "\n\n", text)
    text = text.strip()
    if not text:
        return None
    return text[:limit].rstrip()


def _safe_thumbnail(value: Any) -> str | None:
    if not isinstance(value, str):
        return None
    candidate = value.strip()
    if not candidate or len(candidate) > 2048:
        return None
    try:
        parsed = urlsplit(candidate)
    except ValueError:
        return None
    if parsed.scheme.lower() not in {"http", "https"} or not parsed.hostname:
        return None
    return candidate


def _is_live(info: dict[str, Any]) -> bool:
    return bool(info.get("is_live")) or str(info.get("live_status") or "") in {
        "is_live",
        "is_upcoming",
    }


def _has_playable_formats(info: dict[str, Any]) -> bool:
    formats = info.get("formats")
    if not isinstance(formats, list):
        return False
    for entry in formats:
        if isinstance(entry, dict) and entry.get("url"):
            return True
    return bool(info.get("url"))


def _unwrap_single_post(info: dict[str, Any], url: str) -> dict[str, Any]:
    """Collapse a one-post playlist into the single post the visitor pasted.

    Multi-photo and multi-video tweets come back as a playlist whose entries
    all share the pasted status URL. Refusing those as "playlists" would reject
    ordinary posts, so the first media item is served instead. A real playlist
    (channel pages, ``list=`` links) has one distinct URL per entry and is left
    alone for the caller to reject.
    """

    if info.get("_type") != "playlist":
        return info
    entries = [entry for entry in (info.get("entries") or []) if isinstance(entry, dict)]
    if not entries:
        return info

    target = url.split("?", 1)[0].rstrip("/")
    if not all((entry.get("webpage_url") or "").split("?", 1)[0].rstrip("/") == target for entry in entries):
        return info
    chosen = dict(entries[0])
    if not chosen.get("formats") and not chosen.get("url"):
        # Nothing playable in the first item: refusing is clearer than an
        # empty format list.
        return info
    chosen.setdefault("webpage_url", url)
    return chosen


def _command_for_path(path: str) -> list[str]:
    lower = path.lower()
    if lower.endswith(".py"):
        return [sys.executable, path]
    if lower.endswith((".cmd", ".bat")):
        return [os.environ.get("COMSPEC", "cmd.exe"), "/c", path]
    return [path]


def _resolve_ytdlp(settings: Settings) -> list[str] | None:
    configured = (settings.ytdlp_path or "").strip()
    if configured:
        path = Path(configured).expanduser()
        if path.is_file():
            return _command_for_path(str(path.resolve()))
        logger.error("Configured yt-dlp path does not exist: %s", path)
        return None

    executable = shutil.which("yt-dlp")
    if executable:
        return [executable]

    try:
        import yt_dlp  # noqa: F401
    except ImportError:
        return None
    return [sys.executable, "-m", "yt_dlp"]


def _resolve_ffmpeg(settings: Settings) -> str | None:
    configured = (settings.ffmpeg_location or "").strip()
    if configured:
        path = Path(configured).expanduser()
        if path.is_dir():
            candidate = path / ("ffmpeg.exe" if os.name == "nt" else "ffmpeg")
            return str(candidate) if candidate.is_file() else None
        return str(path) if path.is_file() else None
    return shutil.which("ffmpeg")


def _classify_error(stderr: str) -> AppError:
    for pattern, code, message, status in _ERROR_RULES:
        if pattern.search(stderr):
            return AppError(code, message, status_code=status)
    return AppError(
        "extract_failed",
        "The platform returned an error while reading this link. It may be temporarily unavailable.",
        status_code=502,
    )


def _caption_tracks(info: dict[str, Any]) -> list[CaptionTrackOut]:
    tracks: list[CaptionTrackOut] = []
    seen: set[tuple[str, bool]] = set()

    sources = (
        (info.get("subtitles"), False),
        (info.get("automatic_captions"), True),
    )
    for source, is_auto in sources:
        if not isinstance(source, dict):
            continue
        for lang, entries in source.items():
            if not isinstance(lang, str) or not _LANG_RE.match(lang):
                continue
            if (lang, is_auto) in seen or not isinstance(entries, list):
                continue

            chosen = None
            for preferred_ext in ("vtt", "srt"):
                chosen = next(
                    (
                        entry
                        for entry in entries
                        if isinstance(entry, dict) and str(entry.get("ext")).lower() == preferred_ext
                    ),
                    None,
                )
                if chosen is not None:
                    break
            if chosen is None:
                chosen = next(
                    (
                        entry
                        for entry in entries
                        if isinstance(entry, dict) and str(entry.get("ext")).lower() in {"vtt", "srt"}
                    ),
                    None,
                )
            if chosen is None:
                continue

            label = _clean_text(chosen.get("name"), 120, multiline=False) or lang
            seen.add((lang, is_auto))
            tracks.append(CaptionTrackOut(lang=lang, label=label, auto=is_auto))

    # Manual tracks first so the frontend's default is the better source.
    tracks.sort(key=lambda track: (track.auto, track.label.lower()))
    return tracks[:60]


def _resolve_deno() -> str | None:
    """Locate the Deno executable (JS runtime for yt-dlp EJS)."""
    env = os.environ.get("DENO_PATH")
    if env and Path(env).is_file():
        return str(Path(env).resolve())
    found = shutil.which("deno")
    if found:
        return found
    for candidate in ("/opt/deno/bin/deno", "/usr/local/bin/deno", "/root/.deno/bin/deno"):
        if Path(candidate).is_file():
            return candidate
    return None


def _resolve_node() -> str | None:
    """Locate the Node.js executable (fallback JS runtime, also powers bgutil)."""
    env = os.environ.get("NODE_PATH")
    if env and Path(env).is_file():
        return str(Path(env).resolve())
    found = shutil.which("node")
    if found:
        return found
    for candidate in ("/usr/local/bin/node", "/usr/bin/node"):
        if Path(candidate).is_file():
            return candidate
    return None


class YtDlpService:
    def __init__(self, settings: Settings) -> None:
        self.settings = settings
        self._command = _resolve_ytdlp(settings)
        self._ffmpeg = _resolve_ffmpeg(settings)
        self._deno = _resolve_deno()
        self._node = _resolve_node()
        self._extract_cache: dict[str, tuple[float, 'Extraction']] = {}
        self._extract_cache_ttl = getattr(settings, 'extract_cache_ttl_seconds', 300)
        self._pot_ready: bool | None = None
        if self._command is None:
            logger.error(
                "yt-dlp is not available. Install it or set YTDLP_PATH to a working executable."
            )
        if self._ffmpeg is None:
            logger.warning("FFmpeg is not available. Merged video and MP3 options will be disabled.")
        if self._deno is None:
            logger.warning(
                "Deno (JS runtime) is not available. yt-dlp EJS/JS challenges may fail. "
                "Install Deno or set it on PATH."
            )
        else:
            logger.info("Deno available: %s", self._deno)

    @property
    def deno_available(self) -> bool:
        return self._deno is not None

    @property
    def node_available(self) -> bool:
        return self._node is not None

    @property
    def pot_provider_configured(self) -> bool:
        return bool(self.settings.pot_provider_url)

    async def check_pot_provider(self, timeout: float = 3.0) -> dict[str, Any]:
        """Ping the bgutil provider without exposing its errors to clients."""

        base_url = (self.settings.pot_provider_url or "").rstrip("/")
        if not base_url:
            return {"status": "fail", "reason": "not_configured", "provider": None}

        started = time.monotonic()

        def ping() -> tuple[int, dict[str, Any]]:
            with urllib.request.urlopen(f"{base_url}/ping", timeout=timeout) as response:
                body = response.read(4096).decode("utf-8", "replace")
                return response.status, json.loads(body)

        try:
            status_code, payload = await asyncio.to_thread(ping)
        except Exception as exc:
            logger.warning("POT provider health check failed: %s", exc)
            return {
                "status": "fail",
                "reason": type(exc).__name__,
                "provider": base_url,
            }

        healthy = status_code == 200 and isinstance(payload, dict)
        self._pot_ready = healthy
        return {
            "status": "ok" if healthy else "fail",
            "provider": base_url,
            "version": payload.get("version") if isinstance(payload, dict) else None,
            "uptimeSeconds": payload.get("server_uptime") if isinstance(payload, dict) else None,
            "latencyMs": round((time.monotonic() - started) * 1000),
        }

    @property
    def available(self) -> bool:
        return self._command is not None

    @property
    def pot_provider_ready(self) -> bool | None:
        """Last known provider reachability, or None before the first probe."""

        return self._pot_ready

    async def warm_pot_provider(self, timeout: float = 45.0) -> bool:
        """Generate one throwaway token so the first visitor does not pay for it.

        bgutil boots BotGuard lazily. On a fresh container the first
        ``/get_pot`` call can take longer than yt-dlp's 20s provider timeout,
        which surfaces to the user as a bot-check failure on a perfectly valid
        link. Asking for a token at startup moves that cost off the critical
        path.
        """

        base_url = (self.settings.pot_provider_url or "").rstrip("/")
        if not base_url:
            return False

        def request_token() -> bool:
            payload = json.dumps({"content_binding": _POT_WARMUP_BINDING}).encode()
            request = urllib.request.Request(
                f"{base_url}/get_pot",
                data=payload,
                headers={"Content-Type": "application/json"},
                method="POST",
            )
            with urllib.request.urlopen(request, timeout=timeout) as response:
                status_code = response.status
                body = json.loads(response.read(8192).decode("utf-8", "replace"))
            return status_code == 200 and isinstance(body.get("poToken"), str)

        try:
            warmed = await asyncio.to_thread(request_token)
        except Exception as exc:
            logger.warning("POT provider warmup failed: %s", exc)
            warmed = False

        self._pot_ready = warmed
        return warmed

    async def refresh_pot_ready(self) -> bool:
        result = await self.check_pot_provider(timeout=4.0)
        return result.get("status") == "ok"

    async def pot_diagnostics(self) -> dict[str, Any]:
        """Safe, backend-side diagnostics for the POT provider integration.

        Returns only observational status — no secrets, no provider internals,
        no environment variables. Safe to expose on a health endpoint.
        """

        provider_url = (self.settings.pot_provider_url or "").rstrip("/")
        provider_reachable = False
        provider_version = None
        provider_uptime = None
        provider_latency_ms = None

        if provider_url:
            ping = await self.check_pot_provider(timeout=4.0)
            provider_reachable = ping.get("status") == "ok"
            provider_version = ping.get("version")
            provider_uptime = ping.get("uptimeSeconds")
            provider_latency_ms = ping.get("latencyMs")

        # Is the bgutil-ytdlp-pot-provider package installed in this env?
        plugin_installed = False
        plugin_version = None
        try:
            plugin_version = importlib.metadata.version("bgutil-ytdlp-pot-provider")
            plugin_installed = True
        except importlib.metadata.PackageNotFoundError:
            plugin_installed = False

        # Does yt-dlp list the bgutil HTTP provider among its PO token sources?
        # Run a lightweight yt-dlp invocation that initializes the POT subsystem
        # against a public YouTube video and scan verbose stderr for the provider
        # name. This confirms yt-dlp actually discovers the bgutil plugin at
        # runtime, not just that the package is installed.
        ytdlp_sees_provider = False
        ytdlp_note = None
        if self._command and provider_reachable and plugin_installed:
            try:
                proc = await asyncio.create_subprocess_exec(
                    *(self._command + [
                        "--verbose", "--no-warnings", "--no-cache-dir",
                        "--no-playlist", "--dump-single-json", "--skip-download",
                        "--extractor-args",
                        f"youtubepot-bgutilhttp:base_url={provider_url}",
                        "--extractor-args",
                        "youtubepot-bgutilscript:server_home="
                        + str(self.settings.temp_path / "_no_script_pot"),
                        "--js-runtimes", "deno",
                        "--remote-components", "ejs:github",
                        "https://www.youtube.com/watch?v=dQw4w9WgXcQ",
                    ]),
                    stdout=asyncio.subprocess.PIPE,
                    stderr=asyncio.subprocess.PIPE,
                    env=self._env(),
                    **self._popen_kwargs(),
                )
                try:
                    _, stderr = await asyncio.wait_for(
                        proc.communicate(), timeout=60.0
                    )
                    stderr_text = stderr.decode("utf-8", "replace")
                    if "bgutil:http" in stderr_text:
                        ytdlp_sees_provider = True
                    # Capture the first PO-token-related line for the report.
                    for line in stderr_text.splitlines():
                        if "PO Token" in line or "bgutil" in line.lower():
                            ytdlp_note = line.strip()[:200]
                            break
                except asyncio.TimeoutError:
                    try:
                        proc.kill()
                    except ProcessLookupError:
                        pass
                    ytdlp_note = "yt-dlp diagnostic timed out"
            except (OSError, subprocess.SubprocessError) as exc:
                ytdlp_note = f"yt-dlp diagnostic could not run: {type(exc).__name__}"

        # Is the provider warmed up (has it issued at least one token)?
        pot_ready = self._pot_ready

        return {
            "provider_url": provider_url or "not configured",
            "provider_reachable": provider_reachable,
            "provider_version": provider_version,
            "provider_uptime_seconds": provider_uptime,
            "provider_latency_ms": provider_latency_ms,
            "plugin_installed": plugin_installed,
            "plugin_version": plugin_version,
            "ytdlp_sees_provider": ytdlp_sees_provider,
            "ytdlp_note": ytdlp_note,
            "pot_provider_ready": pot_ready,
            "ytdlp_available": self._command is not None,
            "ffmpeg_available": self._ffmpeg is not None,
            "deno_available": self._deno is not None,
        }

    @property
    def ffmpeg_available(self) -> bool:
        return self._ffmpeg is not None

    @property
    def ffmpeg_location(self) -> str | None:
        return self._ffmpeg

    def _unlimited(self, platform: Platform | None) -> bool:
        """True when a platform is exempt from the duration/file-size caps."""

        return (
            platform is not None
            and platform.value in self.settings.unlimited_platform_names
        )

    def _base_args(self) -> list[str]:
        args = [
            "--no-warnings",
            "--no-cache-dir",
            "--no-playlist",
            "--no-mtime",
            "--concurrent-fragments",
            str(max(1, self.settings.download_fragments)),
            "--http-chunk-size",
            self.settings.http_chunk_size,
            "--buffer-size",
            self.settings.download_buffer_size,
            "--socket-timeout",
            str(self.settings.socket_timeout_seconds),
        ]
        if self.settings.use_js_runtime:
            # Prefer Deno (installed in the image), fall back to Node.js.
            if self._deno:
                args.extend(["--js-runtimes", "deno"])
            if self._node:
                args.extend(["--js-runtimes", "node"])
        if self.settings.remote_components:
            args.extend(["--remote-components", self.settings.remote_components])
        if self.settings.force_ipv4:
            args.append("--force-ipv4")
        proxy = self.settings.http_proxy or self.settings.proxy_url
        if proxy:
            args.extend(["--proxy", proxy])
        if self._ffmpeg:
            args.extend(["--ffmpeg-location", self._ffmpeg])
        return args

    def _platform_args(
        self,
        url: str,
        platform: Platform | None = None,
        player_client: str | None = None,
    ) -> list[str]:
        args: list[str] = []
        lowered = url.lower()
        is_youtube = (platform is not None and platform.value == "youtube") or "youtube.com" in lowered or "youtu.be" in lowered
        is_twitter = (platform is not None and platform.value == "twitter") or "x.com" in lowered or "twitter.com" in lowered
        is_kick = (platform is not None and platform.value == "kick") or "kick.com" in lowered

        if is_youtube:
            if self.settings.pot_provider_url:
                # yt-dlp resolves PO tokens through the bgutil HTTP plugin. The
                # plugin caches VisitorData and tokens; the backend never uses
                # cookies or account sessions.
                args.extend(
                    [
                        "--extractor-args",
                        f"youtubepot-bgutilhttp:base_url={self.settings.pot_provider_url}",
                        # The pip package also ships the "script" providers,
                        # which spawn Deno at startup to check their version.
                        # That check has a hard 15s timeout and, on a cold
                        # machine, blows past it and fails the whole extraction
                        # with a fake bot-check error. The HTTP provider above
                        # is the supported path, so point the script providers
                        # at a path that cannot exist: yt-dlp then marks them
                        # unavailable instantly instead of probing Deno.
                        "--extractor-args",
                        "youtubepot-bgutilscript:server_home="
                        + str(self.settings.temp_path / "_no_script_pot"),
                    ]
                )
            # By default let yt-dlp choose its own client order: it currently
            # prefers the TV/visionOS clients, which return every format in one
            # request without a bot check. Forcing ``web_safari`` makes some
            # videos fail with "Requested format is not available", costing a
            # full second fetch. Operators can still pin clients explicitly.
            players = (player_client or self.settings.youtube_player_client or "").strip()
            if players:
                args.extend(["--extractor-args", f"youtube:player_client={players}"])
        elif is_twitter:
            args.extend(["--user-agent", "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36"])
            # A tweet with several photos or videos is returned by yt-dlp as a
            # playlist with one entry per media item, all under the one status
            # URL. The visitor pasted a single post, so take its first item
            # during extraction and download. For an ordinary one-media tweet
            # this option is a no-op.
            args.extend(["--playlist-items", "1"])
        return args

    def _env(self) -> dict[str, str]:
        env = os.environ.copy()
        env["PYTHONIOENCODING"] = "utf-8"
        env["PYTHONUTF8"] = "1"
        env["NO_COLOR"] = "1"
        return env

    def _popen_kwargs(self) -> dict[str, Any]:
        if os.name == "nt":
            flags = getattr(subprocess, "CREATE_NO_WINDOW", 0)
            return {"creationflags": flags} if flags else {}
        return {"start_new_session": True}

    async def _terminate(self, process: asyncio.subprocess.Process) -> None:
        if process.returncode is not None:
            return
        if os.name == "nt":
            try:
                subprocess.run(
                    ["taskkill", "/F", "/T", "/PID", str(process.pid)],
                    stdout=subprocess.DEVNULL,
                    stderr=subprocess.DEVNULL,
                    timeout=10,
                    check=False,
                )
            except (OSError, subprocess.SubprocessError):
                process.kill()
        else:
            try:
                os.killpg(os.getpgid(process.pid), signal.SIGKILL)
            except (OSError, ProcessLookupError):
                process.kill()
        try:
            await asyncio.wait_for(process.wait(), timeout=5)
        except (asyncio.TimeoutError, ProcessLookupError):
            pass

    async def _run_json(
        self,
        url: str,
        platform: Platform | None = None,
        timeout: int | None = None,
        extra_args: list[str] | None = None,
        player_client: str | None = None,
    ) -> dict[str, Any]:
        if self._command is None:
            raise AppError(
                "service_unavailable",
                "The extraction service is not configured. The site operator needs to install yt-dlp.",
                status_code=503,
            )

        effective_timeout = timeout or self.settings.extract_timeout_seconds
        args = self._base_args() + self._platform_args(url, platform, player_client) + (extra_args or []) + [
            "--extractor-retries",
            "1",
            "--retries",
            "2",
            "--dump-single-json",
            "--skip-download",
            url,
        ]
        command = self._command + args

        try:
            process = await asyncio.create_subprocess_exec(
                *command,
                stdout=asyncio.subprocess.PIPE,
                stderr=asyncio.subprocess.PIPE,
                env=self._env(),
                **self._popen_kwargs(),
            )
        except (FileNotFoundError, OSError):
            logger.exception("Could not start yt-dlp")
            raise AppError(
                "service_unavailable",
                "The extraction service is unavailable. Try again later.",
                status_code=503,
            ) from None

        started = time.monotonic()
        try:
            stdout, stderr = await asyncio.wait_for(
                process.communicate(),
                timeout=effective_timeout,
            )
        except asyncio.TimeoutError:
            await self._terminate(process)
            raise AppError(
                "extract_timeout",
                "The platform took too long to respond. Try again in a moment.",
                status_code=504,
            ) from None
        except asyncio.CancelledError:
            # A hedged request lost the race; make sure its yt-dlp child does
            # not keep running in the background.
            await self._terminate(process)
            raise

        elapsed = time.monotonic() - started
        stderr_text = stderr.decode("utf-8", "replace")
        logger.info("yt-dlp extract exited %s in %.1fs", process.returncode, elapsed)

        if process.returncode != 0:
            logger.warning("yt-dlp extract failed: %s", stderr_text[-3000:])
            raise _classify_error(stderr_text)

        output = stdout.decode("utf-8", "replace").strip()
        if not output:
            raise AppError(
                "extract_failed",
                "The platform returned an empty response. Try the link again.",
                status_code=502,
            )

        try:
            info = json.loads(output)
        except json.JSONDecodeError:
            logger.warning("yt-dlp returned non-JSON output: %s", output[-1000:])
            raise AppError(
                "extract_failed",
                "The platform returned an unexpected response. Try the link again.",
                status_code=502,
            ) from None

        if not isinstance(info, dict):
            raise AppError("extract_failed", "The platform returned an unexpected response.", 502)
        # A multi-photo or multi-video post arrives as a playlist whose entries
        # all point at the one pasted URL. Collapse it before the playlist
        # guard below, or ordinary posts would be refused as playlists.
        info = _unwrap_single_post(info, url)
        if info.get("_type") == "playlist" or info.get("entries"):
            raise AppError(
                "playlist_unsupported",
                "Playlist links are not supported. Paste a direct link to one video.",
                status_code=422,
            )
        return info

    async def extract(self, url: str, platform: Platform) -> Extraction:
        import time as _t
        _key = f"{platform.value}:{url}"
        _cached = self._extract_cache.get(_key)
        if _cached and (_t.monotonic() - _cached[0]) < self._extract_cache_ttl:
            logger.debug("extract cache hit: %s", _key)
            return _cached[1]
        used_youtube_fallback = False
        youtube_client: str | None = None
        if platform == Platform.TIKTOK:
            # TikTok uses the fast direct+tikwm resolver instead of yt-dlp.
            media = await resolve_tiktok(url, self.settings)
            if media.is_photo:
                raise AppError(
                    "unsupported_media",
                    "TikTok photo posts do not contain a downloadable video. "
                    "Paste a direct link to a public video instead.",
                    status_code=422,
                )
            duration = media.duration_seconds
            if (
                duration
                and duration > self.settings.max_duration_seconds
                and not self._unlimited(platform)
            ):
                hours = self.settings.max_duration_seconds / 3600
                raise AppError(
                    "media_too_long",
                    f"This video is longer than the {hours:g}-hour limit. Shorten it or choose a smaller clip.",
                    status_code=422,
                )
            title = media.title or f"{PLATFORMS[platform].name} public video"
            description = None
            uploader = media.author_unique_id
            thumbnail = _safe_thumbnail(media.cover_url)
            options = build_tiktok_options(media)
            captions = []
            _result = Extraction(
                platform=platform,
                source_url=url,
                title=title,
                description=description,
                uploader=uploader,
                thumbnail_url=thumbnail,
                is_live=False,
                duration_seconds=duration,
                options=options,
                captions=captions,
                player_client=None,
                info_json=None,
            )
            now = _t.monotonic()
            if len(self._extract_cache) >= 128:
                self._extract_cache = {
                    key: value
                    for key, value in self._extract_cache.items()
                    if now - value[0] < self._extract_cache_ttl
                }
            self._extract_cache[_key] = (now, _result)
            return _result
        elif platform == Platform.YOUTUBE:
            try:
                info = await self._run_json(url, platform)
            except AppError as exc:
                if exc.code not in _YOUTUBE_RETRY_CODES:
                    raise
                logger.info(
                    "YouTube fast client failed (%s); retrying with fallback clients",
                    exc.code,
                )
                info = await self._run_json(
                    url,
                    platform,
                    timeout=self.settings.extract_timeout_seconds,
                    player_client=_YOUTUBE_FALLBACK_CLIENTS,
                )
                used_youtube_fallback = True
                youtube_client = _YOUTUBE_FALLBACK_CLIENTS
        else:
            info = await self._run_json(url, platform)

        info = _unwrap_single_post(info, url)

        # YouTube's fastest web client occasionally returns a page without
        # playable formats (SABR-only experiments). Retry with a broader client
        # set only in that case, so normal links stay fast.
        if (
            platform == Platform.YOUTUBE
            and not used_youtube_fallback
            and not _has_playable_formats(info)
        ):
            logger.info("YouTube fast client returned no formats; retrying with fallback clients")
            try:
                fallback_info = await self._run_json(
                    url,
                    platform,
                    timeout=self.settings.extract_timeout_seconds,
                    player_client=_YOUTUBE_FALLBACK_CLIENTS,
                )
            except AppError:
                logger.warning("YouTube fallback client also failed")
            else:
                if _has_playable_formats(fallback_info):
                    info = fallback_info
                    youtube_client = _YOUTUBE_FALLBACK_CLIENTS

        if _is_live(info):
            raise AppError(
                "live_unsupported",
                "This is a live stream. Clipwell saves completed videos, not live broadcasts. "
                "Try a replay or VOD link instead.",
                status_code=422,
            )

        duration = _as_int(info.get("duration"))
        if (
            duration
            and duration > self.settings.max_duration_seconds
            and not self._unlimited(platform)
        ):
            hours = self.settings.max_duration_seconds / 3600
            raise AppError(
                "media_too_long",
                f"This video is longer than the {hours:g}-hour limit. Shorten it or choose a smaller clip.",
                status_code=422,
            )

        title = (
            _clean_text(info.get("title"), 300, multiline=False)
            or f"{PLATFORMS[platform].name} public video"
        )
        description = _clean_text(info.get("description"), self.settings.max_description_chars)
        uploader = (
            _clean_text(
                info.get("uploader")
                or info.get("channel")
                or info.get("creator")
                or info.get("uploader_id"),
                200,
                multiline=False,
            )
            or None
        )

        thumbnail = _safe_thumbnail(info.get("thumbnail"))
        if thumbnail is None:
            thumbnails = info.get("thumbnails")
            if isinstance(thumbnails, list):
                for entry in reversed(thumbnails):
                    if isinstance(entry, dict):
                        thumbnail = _safe_thumbnail(entry.get("url"))
                        if thumbnail:
                            break

        options = build_options(
            info,
            duration_seconds=duration,
            ffmpeg_available=self.ffmpeg_available,
        )
        captions = _caption_tracks(info)

        cached_info: str | None = None
        if platform == Platform.YOUTUBE:
            try:
                cached_info = json.dumps(
                    _slim_download_info(info),
                    ensure_ascii=False,
                    separators=(",", ":"),
                )
            except (TypeError, ValueError):
                logger.warning("Could not cache download info for %s", url)

        _result = Extraction(
            platform=platform,
            source_url=url,
            title=title,
            description=description,
            uploader=uploader,
            thumbnail_url=thumbnail,
            is_live=False,
            duration_seconds=duration,
            options=options,
            captions=captions,
            player_client=youtube_client,
            info_json=cached_info,
        )
        now = _t.monotonic()
        # Drop stale entries so the in-process cache cannot grow without bound
        # on a long-running server.
        if len(self._extract_cache) >= 128:
            self._extract_cache = {
                key: value
                for key, value in self._extract_cache.items()
                if now - value[0] < self._extract_cache_ttl
            }
        self._extract_cache[_key] = (now, _result)
        return _result

    async def download(
        self,
        url: str,
        plan: OptionPlan,
        workdir: Path,
        on_progress: Callable[[int, int | None], None],
        on_stage: Callable[[str, str], None] | None = None,
        platform: Platform | None = None,
        player_client: str | None = None,
        info_json: str | None = None,
        direct_url: str | None = None,
    ) -> Path:
        if self._command is None:
            raise AppError(
                "service_unavailable",
                "The download service is not configured. The site operator needs to install yt-dlp.",
                status_code=503,
            )

        workdir.mkdir(parents=True, exist_ok=True, mode=0o700)
        template = str(workdir / "media.%(ext)s")
        unbounded = self._unlimited(platform)
        common_args = [
            "--newline",
            "--progress",
            "--no-part",
            "--restrict-filenames",
            "-f",
            plan.selector,
            "-o",
            template,
        ]
        if not unbounded:
            common_args.extend(
                ["--max-filesize", str(self.settings.max_file_size_bytes)]
            )
        job_timeout = (
            self.settings.long_download_timeout_seconds
            if unbounded
            else self.settings.job_timeout_seconds
        )

        # TikTok uses direct URL streaming instead of yt-dlp.
        if platform is Platform.TIKTOK and direct_url:
            return await self._download_tiktok_direct(
                direct_url, plan, workdir, on_progress, job_timeout
            )

        if plan.kind == "video":
            needs_merge = "+" in plan.selector or "bestvideo" in plan.selector
            if needs_merge and not self.ffmpeg_available:
                raise AppError(
                    "service_unavailable",
                    "This server cannot merge video and audio because FFmpeg is missing.",
                    status_code=503,
                )
            if self.ffmpeg_available:
                common_args.extend(["--merge-output-format", "mp4"])
        elif plan.audio_format:
            if not self.ffmpeg_available:
                raise AppError(
                    "service_unavailable",
                    "This server cannot convert audio because FFmpeg is missing.",
                    status_code=503,
                )
            common_args.extend(["-x", "--audio-format", plan.audio_format])
            if plan.audio_quality:
                common_args.extend(["--audio-quality", plan.audio_quality])

        lowered = url.lower()
        is_youtube = (
            (platform is not None and platform.value == "youtube")
            or "youtube.com" in lowered
            or "youtu.be" in lowered
        )

        # Reusing the extraction result skips a second metadata fetch. The slim
        # info file only lives in the job's private work directory.
        info_path: Path | None = None
        if is_youtube and info_json:
            try:
                info_path = workdir / "source.info.json"
                info_path.write_text(info_json, encoding="utf-8")
                info_path.chmod(0o600)
            except OSError:
                logger.warning("Could not write cached media info; extracting live instead")
                info_path = None

        # Each attempt is (player client, cached info file). Cached info skips a
        # second metadata fetch, but the format URLs in it only carry the PO
        # token minted during extraction. When those URLs are refused there is
        # nothing to repair, so a YouTube download always keeps a second attempt
        # that ignores the cache and extracts live with a fresh token.
        plans: list[tuple[str | None, Path | None]] = []
        if info_path is not None:
            plans.append((None, info_path))
            plans.append((_YOUTUBE_FALLBACK_CLIENTS, None))
        elif is_youtube:
            if player_client:
                # Reuse the client that succeeded during extraction so a video
                # does not pay for the fast client failing a second time.
                plans.append((player_client, None))
                if player_client != _YOUTUBE_FALLBACK_CLIENTS:
                    plans.append((_YOUTUBE_FALLBACK_CLIENTS, None))
            else:
                plans.append((None, None))
                plans.append((_YOUTUBE_FALLBACK_CLIENTS, None))
        else:
            plans.append((None, None))

        last_error: AppError | None = None
        for index, (client, attempt_info) in enumerate(plans):
            platform_args = (
                []
                if attempt_info is not None
                else self._platform_args(url, platform, client)
            )
            source_args = (
                ["--load-info-json", str(attempt_info)]
                if attempt_info is not None
                else [url]
            )
            args = (
                self._base_args()
                + platform_args
                + common_args
                + source_args
            )

            try:
                process = await asyncio.create_subprocess_exec(
                    *(self._command + args),
                    stdout=asyncio.subprocess.PIPE,
                    stderr=asyncio.subprocess.PIPE,
                    env=self._env(),
                    **self._popen_kwargs(),
                )
            except (FileNotFoundError, OSError):
                logger.exception("Could not start yt-dlp download")
                raise AppError(
                    "service_unavailable",
                    "The download service is unavailable. Try again later.",
                    status_code=503,
                ) from None

            async def consume() -> tuple[int, str]:
                stderr_chunks: list[bytes] = []

                async def read_stderr() -> None:
                    assert process.stderr is not None
                    while True:
                        chunk = await process.stderr.read(8192)
                        if not chunk:
                            break
                        if sum(len(item) for item in stderr_chunks) < 64_000:
                            stderr_chunks.append(chunk)

                stderr_task = asyncio.create_task(read_stderr())
                assert process.stdout is not None
                try:
                    while True:
                        line = await process.stdout.readline()
                        if not line:
                            break
                        text = line.decode("utf-8", "replace")
                        if on_stage is not None:
                            if "[Merger]" in text or "[VideoConvertor]" in text:
                                on_stage("merging", "Merging video and audio")
                            elif "[ExtractAudio]" in text or "[FixupM3u8]" in text:
                                on_stage("processing", "Converting the file")
                        match = _PROGRESS_RE.search(text)
                        if not match:
                            continue
                        try:
                            percent = max(0, min(100, int(float(match.group(1)))))
                        except ValueError:
                            continue
                        eta = None
                        eta_match = re.search(r"ETA\s+(\d{1,2}):(\d{2})(?::(\d{2}))?", text)
                        if eta_match:
                            parts = [int(x) for x in eta_match.groups() if x is not None]
                            if len(parts) == 2:
                                eta = parts[0] * 60 + parts[1]
                            elif len(parts) == 3:
                                eta = parts[0] * 3600 + parts[1] * 60 + parts[2]
                        try:
                            on_progress(percent, eta)
                        except Exception:  # Progress reporting must never break a download.
                            logger.exception("Progress callback failed")
                finally:
                    await stderr_task
                code = await process.wait()
                return code, b"".join(stderr_chunks).decode("utf-8", "replace")

            try:
                return_code, stderr_text = await asyncio.wait_for(
                    consume(), timeout=job_timeout
                )
            except asyncio.TimeoutError:
                await self._terminate(process)
                raise AppError(
                    "download_timeout",
                    "The download took too long and was stopped. Try a smaller format or try again later.",
                    status_code=504,
                ) from None

            if return_code == 0:
                break

            logger.warning("yt-dlp download failed: %s", stderr_text[-3000:])
            error = _classify_error(stderr_text)
            if (
                index == 0
                and len(plans) > 1
                and error.code in _YOUTUBE_RETRY_CODES
            ):
                last_error = error
                for leftover in workdir.iterdir():
                    if leftover.is_file():
                        leftover.unlink(missing_ok=True)
                logger.info(
                    "YouTube download failed with the first client set (%s); retrying with a live extraction",
                    error.code,
                )
                continue
            raise error
        else:
            assert last_error is not None
            raise last_error

        candidates = [
            path
            for path in workdir.iterdir()
            if path.is_file()
            and not path.name.endswith((".part", ".ytdl", ".temp"))
            and path.suffix.lower() != ".json"
        ]
        if info_path is not None:
            info_path.unlink(missing_ok=True)
        if not candidates:
            raise AppError(
                "download_failed",
                "The platform finished without producing a file. Try a different format.",
                status_code=502,
            )

        expected = workdir / f"media.{plan.ext}"
        target = expected if expected.is_file() else max(candidates, key=lambda path: path.stat().st_size)

        resolved = target.resolve()
        if not resolved.is_relative_to(workdir.resolve()):
            raise AppError("download_failed", "The prepared file failed a safety check.", 500)

        size = resolved.stat().st_size
        if size <= 0:
            raise AppError("download_failed", "The prepared file was empty. Try again.", 502)
        if not unbounded and size > self.settings.max_file_size_bytes:
            resolved.unlink(missing_ok=True)
            raise AppError(
                "file_too_large",
                f"The finished file is larger than the {self.settings.max_file_size_mb} MB limit.",
                status_code=413,
            )
        return resolved

    async def _download_tiktok_direct(
        self,
        direct_url: str,
        plan: OptionPlan,
        workdir: Path,
        on_progress: Callable[[int, int | None], None],
        job_timeout: int,
    ) -> Path:
        """Stream a TikTok direct URL to disk via httpx, bypassing yt-dlp."""

        workdir.mkdir(parents=True, exist_ok=True, mode=0o700)
        target = workdir / f"media.{plan.ext}"
        headers = {
            "User-Agent": _CHROME_UA,
            "Referer": "https://www.tiktok.com/",
        }

        async def _stream() -> None:
            async with httpx.AsyncClient(
                headers=headers,
                follow_redirects=True,
                timeout=httpx.Timeout(
                    connect=self.settings.tiktok_direct_connect_timeout_seconds,
                    read=self.settings.tiktok_direct_read_timeout_seconds,
                ),
            ) as client:
                try:
                    response = await client.get(direct_url)
                except httpx.TimeoutException as exc:
                    raise AppError(
                        "download_timeout",
                        "The download took too long and was stopped. Try a smaller format or try again later.",
                        status_code=504,
                    ) from exc
                except httpx.HTTPError as exc:
                    raise AppError(
                        "download_failed",
                        "The platform did not deliver the file. Try again later.",
                        status_code=502,
                    ) from exc

                if response.status_code in (403, 410):
                    # Signed URL expired: the caller will re-resolve and retry.
                    raise AppError(
                        "download_failed",
                        "The media URL expired. Refresh the link and try again.",
                        status_code=502,
                    )
                if response.status_code != 200:
                    raise AppError(
                        "download_failed",
                        f"The platform returned HTTP {response.status_code}.",
                        status_code=502,
                    )

                # Validate redirect hops stay on TikTok CDN hosts.
                for hop in response.history:
                    if not _validate_tiktok_hop(hop.url.hostname):
                        raise AppError(
                            "download_failed",
                            "The media URL redirected outside TikTok's CDN.",
                            status_code=422,
                        )

                content_length = response.headers.get("content-length")
                total_bytes = int(content_length) if content_length else None
                downloaded = 0

                with target.open("wb") as f:
                    async for chunk in response.aiter_bytes(1024 * 1024):
                        if chunk:
                            f.write(chunk)
                            downloaded += len(chunk)
                            if (
                                total_bytes
                                and downloaded > self.settings.max_file_size_bytes
                            ):
                                f.close()
                                target.unlink(missing_ok=True)
                                raise AppError(
                                    "file_too_large",
                                    f"The finished file is larger than the {self.settings.max_file_size_mb} MB limit.",
                                    status_code=413,
                                )
                            if on_progress and total_bytes:
                                percent = int(downloaded / total_bytes * 100)
                                on_progress(min(90, percent), None)

        try:
            await asyncio.wait_for(_stream(), timeout=job_timeout)
        except asyncio.TimeoutError:
            target.unlink(missing_ok=True)
            raise AppError(
                "download_timeout",
                "The download took too long and was stopped. Try a smaller format or try again later.",
                status_code=504,
            ) from None
        except AppError:
            target.unlink(missing_ok=True)
            raise

        size = target.stat().st_size
        if size <= 0:
            target.unlink(missing_ok=True)
            raise AppError(
                "download_failed", "The prepared file was empty. Try again.", 502
            )
        if not self._unlimited(Platform.TIKTOK) and size > self.settings.max_file_size_bytes:
            target.unlink(missing_ok=True)
            raise AppError(
                "file_too_large",
                f"The finished file is larger than the {self.settings.max_file_size_mb} MB limit.",
                status_code=413,
            )
        return target

    async def _download_tiktok_audio(
        self,
        audio_url: str,
        workdir: Path,
        on_progress: Callable[[int, int | None], None] | None,
        timeout: int | None,
    ) -> Path:
        """Stream TikTok audio (music_url or play_url) for transcription."""
        workdir.mkdir(parents=True, exist_ok=True, mode=0o700)
        target = workdir / "audio.mp3"
        headers = {
            "User-Agent": _CHROME_UA,
            "Referer": "https://www.tiktok.com/",
        }

        async def _stream() -> None:
            async with httpx.AsyncClient(
                headers=headers,
                follow_redirects=True,
                timeout=httpx.Timeout(
                    connect=self.settings.tiktok_direct_connect_timeout_seconds,
                    read=self.settings.tiktok_direct_read_timeout_seconds,
                ),
            ) as client:
                try:
                    response = await client.get(audio_url)
                except httpx.TimeoutException as exc:
                    raise AppError(
                        "transcribe_timeout",
                        "Preparing the audio took too long. Try again in a moment.",
                        status_code=504,
                    ) from exc
                except httpx.HTTPError as exc:
                    raise AppError(
                        "transcribe_failed",
                        "The platform did not deliver the audio. Try again later.",
                        status_code=502,
                    ) from exc

                if response.status_code in (403, 410):
                    raise AppError(
                        "transcribe_failed",
                        "The media URL expired. Refresh the link and try again.",
                        status_code=502,
                    )
                if response.status_code != 200:
                    raise AppError(
                        "transcribe_failed",
                        f"The platform returned HTTP {response.status_code}.",
                        status_code=502,
                    )

                for hop in response.history:
                    if not _validate_tiktok_hop(hop.url.hostname):
                        raise AppError(
                            "transcribe_failed",
                            "The media URL redirected outside TikTok's CDN.",
                            status_code=422,
                        )

                downloaded = 0
                with target.open("wb") as f:
                    async for chunk in response.aiter_bytes(1024 * 1024):
                        if chunk:
                            f.write(chunk)
                            downloaded += len(chunk)

        try:
            if timeout:
                await asyncio.wait_for(_stream(), timeout=timeout)
            else:
                await _stream()
        except asyncio.TimeoutError:
            target.unlink(missing_ok=True)
            raise AppError(
                "transcribe_timeout",
                "Preparing the audio took too long. Try again in a moment.",
                status_code=504,
            ) from None
        except AppError:
            target.unlink(missing_ok=True)
            raise

        size = target.stat().st_size
        if size <= 0:
            target.unlink(missing_ok=True)
            raise AppError(
                "transcribe_failed", "The prepared audio was empty. Try again.", 502
            )
        return target

    async def download_audio(
        self,
        url: str,
        platform: Platform | None,
        workdir: Path,
        on_progress: Callable[[int, int | None], None] | None = None,
        timeout: int | None = None,
    ) -> Path:
        """Download the best audio stream for speech-to-text.

        Unlike ``download`` this never post-processes or converts the file;
        Whisper decodes the container directly, which keeps transcription fast.
        """

        if self._command is None:
            raise AppError(
                "service_unavailable",
                "The transcription service is not configured. The site operator needs to install yt-dlp.",
                status_code=503,
            )

        workdir.mkdir(parents=True, exist_ok=True, mode=0o700)

        # TikTok transcription audio: stream music_url or play_url directly.
        if platform is Platform.TIKTOK:
            media = await resolve_tiktok(url, self.settings)
            audio_url = media.music_url or media.play_url
            if not audio_url:
                raise AppError(
                    "transcribe_failed",
                    "The platform did not return an audio track for this link.",
                    status_code=502,
                )
            return await self._download_tiktok_audio(
                audio_url, workdir, on_progress, self.settings.transcribe_timeout_seconds or None
            )

        common_args = [
            "--newline",
            "--progress",
            "--no-part",
            "--restrict-filenames",
            "-f",
            "bestaudio/best",
            "-o",
            str(workdir / "audio.%(ext)s"),
        ]

        lowered = url.lower()
        is_youtube = (
            (platform is not None and platform.value == "youtube")
            or "youtube.com" in lowered
            or "youtu.be" in lowered
        )
        clients: list[str | None] = [None]
        if is_youtube:
            clients.append(_YOUTUBE_FALLBACK_CLIENTS)

        last_error: AppError | None = None
        for index, player_client in enumerate(clients):
            args = (
                self._base_args()
                + self._platform_args(url, platform, player_client)
                + common_args
                + [url]
            )

            try:
                process = await asyncio.create_subprocess_exec(
                    *(self._command + args),
                    stdout=asyncio.subprocess.PIPE,
                    stderr=asyncio.subprocess.PIPE,
                    env=self._env(),
                    **self._popen_kwargs(),
                )
            except (FileNotFoundError, OSError):
                logger.exception("Could not start yt-dlp audio download")
                raise AppError(
                    "service_unavailable",
                    "The transcription service is unavailable. Try again later.",
                    status_code=503,
                ) from None

            async def consume() -> tuple[int, str]:
                stderr_chunks: list[bytes] = []

                async def read_stderr() -> None:
                    assert process.stderr is not None
                    while True:
                        chunk = await process.stderr.read(8192)
                        if not chunk:
                            break
                        if sum(len(item) for item in stderr_chunks) < 64_000:
                            stderr_chunks.append(chunk)

                stderr_task = asyncio.create_task(read_stderr())
                assert process.stdout is not None
                try:
                    while True:
                        line = await process.stdout.readline()
                        if not line:
                            break
                        text = line.decode("utf-8", "replace")
                        match = _PROGRESS_RE.search(text)
                        if not match or on_progress is None:
                            continue
                        try:
                            percent = max(0, min(100, int(float(match.group(1)))))
                        except ValueError:
                            continue
                        eta = None
                        eta_match = re.search(r"ETA\s+(\d{1,2}):(\d{2})(?::(\d{2}))?", text)
                        if eta_match:
                            parts = [int(x) for x in eta_match.groups() if x is not None]
                            if len(parts) == 2:
                                eta = parts[0] * 60 + parts[1]
                            elif len(parts) == 3:
                                eta = parts[0] * 3600 + parts[1] * 60 + parts[2]
                        try:
                            on_progress(percent, eta)
                        except Exception:
                            logger.exception("Audio progress callback failed")
                finally:
                    await stderr_task
                code = await process.wait()
                return code, b"".join(stderr_chunks).decode("utf-8", "replace")

            try:
                return_code, stderr_text = await asyncio.wait_for(
                    consume(),
                    timeout=timeout or self.settings.transcribe_timeout_seconds or None,
                )
            except asyncio.TimeoutError:
                await self._terminate(process)
                raise AppError(
                    "transcribe_timeout",
                    "Preparing the audio took too long. Try again in a moment.",
                    status_code=504,
                ) from None

            if return_code == 0:
                break

            logger.warning("yt-dlp audio download failed: %s", stderr_text[-3000:])
            error = _classify_error(stderr_text)
            if (
                index == 0
                and len(clients) > 1
                and error.code in _YOUTUBE_RETRY_CODES
            ):
                last_error = error
                for leftover in workdir.iterdir():
                    if leftover.is_file():
                        leftover.unlink(missing_ok=True)
                logger.info(
                    "YouTube fast client failed during audio download (%s); retrying with fallback clients",
                    error.code,
                )
                continue
            raise error
        else:
            assert last_error is not None
            raise last_error

        candidates = [
            path
            for path in workdir.iterdir()
            if path.is_file() and not path.name.endswith((".part", ".ytdl", ".temp"))
        ]
        if not candidates:
            raise AppError(
                "transcribe_failed",
                "The platform finished without producing an audio track. Try another link.",
                status_code=502,
            )

        target = max(candidates, key=lambda path: path.stat().st_size)
        resolved = target.resolve()
        if not resolved.is_relative_to(workdir.resolve()):
            raise AppError("transcribe_failed", "The prepared audio failed a safety check.", 500)
        if resolved.stat().st_size <= 0:
            raise AppError("transcribe_failed", "The prepared audio was empty. Try again.", 502)
        return resolved

    async def fetch_subtitle(
        self,
        url: str,
        lang: str,
        auto: bool,
        workdir: Path,
        platform: Platform | None = None,
    ) -> SubtitleResult:
        if self._command is None:
            raise AppError(
                "service_unavailable",
                "The caption service is not configured. The site operator needs to install yt-dlp.",
                status_code=503,
            )

        # TikTok has no caption tracks via the fast resolver.
        if platform is Platform.TIKTOK:
            raise AppError(
                "captions_unavailable",
                "The platform did not return that caption track. It may have been removed.",
                status_code=404,
            )

        workdir.mkdir(parents=True, exist_ok=True, mode=0o700)
        args = self._base_args() + self._platform_args(url, platform) + [
            "--skip-download",
            "--write-auto-subs" if auto else "--write-subs",
            "--sub-langs",
            lang,
            "--sub-format",
            "vtt/srt/best",
            "--no-post-overwrites",
            "-o",
            str(workdir / "caption.%(ext)s"),
            url,
        ]

        try:
            process = await asyncio.create_subprocess_exec(
                *(self._command + args),
                stdout=asyncio.subprocess.PIPE,
                stderr=asyncio.subprocess.PIPE,
                env=self._env(),
                **self._popen_kwargs(),
            )
        except (FileNotFoundError, OSError):
            raise AppError("service_unavailable", "The caption service is unavailable.", 503) from None

        try:
            _, stderr = await asyncio.wait_for(
                process.communicate(), timeout=self.settings.caption_timeout_seconds
            )
        except asyncio.TimeoutError:
            await self._terminate(process)
            raise AppError(
                "caption_timeout",
                "The platform took too long to provide that caption track.",
                status_code=504,
            ) from None

        if process.returncode != 0:
            stderr_text = stderr.decode("utf-8", "replace")
            logger.warning("yt-dlp caption failed: %s", stderr_text[-2000:])
            raise _classify_error(stderr_text)

        files = sorted(
            (
                path
                for path in workdir.iterdir()
                if path.is_file() and path.suffix.lower() in {".vtt", ".srt"}
            ),
            key=lambda path: path.stat().st_size,
            reverse=True,
        )
        if not files:
            raise AppError(
                "captions_unavailable",
                "The platform did not return that caption track. It may have been removed.",
                status_code=404,
            )

        target = files[0]
        if target.stat().st_size > self.settings.max_caption_bytes:
            raise AppError(
                "captions_too_large",
                "That caption track is too large to process.",
                status_code=413,
            )

        raw = target.read_text(encoding="utf-8-sig", errors="replace")
        try:
            return convert_subtitle(raw)
        except ValueError:
            raise AppError(
                "captions_unavailable",
                "That caption track did not contain readable timed text.",
                status_code=422,
            ) from None

    @staticmethod
    def guess_media_type(filename: str) -> str:
        media_type, _ = mimetypes.guess_type(filename)
        return media_type or "application/octet-stream"
