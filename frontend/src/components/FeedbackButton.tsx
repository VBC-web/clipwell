import { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { Flag, MessageSquare, X } from 'lucide-react';
import { apiUrl } from '../lib/api';

const CATEGORIES = ['Bug / Broken Link', 'Feature Request', 'General Experience'] as const;

export default function FeedbackButton() {
  const [mounted, setMounted] = useState(false);
  const [open, setOpen] = useState(false);
  const [category, setCategory] = useState<(typeof CATEGORIES)[number]>('Bug / Broken Link');
  const [url, setUrl] = useState('');
  const [message, setMessage] = useState('');
  const [email, setEmail] = useState('');
  const [prefillError, setPrefillError] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [sending, setSending] = useState(false);
  const [done, setDone] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  useEffect(() => {
    function handler(event: Event) {
      const detail = (event as CustomEvent<{ url?: string; error?: string }>).detail || {};
      if (detail.url) setUrl(detail.url);
      if (detail.error) setPrefillError(detail.error);
      setOpen(true);
    }
    window.addEventListener('clipwell:open-feedback', handler);
    return () => window.removeEventListener('clipwell:open-feedback', handler);
  }, []);

  useEffect(() => {
    if (!open) return;
    function onKey(event: KeyboardEvent) {
      if (event.key === 'Escape') {
        setOpen(false);
        reset();
      }
    }
    const previous = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    window.addEventListener('keydown', onKey);
    return () => {
      document.body.style.overflow = previous;
      window.removeEventListener('keydown', onKey);
    };
  }, [open]);

  function reset() {
    setDone(false);
    setPrefillError(null);
    setError(null);
  }

  async function submit(event: { preventDefault: () => void }) {
    event.preventDefault();
    if (!message.trim() || sending) return;
    setSending(true);
    setError(null);
    try {
      const response = await fetch(apiUrl('/api/feedback'), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ category, message, url: url || null, email: email || null }),
      });
      if (!response.ok) throw new Error('The feedback could not be sent.');
      setDone(true);
      window.setTimeout(() => {
        setOpen(false);
        reset();
        setUrl('');
        setMessage('');
        setEmail('');
        setCategory('Bug / Broken Link');
      }, 1600);
    } catch {
      setError('The feedback could not be sent. Please try again in a moment.');
    } finally {
      setSending(false);
    }
  }

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="btn btn-secondary hidden h-9 !min-h-0 gap-1.5 !px-2.5 text-[0.8rem] sm:inline-flex"
        aria-label="Send feedback"
      >
        <MessageSquare className="h-3.5 w-3.5" aria-hidden="true" />
        Feedback
      </button>

      {mounted &&
        open &&
        createPortal(
          <div
            className="fixed inset-0 z-[60] grid place-items-center bg-black/55 p-4 backdrop-blur-sm animate-fade"
            role="dialog"
            aria-modal="true"
            aria-labelledby="feedback-title"
          >
            <div className="max-h-[calc(100dvh-2rem)] w-full max-w-lg overflow-y-auto rounded-lg border border-line bg-surface-raised p-5 text-ink shadow-float">
              <div className="mb-4 flex items-center justify-between gap-3">
                <h2 id="feedback-title" className="font-display text-base font-[700] text-ink">
                  Send feedback
                </h2>
                <button
                  type="button"
                  onClick={() => {
                    setOpen(false);
                    reset();
                  }}
                  className="btn btn-ghost btn-sm !min-h-8 !px-2"
                  aria-label="Close feedback"
                >
                  <X className="h-4 w-4" aria-hidden="true" />
                </button>
              </div>

              {done ? (
                <p className="rounded-md border border-line bg-surface p-4 text-sm text-soft">
                  Thanks! Your report has been logged.
                </p>
              ) : (
                <form onSubmit={submit} className="space-y-4">
                  <div>
                    <p className="mb-2 text-[0.7rem] font-[600] uppercase tracking-[0.1em] text-muted">
                      Category
                    </p>
                    <div className="flex flex-wrap gap-2">
                      {CATEGORIES.map((item) => (
                        <button
                          key={item}
                          type="button"
                          onClick={() => setCategory(item)}
                          className={`rounded-full border px-3 py-1.5 text-xs font-[550] transition-colors ${
                            category === item
                              ? 'border-accent bg-accent text-on-accent'
                              : 'border-line bg-surface text-soft hover:border-line-strong hover:text-ink'
                          }`}
                        >
                          {item}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div>
                    <label className="field-label" htmlFor="feedback-url">
                      Link URL (optional)
                    </label>
                    <input
                      id="feedback-url"
                      type="url"
                      className="text-input"
                      value={url}
                      onChange={(event) => setUrl(event.target.value)}
                      placeholder="https://..."
                    />
                  </div>

                  {prefillError && (
                    <p className="rounded-md border border-danger/30 bg-danger-soft px-3 py-2 text-xs text-danger">
                      {prefillError}
                    </p>
                  )}

                  <div>
                    <label className="field-label" htmlFor="feedback-message">
                      Message / details
                    </label>
                    <textarea
                      id="feedback-message"
                      className="text-input min-h-[7rem]"
                      value={message}
                      onChange={(event) => setMessage(event.target.value)}
                      placeholder="Tell us what happened, which platform failed, or what we should improve..."
                      required
                    />
                  </div>

                  <div>
                    <label className="field-label" htmlFor="feedback-email">
                      Contact email (optional)
                    </label>
                    <input
                      id="feedback-email"
                      type="email"
                      className="text-input"
                      value={email}
                      onChange={(event) => setEmail(event.target.value)}
                      placeholder="Email (optional, if you'd like an update)"
                    />
                  </div>

                  {error && (
                    <p className="rounded-md border border-danger/30 bg-danger-soft px-3 py-2 text-xs text-danger" role="alert">
                      {error}
                    </p>
                  )}

                  <div className="flex justify-end gap-2 pt-1">
                    <button
                      type="button"
                      onClick={() => {
                        setOpen(false);
                        reset();
                      }}
                      className="btn btn-ghost btn-sm"
                    >
                      Cancel
                    </button>
                    <button
                      type="submit"
                      disabled={sending || !message.trim()}
                      className="btn btn-primary btn-sm"
                    >
                      <Flag className="h-4 w-4" aria-hidden="true" />
                      {sending ? 'Sending…' : 'Send feedback'}
                    </button>
                  </div>
                </form>
              )}
            </div>
          </div>,
          document.body,
        )}
    </>
  );
}
