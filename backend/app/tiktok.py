from __future__ import annotations

import asyncio
import json
import logging
import re
from dataclasses import dataclass
from typing import Any
from urllib.parse import quote, urlsplit

import httpx

from .config import Settings
from .errors import AppError

logger = logging.getLogger(__name__)

# ---------------------------------------------------------------------------
# TikTok fast resolver: direct page scrape + tikwm API fallback.
# Replaces yt-dlp for TikTok extraction/download/audio/captions.
# ---------------------------------------------------------------------------

_TIKTOK_HOST_SUFFIX = ".tiktok.com"
_CDN_HOST_SUFFIXES = (
    ".tiktokcdn.com",
    ".tiktokcdn-us.com",
    ".tiktokcdn-eu.com",
    ".tiktokcdn-in.com",
)

_CHROME_UA = (
    "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 "
    "(KHTML, like Gecko) Chrome/126.0.0.0 Safari/537.36"
)

_REGION_LANDING_PATHS = ("/in/about",)


@dataclass(frozen=True, slots=True)
class TikTokMedia:
    """Resolved TikTok media metadata. All URLs are provider-reported."""

    video_id: str
    title: str | None
    author_unique_id: str | None
    duration_seconds: int | None
    cover_url: str | None
    play_url: str | None          # no-watermark MP4
    wmplay_url: str | None        # watermarked MP4
    music_url: str | None         # MP3
    play_size: int | None
    wm_size: int | None
    height: int | None            # only when reported by the provider
    is_photo: bool = False


def _validate_cdn_url(url: str | None) -> str | None:
    """Return the URL only if it is https and hosted on a TikTok CDN suffix."""
    if not url:
        return None
    try:
        parsed = urlsplit(url)
    except ValueError:
        return None
    if parsed.scheme != "https" or not parsed.hostname:
        return None
    host = parsed.hostname.lower()
    if not any(host.endswith(suffix) for suffix in _CDN_HOST_SUFFIXES):
        return None
    return url


def _validate_tiktok_hop(host: str | None) -> bool:
    """True when a redirect hop stays on *.tiktok.com."""
    if not host:
        return False
    host = host.lower()
    return host == "tiktok.com" or host.endswith(_TIKTOK_HOST_SUFFIX)


def _decode_unicode_escapes(value: str) -> str:
    """Decode backslash-u escape sequences in a JSON-string fragment."""
    try:
        return json.loads('"' + value + '"')
    except (json.JSONDecodeError, ValueError):
        return value


def _extract_universal_data(html: str) -> dict[str, Any] | None:
    """Parse __UNIVERSAL_DATA_FOR_REHYDRATION__ from a TikTok page."""
    marker = "__UNIVERSAL_DATA_FOR_REHYDRATION__"
    idx = html.find(marker)
    if idx < 0:
        return None
    # Find the opening { of the JSON assignment after the marker.
    start = html.find("{", idx)
    if start < 0:
        return None
    # Balance braces to find the end of the JSON object.
    depth = 0
    in_string = False
    escape = False
    for i in range(start, len(html)):
        ch = html[i]
        if escape:
            escape = False
            continue
        if ch == "\\":
            escape = True
            continue
        if ch == '"' and not in_string:
            in_string = True
            continue
        if ch == '"' and in_string:
            in_string = False
            continue
        if in_string:
            continue
        if ch == "{":
            depth += 1
        elif ch == "}":
            depth -= 1
            if depth == 0:
                blob = html[start : i + 1]
                try:
                    return json.loads(blob)
                except json.JSONDecodeError:
                    return None
    return None


def _extract_sigi_state(html: str) -> dict[str, Any] | None:
    """Parse legacy SIGI_STATE JSON from a TikTok page."""
    marker = "SIGI_STATE"
    idx = html.find(marker)
    if idx < 0:
        return None
    start = html.find("{", idx)
    if start < 0:
        return None
    depth = 0
    in_string = False
    escape = False
    for i in range(start, len(html)):
        ch = html[i]
        if escape:
            escape = False
            continue
        if ch == "\\":
            escape = True
            continue
        if ch == '"' and not in_string:
            in_string = True
            continue
        if ch == '"' and in_string:
            in_string = False
            continue
        if in_string:
            continue
        if ch == "{":
            depth += 1
        elif ch == "}":
            depth -= 1
            if depth == 0:
                blob = html[start : i + 1]
                try:
                    return json.loads(blob)
                except json.JSONDecodeError:
                    return None
    return None


def _parse_direct_page(html: str, url: str) -> TikTokMedia:
    """Parse TikTok media from a direct page HTML response."""
    video_id = _video_id_from_url(url)

    universal = _extract_universal_data(html)
    if universal:
        # Navigate the nested structure: __DEFAULT_SCOPE__ -> webapp.video-detail -> itemInfo.itemStruct
        scope = universal.get("__DEFAULT_SCOPE__", {})
        if isinstance(scope, dict):
            detail = scope.get("webapp", {}).get("video-detail", {})
            if isinstance(detail, dict):
                item = detail.get("itemInfo", {}).get("itemStruct", {})
                if isinstance(item, dict) and item:
                    return _media_from_item_struct(item, video_id)

    sigi = _extract_sigi_state(html)
    if sigi:
        # SIGI_STATE has ItemModule -> <id> -> fields
        item_module = sigi.get("ItemModule", {})
        if isinstance(item_module, dict):
            for _key, item in item_module.items():
                if isinstance(item, dict) and item:
                    return _media_from_item_struct(item, video_id)

    # Regex fallback on raw HTML.
    media = _regex_parse(html, video_id)
    if media:
        return media

    raise AppError(
        "extraction_failed",
        "TikTok did not return video data for this link. It may be temporarily "
        "blocked or restricted. Try again in a moment.",
        status_code=502,
    )


def _video_id_from_url(url: str) -> str:
    """Extract the TikTok video id from the URL path."""
    try:
        parsed = urlsplit(url)
    except ValueError:
        return "unknown"
    parts = [p for p in parsed.path.split("/") if p]
    if parts:
        return parts[-1]
    return "unknown"


def _media_from_item_struct(item: dict[str, Any], video_id: str) -> TikTokMedia:
    """Build TikTokMedia from a parsed itemStruct (universal data or SIGI_STATE)."""
    video = item.get("video", {}) or {}
    download_addrs = video.get("downloadAddrs", []) or []
    play_addr = video.get("playAddr", {}) or {}
    download_addr = video.get("downloadAddr", {}) or {}
    dynamic_cover = video.get("dynamicCover", {}) or {}
    cover = video.get("cover", {}) or {}
    origin_cover = video.get("originCover", {}) or {}
    music = item.get("music", {}) or {}

    # The first download addr is typically the no-watermark URL.
    play_url = download_addrs[0] if download_addrs else None
    if not play_url and isinstance(play_addr, dict):
        play_url = play_addr.get("url") or play_addr.get("src")
    if not play_url and isinstance(download_addr, dict):
        play_url = download_addr.get("url") or download_addr.get("src")

    wm_url = None
    if isinstance(play_addr, dict):
        wm_url = play_addr.get("url") or play_addr.get("src")
    if not wm_url and isinstance(download_addr, dict):
        wm_url = download_addr.get("url") or download_addr.get("src")

    # Cover: prefer dynamic/ai cover, fall back to origin cover.
    cover_url = (
        dynamic_cover.get("url") if isinstance(dynamic_cover, dict) else None
    ) or (
        cover.get("url") if isinstance(cover, dict) else None
    ) or (
        origin_cover.get("url") if isinstance(origin_cover, dict) else None
    )

    music_url = music.get("playUrl") if isinstance(music, dict) else None
    title = item.get("desc") or item.get("title")
    author = item.get("author", {}) or {}
    author_unique_id = author.get("uniqueId") if isinstance(author, dict) else None
    duration = item.get("duration")
    height = video.get("height")

    is_photo = item.get("image_post_info") is not None or (
        not play_url and not wm_url
    )

    return TikTokMedia(
        video_id=video_id,
        title=_clean_text(title),
        author_unique_id=_clean_text(author_unique_id) if author_unique_id else None,
        duration_seconds=_as_int(duration),
        cover_url=_validate_cdn_url(cover_url),
        play_url=_validate_cdn_url(play_url),
        wmplay_url=_validate_cdn_url(wm_url),
        music_url=_validate_cdn_url(music_url),
        play_size=None,
        wm_size=None,
        height=_as_int(height),
        is_photo=is_photo,
    )


def _regex_parse(html: str, video_id: str) -> TikTokMedia | None:
    """Last-resort regex extraction from raw TikTok HTML."""
    patterns = {
        "play_addr": r'"playAddr"\s*:\s*"([^"]+)"',
        "download_addr": r'"downloadAddr"\s*:\s*"([^"]+)"',
        "dynamic_cover": r'"dynamicCover"\s*:\s*"([^"]+)"',
        "cover": r'"cover"\s*:\s*"([^"]+)"',
        "unique_id": r'"uniqueId"\s*:\s*"([^"]+)"',
        "desc": r'"desc"\s*:\s*"([^"]+)"',
        "duration": r'"duration"\s*:\s*(\d+)',
        "music_play_url": r'"playUrl"\s*:\s*"([^"]+)"',
    }
    found: dict[str, str] = {}
    for name, pattern in patterns.items():
        match = re.search(pattern, html)
        if match:
            found[name] = _decode_unicode_escapes(match.group(1))

    play_url = found.get("play_addr") or found.get("download_addr")
    if not play_url:
        return None

    cover_url = found.get("dynamic_cover") or found.get("cover")
    duration_raw = found.get("duration")

    return TikTokMedia(
        video_id=video_id,
        title=_clean_text(found.get("desc")),
        author_unique_id=_clean_text(found.get("unique_id")) if found.get("unique_id") else None,
        duration_seconds=_as_int(duration_raw),
        cover_url=_validate_cdn_url(cover_url),
        play_url=_validate_cdn_url(play_url),
        wmplay_url=_validate_cdn_url(play_url),  # regex can't distinguish
        music_url=_validate_cdn_url(found.get("music_play_url")),
        play_size=None,
        wm_size=None,
        height=None,
        is_photo=False,
    )


def _clean_text(value: Any) -> str | None:
    if value is None:
        return None
    text = str(value).strip()
    return text or None


def _as_int(value: Any) -> int | None:
    try:
        return int(float(value))
    except (TypeError, ValueError):
        return None


async def _resolve_direct(
    url: str,
    connect_timeout: float = 5.0,
    read_timeout: float = 10.0,
    transport: httpx.AsyncBaseTransport | None = None,
) -> TikTokMedia:
    """Resolve TikTok media by scraping the tiktok.com page directly."""
    headers = {
        "User-Agent": _CHROME_UA,
        "Referer": "https://www.tiktok.com/",
        "Accept": "text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8",
        "Accept-Language": "en-US,en;q=0.9",
    }

    async with httpx.AsyncClient(
        headers=headers,
        follow_redirects=True,
        timeout=httpx.Timeout(
            connect=connect_timeout,
            read=read_timeout,
            write=read_timeout,
            pool=read_timeout,
        ),
        transport=transport,
    ) as client:
        try:
            response = await client.get(url)
        except httpx.TimeoutException as exc:
            raise AppError(
                "extract_timeout",
                "TikTok took too long to respond. Try again in a moment.",
                status_code=504,
            ) from exc
        except httpx.HTTPError as exc:
            raise AppError(
                "extraction_failed",
                "TikTok did not return video data for this link. Try again in a moment.",
                status_code=502,
            ) from exc

        status = response.status_code
        if status in (403, 429):
            raise AppError(
                "platform_blocked",
                "TikTok is blocking requests from this server. Try again later or "
                "use the platform's own download option.",
                status_code=502,
            )
        if status == 404:
            raise AppError(
                "unavailable",
                "That TikTok video is no longer available.",
                status_code=422,
            )

        # Validate every redirect hop stays on tiktok.com.
        for hop in response.history:
            if not _validate_tiktok_hop(hop.url.hostname):
                raise AppError(
                    "extraction_failed",
                    "TikTok redirected away from tiktok.com, so the link was not followed.",
                    status_code=422,
                )

        html = response.text

        # Fail fast on region landing / captcha / shell page.
        final_path = urlsplit(str(response.url)).path or ""
        if any(final_path.rstrip("/").startswith(p.rstrip("/")) for p in _REGION_LANDING_PATHS):
            raise AppError(
                "geo_blocked",
                "This TikTok video is not available from the server's region.",
                status_code=422,
            )

        shell_indicators = ("captcha", "verify", "unusual traffic")
        if any(ind in html.lower() for ind in shell_indicators) and "__UNIVERSAL_DATA_FOR_REHYDRATION__" not in html:
            raise AppError(
                "platform_blocked",
                "TikTok is presenting a bot check to this server. Try again later.",
                status_code=502,
            )

        return _parse_direct_page(html, url)


async def _resolve_tikwm(
    url: str,
    settings: Settings,
    connect_timeout: float = 5.0,
    read_timeout: float = 15.0,
    transport: httpx.AsyncBaseTransport | None = None,
) -> TikTokMedia:
    """Resolve TikTok media via the tikwm public API."""
    api_base = (settings.tikwm_api_base_url or "").rstrip("/")
    if not api_base:
        raise AppError(
            "extraction_failed",
            "TikTok resolution is not configured on this server.",
            status_code=502,
        )

    encoded_url = quote(url, safe="")
    request_url = f"{api_base}?url={encoded_url}"

    headers = {
        "User-Agent": _CHROME_UA,
        "Accept": "application/json",
    }

    async with httpx.AsyncClient(
        headers=headers,
        timeout=httpx.Timeout(
            connect=connect_timeout,
            read=read_timeout,
            write=read_timeout,
            pool=read_timeout,
        ),
        transport=transport,
    ) as client:
        try:
            response = await client.get(request_url)
        except httpx.TimeoutException as exc:
            raise AppError(
                "extract_timeout",
                "TikTok took too long to respond. Try again in a moment.",
                status_code=504,
            ) from exc
        except httpx.HTTPError as exc:
            raise AppError(
                "extraction_failed",
                "TikTok did not return video data for this link. Try again in a moment.",
                status_code=502,
            ) from exc

        if response.status_code != 200:
            if response.status_code in (403, 429):
                raise AppError(
                    "platform_blocked",
                    "TikTok is blocking requests from this server. Try again later.",
                    status_code=502,
                )
            raise AppError(
                "extraction_failed",
                "TikTok did not return video data for this link. Try again in a moment.",
                status_code=502,
            )

        try:
            payload = response.json()
        except (ValueError, json.JSONDecodeError) as exc:
            raise AppError(
                "extraction_failed",
                "TikTok returned an unreadable response. Try again in a moment.",
                status_code=502,
            ) from exc

        if not isinstance(payload, dict):
            raise AppError(
                "extraction_failed",
                "TikTok did not return video data for this link. Try again in a moment.",
                status_code=502,
            )

        code = payload.get("code")
        if code != 0 and code != "0":
            msg = payload.get("msg") or payload.get("message") or "unknown error"
            if "private" in str(msg).lower() or "deleted" in str(msg).lower():
                raise AppError(
                    "private_media",
                    "That TikTok video is private or deleted.",
                    status_code=422,
                )
            raise AppError(
                "unavailable",
                "That TikTok video is unavailable.",
                status_code=422,
            )

        data = payload.get("data") or {}
        if not isinstance(data, dict):
            raise AppError(
                "extraction_failed",
                "TikTok did not return video data for this link. Try again in a moment.",
                status_code=502,
            )

        # tikwm reports photos via data.images with no play/wmplay URLs.
        images = data.get("images")
        play_url = data.get("play")
        wm_url = data.get("wmplay")
        if images and not play_url and not wm_url:
            author = data.get("author")
            if isinstance(author, dict):
                author_unique_id = author.get("unique_id")
            elif isinstance(author, str):
                author_unique_id = author
            else:
                author_unique_id = None
            return TikTokMedia(
                video_id=data.get("video_id") or _video_id_from_url(url),
                title=_clean_text(data.get("title") or data.get("content_desc")),
                author_unique_id=_clean_text(author_unique_id) if author_unique_id else None,
                duration_seconds=_as_int(data.get("duration")),
                cover_url=_validate_cdn_url(
                    data.get("cover")
                    or data.get("ai_dynamic_cover")
                    or data.get("origin_cover")
                ),
                play_url=None,
                wmplay_url=None,
                music_url=_validate_cdn_url(
                    (data.get("music") or {}).get("play_url")
                    if isinstance(data.get("music"), dict)
                    else None
                ),
                play_size=_as_int(data.get("size")),
                wm_size=_as_int(data.get("wm_size")),
                height=None,
                is_photo=True,
            )

        music = data.get("music") or {}
        author = data.get("author")
        if isinstance(author, dict):
            author_unique_id = author.get("unique_id")
        elif isinstance(author, str):
            author_unique_id = author
        else:
            author_unique_id = None

        return TikTokMedia(
            video_id=data.get("video_id") or _video_id_from_url(url),
            title=_clean_text(data.get("title") or data.get("content_desc")),
            author_unique_id=_clean_text(author_unique_id) if author_unique_id else None,
            duration_seconds=_as_int(data.get("duration")),
            cover_url=_validate_cdn_url(
                data.get("cover")
                or data.get("ai_dynamic_cover")
                or data.get("origin_cover")
            ),
            play_url=_validate_cdn_url(play_url),
            wmplay_url=_validate_cdn_url(wm_url),
            music_url=_validate_cdn_url(
                music.get("play_url") if isinstance(music, dict) else None
            ),
            play_size=_as_int(data.get("size")),
            wm_size=_as_int(data.get("wm_size")),
            height=None,
            is_photo=False,
        )


async def resolve_tiktok(url: str, settings: Settings) -> TikTokMedia:
    """Resolve a TikTok URL using the configured provider strategy.

    Modes:
      - "race": direct + tikwm race, first success wins, cancel the loser.
      - "fallback": direct first, tikwm on failure.
      - "direct": only direct page scrape.
      - "tikwm": only tikwm API.
    """
    mode = (settings.tiktok_provider or "race").lower()
    timeout = settings.extract_timeout_seconds

    async def _direct() -> TikTokMedia:
        return await _resolve_direct(
            url,
            connect_timeout=settings.tiktok_direct_connect_timeout_seconds,
            read_timeout=settings.tiktok_direct_read_timeout_seconds,
        )

    async def _tikwm() -> TikTokMedia:
        return await _resolve_tikwm(
            url,
            settings,
            connect_timeout=settings.tiktok_direct_connect_timeout_seconds,
            read_timeout=settings.tikwm_timeout_seconds,
        )

    providers: dict[str, Any] = {
        "direct": _direct,
        "tikwm": _tikwm,
    }

    if mode == "direct":
        return await asyncio.wait_for(_direct(), timeout=timeout)
    if mode == "tikwm":
        return await asyncio.wait_for(_tikwm(), timeout=timeout)

    if mode == "fallback":
        try:
            return await asyncio.wait_for(_direct(), timeout=timeout)
        except AppError:
            return await asyncio.wait_for(_tikwm(), timeout=timeout)

    # mode == "race" (default): first success wins.
    direct_task = asyncio.create_task(_direct())
    tikwm_task = asyncio.create_task(_tikwm())
    tasks = [direct_task, tikwm_task]
    errors: list[AppError] = []
    try:
        done, pending = await asyncio.wait(
            tasks, return_when=asyncio.FIRST_COMPLETED, timeout=timeout
        )
        for task in done:
            try:
                return task.result()
            except AppError as exc:
                errors.append(exc)
        # If one succeeded we would have returned. If both failed with
        # AppError, surface the first one. Otherwise timeout.
        if errors:
            raise errors[0]
        for task in tasks:
            if not task.done():
                task.cancel()
        await asyncio.gather(*tasks, return_exceptions=True)
        raise AppError(
            "extract_timeout",
            "TikTok took too long to respond. Try again in a moment.",
            status_code=504,
        )
    except asyncio.TimeoutError:
        for task in tasks:
            if not task.done():
                task.cancel()
        await asyncio.gather(*tasks, return_exceptions=True)
        if errors:
            raise errors[0]
        raise AppError(
            "extract_timeout",
            "TikTok took too long to respond. Try again in a moment.",
            status_code=504,
        )
    finally:
        for task in tasks:
            if not task.done():
                task.cancel()
        await asyncio.gather(*tasks, return_exceptions=True)


def build_tiktok_options(media: TikTokMedia) -> list:
    """Build OptionPlan list from TikTokMedia.

    Rows:
      - play_url    -> id vnowm,  label "No watermark",  ext mp4, is_original=True
      - wmplay_url  -> id vwm,    label "With watermark", ext mp4, is_original=False
      - music_url   -> id audio-original, label "Original audio", ext mp3
    Omit rows with no URL. No invented resolutions.
    """
    from .formats import OptionPlan

    options: list = []

    if media.play_url:
        options.append(
            OptionPlan(
                id="vnowm",
                kind="video",
                label="No watermark",
                ext="mp4",
                selector="direct",
                note="TikTok video without watermark",
                filesize_bytes=media.play_size,
                height=media.height,
                is_original=True,
                direct_url=media.play_url,
            )
        )

    if media.wmplay_url and media.wmplay_url != media.play_url:
        options.append(
            OptionPlan(
                id="vwm",
                kind="video",
                label="With watermark",
                ext="mp4",
                selector="direct",
                note="TikTok video with watermark",
                filesize_bytes=media.wm_size,
                height=media.height,
                is_original=False,
                direct_url=media.wmplay_url,
            )
        )

    if media.music_url:
        options.append(
            OptionPlan(
                id="audio-original",
                kind="audio",
                label="Original audio",
                ext="mp3",
                selector="direct",
                note="Original TikTok audio",
                filesize_bytes=None,
                direct_url=media.music_url,
            )
        )

    return options
