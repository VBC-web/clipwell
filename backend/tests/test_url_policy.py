from __future__ import annotations

import asyncio
import urllib.error
from email.message import Message

import pytest

from app import url_policy
from app.errors import AppError
from app.url_policy import (
    Platform,
    detect_platform,
    is_share_link,
    resolve_share_link,
    validate_url,
)


@pytest.mark.parametrize(
    ("url", "platform"),
    [
        ("https://www.instagram.com/reel/ABC123/", Platform.INSTAGRAM),
        ("https://instagram.com/p/ABC123/", Platform.INSTAGRAM),
        ("https://www.facebook.com/watch/?v=123456", Platform.FACEBOOK),
        ("https://fb.watch/abcDEF/", Platform.FACEBOOK),
        ("https://www.youtube.com/watch?v=dQw4w9WgXcQ", Platform.YOUTUBE),
        ("https://youtu.be/dQw4w9WgXcQ", Platform.YOUTUBE),
        ("https://www.youtube.com/shorts/dQw4w9WgXcQ", Platform.YOUTUBE),
        ("https://www.tiktok.com/@creator/video/1234567890", Platform.TIKTOK),
        ("https://vm.tiktok.com/ZMabc123/", Platform.TIKTOK),
        ("https://kick.com/video/1234-5678", Platform.KICK),
        ("https://kick.com/channel?clip=clip_abc", Platform.KICK),
        ("https://www.twitch.tv/videos/123456789", Platform.TWITCH),
        ("https://clips.twitch.tv/FunnyClipSlug", Platform.TWITCH),
        ("https://x.com/creator/status/1234567890", Platform.TWITTER),
        ("https://twitter.com/creator/status/1234567890", Platform.TWITTER),
        # The Instagram app's Copy link action hands out share links; the API
        # follows their redirect to the real post before extracting.
        ("https://www.instagram.com/share/BAKKjyVovY", Platform.INSTAGRAM),
        ("https://www.instagram.com/share/reel/_69O6RoGd", Platform.INSTAGRAM),
    ],
)
def test_valid_public_media_urls(url: str, platform: Platform) -> None:
    result = validate_url(url)
    assert result.platform is platform
    assert result.url.startswith("https://")
    assert "#" not in result.url


def test_hostname_detection_is_not_substring_based() -> None:
    assert detect_platform("instagram.com") is Platform.INSTAGRAM
    assert detect_platform("cdn.instagram.com") is Platform.INSTAGRAM
    assert detect_platform("instagram.com.evil.example") is None
    assert detect_platform("evil-instagram.com") is None
    assert detect_platform("notyoutube.com") is None


@pytest.mark.parametrize(
    "url",
    [
        "http://127.0.0.1/watch?v=abc",
        "http://localhost/watch?v=abc",
        "https://instagram.com.evil.example/reel/abc",
        "https://example.com/video/abc",
        "file:///etc/passwd",
        "ftp://youtube.com/watch?v=abc",
        "https://user:pass@youtube.com/watch?v=abc",
        "https://youtube.com:8443/watch?v=abc",
        "https://www.instagram.com/creator/",
        "https://www.tiktok.com/@creator/photo/1234567890",
        "https://www.youtube.com/@channel",
        "https://www.twitch.tv/somechannel",
        "https://x.com/creator",
        # Threads video is not supported by yt-dlp, so the site does not accept it.
        "https://www.threads.com/@creator/post/ABC123",
    ],
)
def test_non_media_or_unsafe_urls_are_rejected(url: str) -> None:
    with pytest.raises(AppError) as caught:
        validate_url(url)
    assert caught.value.status_code in {422, 400}
    assert caught.value.code in {
        "invalid_url",
        "insecure_url",
        "unsupported_platform",
        "not_media",
    }


def test_instagram_share_link_is_accepted_for_resolution() -> None:
    result = validate_url("https://www.instagram.com/share/BAKKjyVovY")
    assert result.platform is Platform.INSTAGRAM
    assert is_share_link(result.url) is Platform.INSTAGRAM


def test_facebook_share_link_is_accepted_for_resolution() -> None:
    result = validate_url("https://www.facebook.com/share/r/1AbCdEfGhIjK/")
    assert result.platform is Platform.FACEBOOK
    assert is_share_link(result.url) is Platform.FACEBOOK


def test_facebook_page_video_links_are_accepted() -> None:
    """A Facebook video normally lives under its page, not at the site root."""

    for url in (
        "https://www.facebook.com/radiokicksfm/videos/3676516585958356/",
        "https://www.facebook.com/somepage/videos/1234567890/",
        "https://www.facebook.com/somepage/posts/1234567890",
        "https://www.facebook.com/somepage/reel/1234567890/",
        "https://www.facebook.com/somepage/reels/1234567890/",
        "https://www.facebook.com/somepage/clip/1234567890/",
        "https://www.facebook.com/somepage/clips/1234567890/",
        "https://www.facebook.com/permalink.php?story_fbid=1077001088599311&id=1000",
        "https://www.facebook.com/video.php?v=1234567890",
        "https://www.facebook.com/watch/live/?v=1234567890",
        "https://www.facebook.com/reel/1234567890",
        # Facebook app share links
        "https://www.facebook.com/share/r/1AbCdEfGhIjK/",
        "https://www.facebook.com/share/v/1AbCdEfGhIjK/",
        "https://www.facebook.com/share/1AbCdEfGhIjK/",
        "https://m.facebook.com/somepage/videos/1234567890/",
    ):
        assert validate_url(url).platform is Platform.FACEBOOK


def test_facebook_pages_without_a_video_id_are_still_rejected() -> None:
    for url in (
        "https://www.facebook.com/watch/",
        "https://www.facebook.com/video.php",
        "https://www.facebook.com/somepage/",
    ):
        with pytest.raises(AppError):
            validate_url(url)


def test_share_link_resolves_to_the_post_it_redirects_to(monkeypatch) -> None:
    monkeypatch.setattr(
        url_policy,
        "_follow_share_link",
        lambda url, host: "https://www.instagram.com/reel/DC6XqabNbND/?igsh=X2l5dDdsNWIx",
    )
    resolved = asyncio.run(
        resolve_share_link(validate_url("https://www.instagram.com/share/BAKKjyVovY"))
    )
    assert resolved.platform is Platform.INSTAGRAM
    assert resolved.url.startswith("https://www.instagram.com/reel/DC6XqabNbND")


def test_facebook_share_link_resolves_to_a_video(monkeypatch) -> None:
    monkeypatch.setattr(
        url_policy,
        "_follow_share_link",
        lambda url, host: "https://www.facebook.com/reel/1234567890/",
    )
    resolved = asyncio.run(
        resolve_share_link(validate_url("https://www.facebook.com/share/r/1AbCdEfGhIjK/"))
    )
    assert resolved.platform is Platform.FACEBOOK
    assert "/reel/1234567890" in resolved.url


def test_expired_share_link_is_explained(monkeypatch) -> None:
    monkeypatch.setattr(url_policy, "_follow_share_link", lambda url, host: url)
    with pytest.raises(AppError) as caught:
        asyncio.run(resolve_share_link(validate_url("https://www.instagram.com/share/FPHpjNSQR")))
    assert caught.value.code == "share_unresolved"
    assert caught.value.status_code == 422
    assert "expired" in caught.value.message.lower()


def test_share_link_that_targets_another_site_is_never_followed(monkeypatch) -> None:
    """A share redirect must not let a pasted link make the server fetch elsewhere."""

    headers = Message()
    headers["Location"] = "https://evil.example/steal"
    broken = urllib.error.HTTPError(
        "https://www.instagram.com/share/abc", 302, "Found", headers, None
    )

    class StubOpener:
        def open(self, request, timeout=None):  # noqa: ANN001 - urllib signature
            raise broken

    monkeypatch.setattr(url_policy.urllib.request, "build_opener", lambda *a: StubOpener())
    with pytest.raises(AppError) as caught:
        url_policy._follow_share_link("https://www.instagram.com/share/abc", "www.instagram.com")
    assert caught.value.code == "share_unresolved"
    assert "away from Instagram" in caught.value.message


def test_control_characters_and_backslashes_are_rejected() -> None:
    for value in ("https://youtube.com/wa\ntch?v=abc", "https://youtube.com\\@evil.com/watch?v=abc"):
        with pytest.raises(AppError):
            validate_url(value)


def test_mismatch_reports_detected_platform_and_normalized_url() -> None:
    with pytest.raises(AppError) as caught:
        validate_url("https://youtu.be/abc123", Platform.TIKTOK)

    error = caught.value
    assert error.code == "platform_mismatch"
    assert error.platform == "youtube"
    assert error.normalized_url == "https://youtu.be/abc123"


def test_url_is_normalized_to_https_and_fragment_is_removed() -> None:
    result = validate_url("http://m.youtube.com/watch?v=abc&feature=share#t=10")
    assert result.url == "https://m.youtube.com/watch?v=abc&feature=share"


def test_scheme_less_url_is_accepted() -> None:
    result = validate_url("youtube.com/watch?v=abc123")
    assert result.url == "https://youtube.com/watch?v=abc123"
    assert result.platform is Platform.YOUTUBE
