from __future__ import annotations

import time

from fastapi.testclient import TestClient

from app.main import create_app

YOUTUBE_URL = "https://www.youtube.com/watch?v=dQw4w9WgXcQ"


def test_site_origin_survives_a_wrong_cors_configuration(base_settings) -> None:
    """The live site must work even when ALLOWED_ORIGINS is empty or stale.

    A dashboard value overrides the default in config.py, so a deploy that
    carries an old origin list would otherwise break every download on
    clipwell.net. Only the configured extra origins should ever widen.
    """
    settings = base_settings.model_copy(
        update={"allowed_origins": "", "site_origins": "https://clipwell.net"}
    )
    with TestClient(create_app(settings)) as client:
        allowed = client.options(
            "/api/extract",
            headers={
                "Origin": "https://clipwell.net",
                "Access-Control-Request-Method": "POST",
                "Access-Control-Request-Headers": "content-type",
            },
        )
        assert allowed.status_code == 200
        assert allowed.headers["access-control-allow-origin"] == "https://clipwell.net"

        denied = client.options(
            "/api/extract",
            headers={
                "Origin": "https://evil.example",
                "Access-Control-Request-Method": "POST",
            },
        )
        assert denied.status_code == 400
        assert "access-control-allow-origin" not in denied.headers


def wait_for_job(client: TestClient, job_id: str, timeout: float = 15.0) -> dict:
    deadline = time.time() + timeout
    last: dict = {}
    while time.time() < deadline:
        response = client.get(f"/api/jobs/{job_id}")
        assert response.status_code == 200, response.text
        last = response.json()
        if last["status"] in {"ready", "error", "expired"}:
            return last
        time.sleep(0.05)
    raise AssertionError(f"Job did not finish in time: {last}")


def wait_for_transcription(
    client: TestClient, transcription_id: str, timeout: float = 15.0
) -> dict:
    deadline = time.time() + timeout
    last: dict = {}
    while time.time() < deadline:
        response = client.get(f"/api/transcriptions/{transcription_id}")
        assert response.status_code == 200, response.text
        last = response.json()
        if last["status"] in {"ready", "error", "expired"}:
            return last
        time.sleep(0.05)
    raise AssertionError(f"Transcription did not finish in time: {last}")


def test_health_reports_capabilities(base_settings) -> None:
    app = create_app(base_settings)
    with TestClient(app) as client:
        response = client.get("/api/health")
        assert response.status_code == 200
        payload = response.json()
        assert payload["status"] == "ok"
        assert payload["ytdlp"] is True
        assert payload["ffmpeg"] is True


def test_pot_health_endpoint_reports_ok(base_settings, monkeypatch) -> None:
    async def fake_check(self, timeout: float = 3.0):
        return {"status": "ok", "provider": "http://pot-provider:4416", "version": "2.0.2"}

    monkeypatch.setattr(
        "app.extractor.YtDlpService.check_pot_provider",
        fake_check,
    )

    app = create_app(base_settings)
    with TestClient(app) as client:
        for path in ("/api/health/pot", "/health/pot"):
            response = client.get(path)
            assert response.status_code == 200, response.text
            assert response.json()["status"] == "ok"


def test_pot_health_endpoint_reports_failure(base_settings, monkeypatch) -> None:
    async def fake_check(self, timeout: float = 3.0):
        return {"status": "fail", "reason": "URLError", "provider": "http://pot-provider:4416"}

    monkeypatch.setattr(
        "app.extractor.YtDlpService.check_pot_provider",
        fake_check,
    )

    app = create_app(base_settings)
    with TestClient(app) as client:
        response = client.get("/api/health/pot")
        assert response.status_code == 503
        assert response.json()["status"] == "fail"
        assert response.json()["provider"] == "http://pot-provider:4416"


def test_extract_reports_only_reported_formats(base_settings) -> None:
    app = create_app(base_settings)
    with TestClient(app) as client:
        response = client.post("/api/extract", json={"url": YOUTUBE_URL})
        assert response.status_code == 200, response.text
        data = response.json()

        assert data["platform"] == "youtube"
        assert data["title"] == "Test public video"
        assert data["uploader"] == "Clipwell Test Channel"
        assert data["durationSeconds"] == 125
        assert data["sourceUrl"] == YOUTUBE_URL
        assert data["expiresInSeconds"] > 0
        assert data["isLive"] is False

        assert [option["id"] for option in data["videoOptions"]] == ["v1080", "v720", "v360"]
        assert data["videoOptions"][0]["isOriginal"] is True
        assert data["videoOptions"][0]["height"] == 1080
        assert [option["id"] for option in data["audioOptions"]] == [
            "audio-original",
            "audio-mp3",
        ]
        assert [track["lang"] for track in data["captions"]] == ["en", "es"]
        assert data["captions"][0]["auto"] is False
        assert data["captions"][1]["auto"] is True


def test_progressive_download_works_without_ffmpeg(base_settings) -> None:
    settings = base_settings.model_copy(update={"ffmpeg_location": "missing-ffmpeg"})
    app = create_app(settings)
    with TestClient(app) as client:
        extracted = client.post("/api/extract", json={"url": YOUTUBE_URL}).json()
        created = client.post(
            "/api/download",
            json={"mediaId": extracted["mediaId"], "optionId": "v720"},
        )
        assert created.status_code == 200, created.text
        finished = wait_for_job(client, created.json()["jobId"])
        assert finished["status"] == "ready", finished


def test_full_download_and_caption_workflow(base_settings) -> None:
    app = create_app(base_settings)
    with TestClient(app) as client:
        extracted = client.post("/api/extract", json={"url": YOUTUBE_URL}).json()
        media_id = extracted["mediaId"]

        created = client.post(
            "/api/download",
            json={"mediaId": media_id, "optionId": "v1080"},
        )
        assert created.status_code == 200, created.text
        job = created.json()
        assert job["status"] in {"queued", "downloading", "processing"}
        assert job["downloadUrl"] is None

        finished = wait_for_job(client, job["jobId"])
        assert finished["status"] == "ready", finished
        assert finished["progress"] == 100
        assert finished["filename"] == "test-public-video.mp4"
        assert finished["sizeBytes"] == len(b"fake-media-bytes" * 2048)
        assert finished["downloadUrl"] == f"/api/jobs/{job['jobId']}/file"

        file_response = client.get(finished["downloadUrl"])
        assert file_response.status_code == 200
        assert file_response.content == b"fake-media-bytes" * 2048
        assert "attachment" in file_response.headers["content-disposition"]
        assert "test-public-video.mp4" in file_response.headers["content-disposition"]
        assert file_response.headers["content-type"] == "video/mp4"
        assert file_response.headers["cache-control"] == "private, no-store"

        captions = client.post(
            f"/api/media/{media_id}/captions",
            json={"lang": "en", "auto": False},
        )
        assert captions.status_code == 200, captions.text
        payload = captions.json()
        assert payload["lang"] == "en"
        assert payload["label"] == "English"
        assert payload["auto"] is False
        assert "Hello from the test." in payload["text"]
        assert payload["text"].count("Hello from the test.") == 1
        assert "00:00:00,000 --> 00:00:04,000" in payload["srt"]
        assert "Second caption line." in payload["srt"]

def test_mp3_download_returns_audio_file(base_settings) -> None:
    app = create_app(base_settings)
    with TestClient(app) as client:
        extracted = client.post("/api/extract", json={"url": YOUTUBE_URL}).json()
        created = client.post(
            "/api/download",
            json={"mediaId": extracted["mediaId"], "optionId": "audio-mp3"},
        )
        assert created.status_code == 200, created.text
        finished = wait_for_job(client, created.json()["jobId"])
        assert finished["status"] == "ready", finished
        assert finished["filename"].endswith(".mp3")
        file_response = client.get(finished["downloadUrl"])
        assert file_response.status_code == 200
        assert file_response.headers["content-type"] == "audio/mpeg"


def test_trim_is_limited_to_supported_platforms(base_settings) -> None:
    app = create_app(base_settings)
    with TestClient(app) as client:
        extracted = client.post(
            "/api/extract",
            json={"url": "https://www.instagram.com/reel/ABC123/"},
        ).json()
        assert extracted["platform"] == "instagram"

        response = client.post(
            "/api/download",
            json={
                "mediaId": extracted["mediaId"],
                "optionId": "v720",
                "startTime": 1,
                "endTime": 5,
            },
        )
        assert response.status_code == 422
        assert response.json()["error"]["code"] == "trim_unsupported"


def test_extract_rejects_unsupported_and_dangerous_urls(base_settings) -> None:
    app = create_app(base_settings)
    with TestClient(app) as client:
        unsupported = client.post("/api/extract", json={"url": "https://example.com/video"})
        assert unsupported.status_code == 422
        assert unsupported.json()["error"]["code"] == "unsupported_platform"

        ssrf = client.post("/api/extract", json={"url": "http://127.0.0.1/watch?v=abc"})
        assert ssrf.status_code == 422
        assert ssrf.json()["error"]["code"] == "unsupported_platform"

        photo = client.post(
            "/api/extract",
            json={"url": "https://www.tiktok.com/@creator/photo/1234567890"},
        )
        assert photo.status_code == 422
        assert photo.json()["error"]["code"] == "not_media"


def test_platform_block_is_reported_without_leaking_output(base_settings) -> None:
    app = create_app(base_settings)
    with TestClient(app) as client:
        response = client.post(
            "/api/extract",
            json={"url": "https://www.youtube.com/watch?v=blocked"},
        )
        assert response.status_code == 502
        error = response.json()["error"]
        assert error["code"] == "platform_blocked"
        assert "yt-dlp" not in error["message"]
        assert "Traceback" not in error["message"]


def test_unknown_format_and_job_are_rejected(base_settings) -> None:
    app = create_app(base_settings)
    with TestClient(app) as client:
        extracted = client.post("/api/extract", json={"url": YOUTUBE_URL}).json()

        bad_format = client.post(
            "/api/download",
            json={"mediaId": extracted["mediaId"], "optionId": "v9999"},
        )
        assert bad_format.status_code == 422
        assert bad_format.json()["error"]["code"] == "format_not_found"

        missing_job = client.get("/api/jobs/abcdefghij")
        assert missing_job.status_code == 404
        assert missing_job.json()["error"]["code"] == "job_not_found"

        bad_caption = client.post(
            f"/api/media/{extracted['mediaId']}/captions",
            json={"lang": "fr", "auto": False},
        )
        assert bad_caption.status_code == 404
        assert bad_caption.json()["error"]["code"] == "captions_unavailable"


def test_rate_limit_returns_retry_after(base_settings) -> None:
    limited = base_settings.model_copy(
        update={"rate_extract_per_minute": 1, "temp_dir": base_settings.temp_dir + "-limited"}
    )
    app = create_app(limited)
    with TestClient(app) as client:
        first = client.post("/api/extract", json={"url": YOUTUBE_URL})
        assert first.status_code == 200
        second = client.post("/api/extract", json={"url": YOUTUBE_URL})
        assert second.status_code == 429
        payload = second.json()["error"]
        assert payload["code"] == "rate_limited"
        assert payload["retryAfterSeconds"] >= 1
        assert int(second.headers["retry-after"]) >= 1


def test_request_body_limit(base_settings) -> None:
    limited = base_settings.model_copy(
        update={"max_request_body_bytes": 1024, "temp_dir": base_settings.temp_dir + "-body"}
    )
    app = create_app(limited)
    with TestClient(app) as client:
        response = client.post("/api/extract", json={"url": "https://youtube.com/" + "a" * 3000})
        assert response.status_code == 413
        assert response.json()["error"]["code"] == "payload_too_large"


def test_expired_download_cannot_be_fetched(base_settings) -> None:
    expired = base_settings.model_copy(
        update={"download_ttl_seconds": 1, "temp_dir": base_settings.temp_dir + "-expired"}
    )
    app = create_app(expired)
    with TestClient(app) as client:
        extracted = client.post("/api/extract", json={"url": YOUTUBE_URL}).json()
        created = client.post(
            "/api/download",
            json={"mediaId": extracted["mediaId"], "optionId": "v720"},
        )
        assert created.status_code == 200
        finished = wait_for_job(client, created.json()["jobId"])
        assert finished["status"] == "ready"

        time.sleep(1.2)

        status = client.get(f"/api/jobs/{created.json()['jobId']}")
        assert status.status_code == 200
        assert status.json()["status"] == "expired"

        file_response = client.get(f"/api/jobs/{created.json()['jobId']}/file")
        assert file_response.status_code == 410
        assert file_response.json()["error"]["code"] == "download_not_ready"


def test_security_headers_and_validation_envelope(base_settings) -> None:
    app = create_app(base_settings)
    with TestClient(app) as client:
        response = client.get("/api/health")
        assert response.headers["x-content-type-options"] == "nosniff"
        assert response.headers["x-frame-options"] == "DENY"
        assert response.headers["referrer-policy"] == "no-referrer"
        assert response.headers["cache-control"] == "no-store"

        invalid = client.post("/api/extract", json={"url": "not a url"})
        assert invalid.status_code == 422
        assert invalid.json()["error"]["code"] in {"invalid_url", "invalid_request"}


def test_transcription_workflow(base_settings, monkeypatch) -> None:
    from app.transcriber import TranscriptionResult, TranscriptSegment

    monkeypatch.setattr(
        "app.transcriber.WhisperTranscriber.available",
        property(lambda self: True),
    )

    async def fake_transcribe(self, audio_path, language=None, on_progress=None):
        if on_progress is not None:
            on_progress(60)
        return TranscriptionResult(
            segments=(
                TranscriptSegment(start=0.0, end=2.0, text="Hello from the test."),
                TranscriptSegment(start=4.0, end=6.0, text="Second caption line."),
            ),
            language="en",
            language_probability=0.98,
            duration_seconds=6.0,
            model="base",
        )

    monkeypatch.setattr(
        "app.transcriber.WhisperTranscriber.transcribe",
        fake_transcribe,
    )

    app = create_app(base_settings)
    with TestClient(app) as client:
        extracted = client.post("/api/extract", json={"url": YOUTUBE_URL}).json()
        created = client.post(
            f"/api/media/{extracted['mediaId']}/transcribe",
            json={},
        )
        assert created.status_code == 200, created.text
        payload = created.json()
        assert payload["status"] in {"queued", "downloading", "transcribing"}

        finished = wait_for_transcription(client, payload["transcriptionId"])
        assert finished["status"] == "ready", finished
        assert finished["progress"] == 100
        assert [segment["text"] for segment in finished["segments"]] == [
            "Hello from the test.",
            "Second caption line.",
        ]
        assert finished["segments"][0]["startSeconds"] == 0.0
        assert "00:00:04,000 --> 00:00:06,000" in finished["srt"]
        assert "WEBVTT" in finished["vtt"]
        assert "Hello from the test." in finished["text"]


def test_feedback_accepts_optional_email(base_settings) -> None:
    app = create_app(base_settings)
    with TestClient(app) as client:
        response = client.post(
            "/api/feedback",
            json={"category": "General Experience", "message": "Optional email check.", "email": None},
        )
        assert response.status_code == 200, response.text
        assert response.json() == {"status": "ok"}

        without_email = client.post(
            "/api/feedback",
            json={"category": "General Experience", "message": "No email supplied."},
        )
        assert without_email.status_code == 200, without_email.text

        log = base_settings.temp_path / "feedback.jsonl"
        contents = log.read_text(encoding="utf-8")
        assert "Optional email check." in contents
        assert "No email supplied." in contents


def test_feedback_rejects_empty_message(base_settings) -> None:
    app = create_app(base_settings)
    with TestClient(app) as client:
        response = client.post(
            "/api/feedback",
            json={"category": "General Experience", "message": ""},
        )
        assert response.status_code == 422
