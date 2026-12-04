from __future__ import annotations

import asyncio
import logging
import secrets
import shutil
import time
from dataclasses import dataclass, field
from datetime import datetime, timezone
from pathlib import Path

from .config import Settings
from .errors import AppError
from .extractor import YtDlpService
from .media_store import MediaRecord
from .models import TranscriptionOut, TranscriptionStatus, TranscriptSegmentOut
from .url_policy import Platform
from .transcriber import (
    TranscriptSegment,
    WhisperTranscriber,
    segments_to_srt,
    segments_to_text,
    segments_to_vtt,
)

logger = logging.getLogger("clipwell.transcriptions")

_ACTIVE_STATUSES: frozenset[TranscriptionStatus] = frozenset(
    {"queued", "downloading", "transcribing"}
)


@dataclass(slots=True)
class Transcription:
    id: str
    media_id: str
    source_url: str
    platform: Platform
    language: str | None
    status: TranscriptionStatus = "queued"
    progress: int = 0
    stage: str = "Waiting for a transcription slot"
    message: str | None = None
    error: str | None = None
    eta_seconds: int | None = None
    model: str | None = None
    detected_language: str | None = None
    language_probability: float | None = None
    duration_seconds: float | None = None
    segments: list[TranscriptSegment] = field(default_factory=list)
    text: str = ""
    srt: str = ""
    vtt: str = ""
    created_at: float = field(default_factory=time.monotonic)
    expires_at: float | None = None
    expires_wall: float | None = None
    task: asyncio.Task[None] | None = None

    @property
    def active(self) -> bool:
        return self.status in _ACTIVE_STATUSES

    def to_out(self) -> TranscriptionOut:
        expires = (
            datetime.fromtimestamp(self.expires_wall, tz=timezone.utc)
            if self.expires_wall
            else None
        )
        return TranscriptionOut(
            transcription_id=self.id,
            status=self.status,
            progress=max(0, min(100, self.progress)),
            stage=self.stage,
            message=self.message,
            error=self.error,
            eta_seconds=self.eta_seconds,
            model=self.model,
            language=self.detected_language or self.language,
            language_probability=self.language_probability,
            duration_seconds=self.duration_seconds,
            segments=[
                TranscriptSegmentOut(
                    start_seconds=segment.start,
                    end_seconds=segment.end,
                    text=segment.text,
                )
                for segment in self.segments
            ],
            text=self.text,
            srt=self.srt,
            vtt=self.vtt,
            expires_at=expires,
        )


class TranscriptionManager:
    """Owns local Whisper transcription jobs.

    Like downloads, state is intentionally in-process. Run one API worker.
    """

    def __init__(
        self,
        settings: Settings,
        service: YtDlpService,
        transcriber: WhisperTranscriber,
    ) -> None:
        self.settings = settings
        self.service = service
        self.transcriber = transcriber
        self._jobs: dict[str, Transcription] = {}
        self._semaphore = asyncio.Semaphore(max(1, settings.max_concurrent_transcriptions))
        self._tasks: set[asyncio.Task[None]] = set()
        self._shutting_down = False

    @property
    def jobs_dir(self) -> Path:
        return self.settings.temp_path / "transcriptions"

    def create(self, media: MediaRecord, language: str | None = None) -> Transcription:
        if not self.transcriber.available:
            raise AppError(
                "transcription_unavailable",
                "AI transcription is not available on this server right now.",
                status_code=503,
            )
        duration = media.duration_seconds or 0
        if duration > self.settings.transcribe_max_duration_seconds:
            limit = self.settings.transcribe_max_duration_seconds // 60
            raise AppError(
                "transcription_too_long",
                f"Transcription is limited to videos up to {limit} minutes.",
                status_code=422,
            )

        active = sum(1 for job in self._jobs.values() if job.active)
        if active >= self.settings.max_pending_transcriptions:
            raise AppError(
                "transcription_queue_full",
                "The transcription queue is full. Wait a minute and try again.",
                status_code=429,
                retry_after=20,
            )

        job = Transcription(
            id=secrets.token_urlsafe(18),
            media_id=media.id,
            source_url=media.source_url,
            platform=media.platform,
            language=language,
        )
        self._jobs[job.id] = job
        task = asyncio.create_task(self._run(job), name=f"clipwell-transcription-{job.id}")
        job.task = task
        self._tasks.add(task)
        task.add_done_callback(self._tasks.discard)
        return job

    async def _run(self, job: Transcription) -> None:
        workdir = self.jobs_dir / job.id
        try:
            async with self._semaphore:
                if self._shutting_down:
                    raise AppError(
                        "server_restarting",
                        "The server is restarting. Try again.",
                        status_code=503,
                    )

                job.status = "downloading"
                job.progress = 2
                job.stage = "Preparing the audio track"
                job.message = "Downloading only the audio needed for transcription."

                def download_progress(percent: int, eta: int | None = None) -> None:
                    job.progress = max(job.progress, min(18, 2 + round(percent * 0.16)))
                    job.eta_seconds = eta

                audio_path = await self.service.download_audio(
                    job.source_url,
                    job.platform,
                    workdir,
                    download_progress,
                    timeout=self.settings.transcribe_timeout_seconds,
                )

                job.status = "transcribing"
                job.progress = max(job.progress, 20)
                job.stage = "Transcribing audio"
                job.message = "Whisper is listening for speech and building timestamps."
                job.eta_seconds = None

                def transcribe_progress(percent: int) -> None:
                    job.progress = max(job.progress, min(95, 20 + round(percent * 0.75)))

                result = await self.transcriber.transcribe(
                    audio_path,
                    job.language,
                    transcribe_progress,
                )

                job.segments = list(result.segments)
                job.text = segments_to_text(result.segments)
                job.srt = segments_to_srt(result.segments)
                job.vtt = segments_to_vtt(result.segments)
                job.model = result.model
                job.detected_language = result.language
                job.language_probability = result.language_probability
                job.duration_seconds = result.duration_seconds
                job.progress = 100
                job.status = "ready"
                job.eta_seconds = None
                if job.segments:
                    job.stage = "Transcript ready"
                    job.message = "Timestamps are segment-level and were produced locally."
                else:
                    job.stage = "No speech detected"
                    job.message = "The audio contained no recognisable speech."
                job.expires_at = time.monotonic() + self.settings.transcribe_ttl_seconds
                job.expires_wall = time.time() + self.settings.transcribe_ttl_seconds

        except asyncio.CancelledError:
            job.status = "error"
            job.stage = "Transcription stopped"
            job.error = "The server stopped the transcription. Try again."
            job.expires_at = time.monotonic() + self.settings.transcribe_ttl_seconds
            job.expires_wall = time.time() + self.settings.transcribe_ttl_seconds
            raise
        except AppError as exc:
            job.status = "error"
            job.stage = "Transcription could not be completed"
            job.error = exc.message
            job.progress = max(0, min(job.progress, 99))
            job.eta_seconds = None
            job.expires_at = time.monotonic() + self.settings.transcribe_ttl_seconds
            job.expires_wall = time.time() + self.settings.transcribe_ttl_seconds
        except Exception:
            logger.exception("Unexpected transcription failure for job %s", job.id)
            job.status = "error"
            job.stage = "Transcription could not be completed"
            job.error = "An unexpected server error stopped the transcription. Try again."
            job.eta_seconds = None
            job.expires_at = time.monotonic() + self.settings.transcribe_ttl_seconds
            job.expires_wall = time.time() + self.settings.transcribe_ttl_seconds
        finally:
            shutil.rmtree(workdir, ignore_errors=True)

    def _refresh(self, job: Transcription) -> None:
        if (
            job.status == "ready"
            and job.expires_at is not None
            and time.monotonic() >= job.expires_at
        ):
            job.status = "expired"
            job.stage = "This transcript has expired"
            job.error = "This transcript is no longer stored. Generate it again."
            job.segments = []
            job.text = ""
            job.srt = ""
            job.vtt = ""
            job.expires_at = None
            job.expires_wall = None

    def get(self, transcription_id: str) -> Transcription:
        job = self._jobs.get(transcription_id)
        if job is None:
            raise AppError(
                "transcription_not_found",
                "That transcript could not be found. Generate it again.",
                status_code=404,
            )
        self._refresh(job)
        return job

    def purge_expired(self) -> int:
        now = time.monotonic()
        removed = 0
        for job_id, job in list(self._jobs.items()):
            if job.active:
                continue
            self._refresh(job)
            if now - job.created_at > self.settings.transcribe_ttl_seconds + 600:
                del self._jobs[job_id]
                removed += 1
        return removed

    def cleanup_orphans(self) -> None:
        if not self.jobs_dir.exists():
            return
        for directory in self.jobs_dir.iterdir():
            if directory.is_dir():
                shutil.rmtree(directory, ignore_errors=True)

    async def shutdown(self) -> None:
        self._shutting_down = True
        for job in self._jobs.values():
            if job.task and not job.task.done():
                job.task.cancel()
        if self._tasks:
            await asyncio.gather(*self._tasks, return_exceptions=True)
        self.cleanup_orphans()
