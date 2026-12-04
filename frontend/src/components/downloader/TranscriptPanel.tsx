import { useEffect, useState } from 'react';
import {
  AlertCircle,
  Captions,
  Download,
  FileText,
  LoaderCircle,
  Sparkles,
} from 'lucide-react';
import {
  createTranscription,
  fetchCaptions,
  streamTranscription,
  type CaptionContent,
  type MediaInfo,
  type TranscriptSegment,
  type TranscriptionJob,
} from '../../lib/api';
import { downloadText, safeFilename } from '../../lib/clipboard';
import { CopyButton } from './CopyButton';

interface Props {
  media: MediaInfo;
}

function preferredTrackKey(media: MediaInfo): string {
  const manual = media.captions.find((track) => !track.auto);
  const track = manual ?? media.captions[0];
  return track ? `${track.lang}:${track.auto}` : '';
}

function stamp(seconds: number): string {
  const total = Math.max(0, Math.floor(seconds));
  const hours = Math.floor(total / 3600);
  const minutes = Math.floor((total % 3600) / 60);
  const secs = total % 60;
  if (hours > 0) {
    return `${hours}:${String(minutes).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
  }
  return `${String(minutes).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

function isRunning(job: TranscriptionJob | null): boolean {
  return Boolean(
    job && ['queued', 'downloading', 'transcribing'].includes(job.status),
  );
}

function SegmentList({ segments }: { segments: TranscriptSegment[] }) {
  if (segments.length === 0) return null;
  return (
    <ol className="scrollbar-thin mt-3 max-h-80 divide-y divide-line overflow-y-auto rounded-md border border-line bg-surface">
      {segments.map((segment, index) => (
        <li key={`${segment.startSeconds}-${index}`} className="flex gap-3 px-3 py-2.5">
          <span className="w-14 flex-none pt-0.5 text-right font-mono text-[0.68rem] tabular-nums text-accent">
            {stamp(segment.startSeconds)}
          </span>
          <p className="min-w-0 flex-1 text-xs leading-relaxed text-soft">{segment.text}</p>
        </li>
      ))}
    </ol>
  );
}

export function TranscriptPanel({ media }: Props) {
  const [selectedKey, setSelectedKey] = useState(() => preferredTrackKey(media));
  const [caption, setCaption] = useState<CaptionContent | null>(null);
  const [captionLoading, setCaptionLoading] = useState(false);
  const [captionError, setCaptionError] = useState<string | null>(null);

  const [job, setJob] = useState<TranscriptionJob | null>(null);
  const [starting, setStarting] = useState(false);
  const [transcribeError, setTranscribeError] = useState<string | null>(null);

  const [source, setSource] = useState<'captions' | 'ai' | null>(null);

  useEffect(() => {
    setSelectedKey(preferredTrackKey(media));
    setCaption(null);
    setCaptionLoading(false);
    setCaptionError(null);
    setJob(null);
    setStarting(false);
    setTranscribeError(null);
    setSource(null);
  }, [media.mediaId]);

  useEffect(() => {
    if (!job?.transcriptionId || !isRunning(job)) return;
    return streamTranscription(
      job.transcriptionId,
      (next) => setJob(next),
      () => {},
      (error) => {
        setTranscribeError(
          error instanceof Error
            ? error.message
            : 'The transcription stream stopped. Try again.',
        );
      },
    );
  }, [job?.transcriptionId]);

  const selectedTrack = media.captions.find(
    (track) => `${track.lang}:${track.auto}` === selectedKey,
  );

  async function loadCaptions() {
    if (!selectedTrack || captionLoading) return;
    setCaptionLoading(true);
    setCaptionError(null);
    try {
      const result = await fetchCaptions(
        media.mediaId,
        selectedTrack.lang,
        selectedTrack.auto,
      );
      setCaption(result);
      setSource('captions');
    } catch (error) {
      setCaptionError(
        error instanceof Error
          ? error.message
          : 'That caption track could not be loaded.',
      );
    } finally {
      setCaptionLoading(false);
    }
  }

  async function startTranscription() {
    if (starting || isRunning(job)) return;
    setStarting(true);
    setTranscribeError(null);
    setJob(null);
    setSource('ai');
    try {
      const created = await createTranscription(media.mediaId);
      setJob(created);
    } catch (error) {
      setTranscribeError(
        error instanceof Error
          ? error.message
          : 'The transcription could not be started. Try again.',
      );
      setSource(null);
    } finally {
      setStarting(false);
    }
  }

  const running = isRunning(job);
  const segments = source === 'captions' ? caption?.segments ?? [] : job?.segments ?? [];
  const activeLanguage =
    source === 'captions' ? caption?.label : job?.language ?? undefined;
  const filenameBase = safeFilename(media.title, 'clipwell-transcript');
  const busy = captionLoading || starting || running;

  return (
    <section className="card mt-6 overflow-hidden animate-rise" aria-labelledby="transcript-heading">
      <div className="border-b border-line px-4 py-4 md:px-5">
        <div className="flex items-start justify-between gap-3">
          <div>
            <h2 id="transcript-heading" className="flex items-center gap-2 font-sans text-base font-[750] tracking-[-0.01em] text-ink">
              <FileText className="h-4 w-4 text-accent" aria-hidden="true" />
              Transcript with timestamps
            </h2>
            <p className="mt-1 max-w-2xl text-xs leading-relaxed text-muted">
              Load the creator&apos;s timed captions, or transcribe the audio locally with
              Whisper. Every line keeps its start and end time; nothing is sent to a paid API.
            </p>
          </div>
          {job?.model && (
            <span className="tag flex-none">Whisper {job.model}</span>
          )}
        </div>
      </div>

      <div className="px-4 py-4 md:px-5">
        {media.captions.length > 0 && (
          <div className="rounded-md border border-line bg-sunken/40 p-3">
            <p className="text-[0.72rem] font-[700] uppercase tracking-[0.08em] text-muted">
              Platform captions
            </p>
            <div className="mt-2 flex flex-col gap-2 sm:flex-row sm:items-center">
              <select
                className="text-input min-h-9 flex-1 text-xs"
                value={selectedKey}
                onChange={(event) => {
                  setSelectedKey(event.target.value);
                  setCaption(null);
                  setCaptionError(null);
                  if (source === 'captions') setSource(null);
                }}
                aria-label="Choose a caption track"
              >
                {media.captions.map((track) => (
                  <option key={`${track.lang}:${track.auto}`} value={`${track.lang}:${track.auto}`}>
                    {track.label} · {track.lang}
                    {track.auto ? ' (auto-generated)' : ' (creator provided)'}
                  </option>
                ))}
              </select>
              <button
                type="button"
                className="btn btn-secondary btn-sm shrink-0"
                onClick={loadCaptions}
                disabled={!selectedTrack || captionLoading || running}
              >
                {captionLoading ? (
                  <LoaderCircle className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
                ) : (
                  <Captions className="h-3.5 w-3.5" aria-hidden="true" />
                )}
                {captionLoading ? 'Loading…' : 'Load timed captions'}
              </button>
            </div>
          </div>
        )}

        <div className="mt-3 flex flex-wrap items-center gap-2">
          <button
            type="button"
            className="btn btn-primary btn-sm"
            onClick={startTranscription}
            disabled={busy}
          >
            {running || starting ? (
              <LoaderCircle className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
            ) : (
              <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
            )}
            {starting
              ? 'Starting…'
              : running
                ? 'Transcribing…'
                : job?.status === 'ready'
                  ? 'Transcribe again'
                  : 'Transcribe with AI'}
          </button>
          <span className="text-[0.7rem] text-muted">
            Works even when the platform provides no captions.
          </span>
        </div>

        {running && job && (
          <div className="mt-3" aria-live="polite">
            <div className="flex items-center justify-between gap-3 text-xs">
              <span className="truncate font-[650] text-ink">{job.stage}</span>
              <span className="font-[700] tabular-nums text-muted">{Math.round(job.progress)}%</span>
            </div>
            <div
              className="mt-2 h-1.5 overflow-hidden rounded-full bg-line"
              role="progressbar"
              aria-label="Transcription progress"
              aria-valuemin={0}
              aria-valuemax={100}
              aria-valuenow={Math.round(job.progress)}
            >
              <div
                className="h-full rounded-full bg-accent transition-[width] duration-500 ease-out"
                style={{ width: `${Math.max(2, job.progress)}%` }}
              />
            </div>
            <p className="mt-1.5 text-[0.68rem] text-muted">
              {job.message || 'Keep this tab open while the audio is processed.'}
              {job.etaSeconds ? ` · about ${job.etaSeconds}s left in this stage` : ''}
            </p>
          </div>
        )}

        {(captionError || transcribeError || job?.status === 'error') && (
          <div className="mt-3 flex items-start gap-2 rounded-sm bg-danger-soft p-3 text-xs leading-relaxed text-danger" role="alert">
            <AlertCircle className="mt-0.5 h-4 w-4 flex-none" aria-hidden="true" />
            <span>
              {transcribeError ||
                captionError ||
                job?.error ||
                'The transcript could not be generated. Try again.'}
            </span>
          </div>
        )}

        {source === 'captions' && caption && (
          <div className="mt-4 animate-fade">
            <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-wrap items-center gap-2 text-[0.72rem] font-[700] uppercase tracking-[0.08em] text-muted">
                <span>{caption.label}</span>
                {caption.auto && <span className="tag">Auto-generated</span>}
                <span className="tag">{caption.segments.length} cues</span>
              </div>
              <div className="flex flex-wrap items-center gap-1">
                <CopyButton
                  text={caption.text}
                  label="Copy text"
                  copiedLabel="Transcript copied"
                  compact
                />
                <button
                  type="button"
                  className="btn btn-ghost btn-sm !min-h-8 !gap-1.5 !px-2 !py-1 text-[0.72rem]"
                  onClick={() =>
                    downloadText(
                      `${filenameBase}.${caption.lang}.srt`,
                      caption.srt,
                      'application/x-subrip',
                    )
                  }
                >
                  <Download className="h-3.5 w-3.5" aria-hidden="true" />
                  SRT
                </button>
                <button
                  type="button"
                  className="btn btn-ghost btn-sm !min-h-8 !gap-1.5 !px-2 !py-1 text-[0.72rem]"
                  onClick={() =>
                    downloadText(
                      `${filenameBase}.${caption.lang}.txt`,
                      caption.text,
                      'text/plain',
                    )
                  }
                >
                  <Download className="h-3.5 w-3.5" aria-hidden="true" />
                  TXT
                </button>
              </div>
            </div>
            <SegmentList segments={caption.segments} />
            <p className="mt-2 text-[0.68rem] text-muted">
              Timings are exactly as the platform published them.
            </p>
          </div>
        )}

        {job?.status === 'ready' && (
          <div className="mt-4 animate-fade">
            <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-wrap items-center gap-2 text-[0.72rem] font-[700] uppercase tracking-[0.08em] text-muted">
                <span>AI transcript</span>
                {job.language && (
                  <span className="tag">
                    {job.language.toUpperCase()}
                    {job.languageProbability
                      ? ` · ${Math.round(job.languageProbability * 100)}%`
                      : ''}
                  </span>
                )}
                <span className="tag">{job.segments.length} segments</span>
              </div>
              <div className="flex flex-wrap items-center gap-1">
                <CopyButton
                  text={job.text}
                  label="Copy text"
                  copiedLabel="Transcript copied"
                  compact
                />
                <button
                  type="button"
                  className="btn btn-ghost btn-sm !min-h-8 !gap-1.5 !px-2 !py-1 text-[0.72rem]"
                  onClick={() =>
                    downloadText(`${filenameBase}.transcript.srt`, job.srt, 'application/x-subrip')
                  }
                >
                  <Download className="h-3.5 w-3.5" aria-hidden="true" />
                  SRT
                </button>
                <button
                  type="button"
                  className="btn btn-ghost btn-sm !min-h-8 !gap-1.5 !px-2 !py-1 text-[0.72rem]"
                  onClick={() =>
                    downloadText(`${filenameBase}.transcript.vtt`, job.vtt, 'text/vtt')
                  }
                >
                  <Download className="h-3.5 w-3.5" aria-hidden="true" />
                  VTT
                </button>
                <button
                  type="button"
                  className="btn btn-ghost btn-sm !min-h-8 !gap-1.5 !px-2 !py-1 text-[0.72rem]"
                  onClick={() =>
                    downloadText(`${filenameBase}.transcript.txt`, job.text, 'text/plain')
                  }
                >
                  <Download className="h-3.5 w-3.5" aria-hidden="true" />
                  TXT
                </button>
              </div>
            </div>
            {job.segments.length > 0 ? (
              <>
                <SegmentList segments={job.segments} />
                <p className="mt-2 text-[0.68rem] text-muted">
                  Segment boundaries come from Whisper; review names and numbers before quoting.
                </p>
              </>
            ) : (
              <p className="rounded-md border border-line bg-sunken/50 p-4 text-xs text-muted">
                No speech was detected in this audio.
              </p>
            )}
          </div>
        )}

        {segments.length > 0 && activeLanguage && source === 'captions' && (
          <p className="sr-only">
            {segments.length} timestamped captions in {activeLanguage}.
          </p>
        )}
      </div>
    </section>
  );
}
