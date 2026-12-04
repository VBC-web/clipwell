from __future__ import annotations

import asyncio
import importlib.util
import logging
import threading
from dataclasses import dataclass
from pathlib import Path
from typing import Callable

from .config import Settings
from .errors import AppError

logger = logging.getLogger("clipwell.transcriber")


@dataclass(frozen=True, slots=True)
class TranscriptSegment:
    start: float
    end: float
    text: str


@dataclass(frozen=True, slots=True)
class TranscriptionResult:
    segments: tuple[TranscriptSegment, ...]
    language: str | None
    language_probability: float | None
    duration_seconds: float | None
    model: str


def _format_timestamp(seconds: float, separator: str) -> str:
    milliseconds = max(0, round(seconds * 1000))
    hours, remainder = divmod(milliseconds, 3_600_000)
    minutes, remainder = divmod(remainder, 60_000)
    secs, millis = divmod(remainder, 1000)
    return f"{hours:02d}:{minutes:02d}:{secs:02d}{separator}{millis:03d}"


def segments_to_srt(segments: tuple[TranscriptSegment, ...]) -> str:
    blocks = []
    for index, segment in enumerate(segments, start=1):
        text = segment.text.strip()
        if not text:
            continue
        blocks.append(
            f"{index}\n"
            f"{_format_timestamp(segment.start, ',')} --> {_format_timestamp(segment.end, ',')}\n"
            f"{text}"
        )
    return "\n\n".join(blocks) + ("\n" if blocks else "")


def segments_to_vtt(segments: tuple[TranscriptSegment, ...]) -> str:
    blocks = ["WEBVTT"]
    for segment in segments:
        text = segment.text.strip()
        if not text:
            continue
        blocks.append(
            f"{_format_timestamp(segment.start, '.')} --> {_format_timestamp(segment.end, '.')}\n{text}"
        )
    return "\n\n".join(blocks) + "\n"


def segments_to_text(segments: tuple[TranscriptSegment, ...]) -> str:
    return "\n".join(segment.text.strip() for segment in segments if segment.text.strip())


class WhisperTranscriber:
    """Local faster-whisper wrapper.

    The model is loaded lazily on the first request and reused afterwards. All
    inference runs in a worker thread so the API event loop stays responsive.
    """

    def __init__(self, settings: Settings) -> None:
        self.settings = settings
        self._model = None
        self._model_lock = threading.Lock()

    @property
    def available(self) -> bool:
        if not self.settings.transcribe_enabled:
            return False
        try:
            return importlib.util.find_spec("faster_whisper") is not None
        except (ImportError, ValueError):
            return False

    @property
    def model_name(self) -> str:
        return self.settings.whisper_model

    def _load_model(self):
        if self._model is not None:
            return self._model
        with self._model_lock:
            if self._model is not None:
                return self._model
            try:
                from faster_whisper import WhisperModel
            except ImportError as exc:  # pragma: no cover - depends on deployment
                raise AppError(
                    "transcription_unavailable",
                    "AI transcription is not installed on this server.",
                    status_code=503,
                ) from exc

            model_dir = self.settings.whisper_model_dir or None
            logger.info(
                "Loading Whisper model %s (device=%s, compute=%s)",
                self.settings.whisper_model,
                self.settings.whisper_device,
                self.settings.whisper_compute_type,
            )
            try:
                self._model = WhisperModel(
                    self.settings.whisper_model,
                    device=self.settings.whisper_device,
                    compute_type=self.settings.whisper_compute_type,
                    cpu_threads=max(1, self.settings.whisper_cpu_threads),
                    download_root=model_dir,
                )
            except Exception as exc:  # model download/runtime failure
                logger.exception("Could not load the Whisper model")
                raise AppError(
                    "transcription_unavailable",
                    "The speech-to-text model could not be loaded. Try again shortly.",
                    status_code=503,
                ) from exc
            return self._model

    def _transcribe_sync(
        self,
        audio_path: Path,
        language: str | None,
        on_progress: Callable[[int], None] | None,
    ) -> TranscriptionResult:
        model = self._load_model()
        try:
            segments_iter, info = model.transcribe(
                str(audio_path),
                language=language or None,
                beam_size=5,
                best_of=5,
                vad_filter=False,
                word_timestamps=False,
                condition_on_previous_text=True,
            )
        except Exception as exc:
            logger.exception("Whisper could not read the audio")
            raise AppError(
                "transcribe_failed",
                "The audio could not be transcribed. Try another link or a shorter video.",
                status_code=502,
            ) from exc

        total = float(getattr(info, "duration", 0) or 0)
        collected: list[TranscriptSegment] = []
        try:
            for segment in segments_iter:
                text = (segment.text or "").strip()
                if not text:
                    continue
                start = max(0.0, float(segment.start))
                end = max(start, float(segment.end))
                collected.append(TranscriptSegment(start=start, end=end, text=text))
                if on_progress is not None and total > 0:
                    on_progress(max(1, min(99, round(end / total * 100))))
        except Exception as exc:
            logger.exception("Whisper failed while decoding audio")
            raise AppError(
                "transcribe_failed",
                "The audio could not be transcribed. Try another link or a shorter video.",
                status_code=502,
            ) from exc

        if on_progress is not None:
            on_progress(100)

        language_code = getattr(info, "language", None) or language
        probability = getattr(info, "language_probability", None)
        return TranscriptionResult(
            segments=tuple(collected),
            language=str(language_code) if language_code else None,
            language_probability=float(probability) if probability is not None else None,
            duration_seconds=total or None,
            model=self.settings.whisper_model,
        )

    async def transcribe(
        self,
        audio_path: Path,
        language: str | None = None,
        on_progress: Callable[[int], None] | None = None,
    ) -> TranscriptionResult:
        if not self.available:
            raise AppError(
                "transcription_unavailable",
                "AI transcription is disabled on this server.",
                status_code=503,
            )
        return await asyncio.to_thread(
            self._transcribe_sync,
            audio_path,
            language,
            on_progress,
        )
