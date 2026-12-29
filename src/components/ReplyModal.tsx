import { useEffect, useState } from 'react';
import { Check, Heart, Mail, Send, X } from 'lucide-react';
import { submitReply } from '../lib/firebase';

interface ReplyModalProps {
  open: boolean;
  letterId: string;
  defaultSenderName: string;
  hisName: string;
  notifyEmail: string;
  onClose: () => void;
  onSent: (rect: { x: number; y: number }, message: string) => void;
}

const MAX_MESSAGE = 1500;
const MAX_NAME = 80;

export function ReplyModal({
  open,
  letterId,
  defaultSenderName,
  hisName,
  notifyEmail,
  onClose,
  onSent,
}: ReplyModalProps) {
  const [senderName, setSenderName] = useState(defaultSenderName);
  const [message, setMessage] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [sentCopy, setSentCopy] = useState<{
    senderName: string;
    message: string;
  } | null>(null);

  useEffect(() => {
    if (!open) return;
    setSenderName(defaultSenderName);
    setError(null);
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    window.addEventListener('keydown', onKey);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', onKey);
    };
  }, [open, defaultSenderName, onClose]);

  if (!open) return null;

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (submitting) return;
    setError(null);

    const trimmedName = senderName.trim();
    const trimmedMessage = message.trim();
    if (!trimmedName) {
      setError('Please add your name.');
      return;
    }
    if (!trimmedMessage) {
      setError('Write a little note before sending.');
      return;
    }

    const btn = e.currentTarget.querySelector('button[type="submit"]');
    const rect = btn
      ? btn.getBoundingClientRect()
      : { left: window.innerWidth / 2, top: window.innerHeight / 2, width: 0 };

    setSubmitting(true);
    try {
      const saved = await submitReply(letterId, trimmedName, trimmedMessage);
      setSentCopy({ senderName: saved.senderName, message: saved.message });
      setMessage('');
      onSent(
        { x: rect.left + rect.width / 2, y: rect.top + 8 },
        saved.message,
      );
    } catch (err) {
      if (err instanceof Error && err.message.includes('Quota exceeded')) {
        setError('Daily limit reached. Please try again tomorrow.');
      } else {
        setError('Could not send your reply right now. Please try again.');
      }
    } finally {
      setSubmitting(false);
    }
  };

  const handleResetAndWriteAnother = () => {
    setSentCopy(null);
    setError(null);
  };

  const emailSubject = encodeURIComponent(
    `${sentCopy?.senderName || defaultSenderName} replied to your monthsary letter`,
  );
  const emailBody = encodeURIComponent(
    `${sentCopy?.message || ''}\n\n— ${sentCopy?.senderName || defaultSenderName}`,
  );
  const hasNotifyEmail = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(
    notifyEmail.trim(),
  );

  const inputClass =
    'w-full rounded-sm border border-[var(--border-hairline)] bg-white px-4 py-3 text-[17px] font-book text-[var(--ink-primary)] placeholder:text-[var(--ink-muted)] focus:outline-none focus:border-[var(--accent)] transition-colors';

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6 bg-[#1F1618]/50 backdrop-blur-[2px]"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label={`Write a reply to ${hisName}`}
    >
      <div
        className="w-full max-w-lg rounded-sm border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-7 sm:p-10 relative animate-gentle-reveal"
        style={{ boxShadow: '0 28px 68px -24px rgba(43,31,33,0.34)' }}
        onClick={(e) => e.stopPropagation()}
      >
        <button
          type="button"
          onClick={onClose}
          className="absolute top-4 right-4 w-10 h-10 rounded-sm border border-[var(--border-hairline)] flex items-center justify-center text-[var(--ink-primary)] hover:bg-[var(--bg-subtle)] transition-colors cursor-pointer"
          aria-label="Close reply modal"
        >
          <X className="w-4 h-4" />
        </button>

        {sentCopy ? (
          <div className="text-center py-4">
            <div
              className="mx-auto w-12 h-12 rounded-full flex items-center justify-center mb-4"
              style={{
                backgroundColor: 'var(--accent-soft)',
                color: 'var(--accent)',
              }}
            >
              <Check className="w-6 h-6" />
            </div>
            <h2 className="font-script text-4xl text-[var(--ink-primary)] leading-tight">
              Sent to {hisName}
            </h2>
            <p className="mt-2 font-book italic text-base text-[var(--ink-secondary)]">
              Your reply is safely tucked inside {hisName}&apos;s letter inbox.
            </p>

            <blockquote className="mt-6 px-5 py-4 rounded-sm bg-[var(--bg-canvas)] border border-[var(--border-hairline)] text-left font-book text-[17px] leading-relaxed text-[var(--ink-secondary)] whitespace-pre-wrap">
              {sentCopy.message}
              <footer className="mt-2 text-sm italic text-[var(--ink-muted)]">
                — {sentCopy.senderName}
              </footer>
            </blockquote>

            <div className="mt-7 flex flex-col sm:flex-row items-center justify-center gap-3">
              {hasNotifyEmail && (
                <a
                  href={`mailto:${notifyEmail.trim()}?subject=${emailSubject}&body=${emailBody}`}
                  className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-sm text-sm font-book font-medium text-white transition-colors whitespace-nowrap"
                  style={{ backgroundColor: 'var(--accent)' }}
                >
                  <Mail className="w-4 h-4" />
                  Ping {hisName} by Email
                </a>
              )}
              <button
                type="button"
                onClick={handleResetAndWriteAnother}
                className="inline-flex items-center justify-center px-5 py-2.5 rounded-sm border border-[var(--border-hairline)] bg-white text-sm font-book font-medium text-[var(--ink-primary)] hover:bg-[var(--bg-subtle)] transition-colors whitespace-nowrap cursor-pointer"
              >
                Write Another Note
              </button>
              <button
                type="button"
                onClick={onClose}
                className="text-sm font-book text-[var(--ink-muted)] hover:text-[var(--ink-primary)] px-3 py-2 cursor-pointer"
              >
                Close
              </button>
            </div>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-5">
            <div className="pr-10">
              <p className="font-book italic text-xs text-[var(--ink-muted)] tracking-wider">
                A private note for {hisName}
              </p>
              <h2 className="mt-1 font-script text-4xl sm:text-[42px] text-[var(--ink-primary)] leading-none">
                Write a Reply
              </h2>
            </div>

            <div>
              <label
                htmlFor="replySenderName"
                className="block text-sm font-book font-medium text-[var(--ink-secondary)] mb-1.5"
              >
                From
              </label>
              <input
                id="replySenderName"
                type="text"
                maxLength={MAX_NAME}
                value={senderName}
                onChange={(e) => setSenderName(e.target.value)}
                className={inputClass}
                placeholder="Your name"
                required
              />
            </div>

            <div>
              <div className="flex items-baseline justify-between mb-1.5">
                <label
                  htmlFor="replyMessage"
                  className="text-sm font-book font-medium text-[var(--ink-secondary)]"
                >
                  Your message
                </label>
                <span className="text-xs font-book text-[var(--ink-muted)] tabular-nums">
                  {message.length} / {MAX_MESSAGE}
                </span>
              </div>
              <textarea
                id="replyMessage"
                rows={5}
                maxLength={MAX_MESSAGE}
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                className={`${inputClass} leading-relaxed resize-none`}
                placeholder={`Write something back to ${hisName}...`}
                required
              />
            </div>

            {error && (
              <p
                className="text-sm font-book"
                style={{ color: 'var(--accent-ink)' }}
                role="alert"
              >
                {error}
              </p>
            )}

            <div className="pt-2 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <p className="text-xs font-book italic text-[var(--ink-muted)] inline-flex items-center gap-1.5">
                <Heart className="w-3.5 h-3.5" style={{ color: 'var(--accent)' }} />
                Only {hisName} can read your reply.
              </p>
              <button
                type="submit"
                disabled={submitting}
                className="inline-flex items-center justify-center gap-2 px-6 py-2.5 rounded-sm text-sm font-book font-medium tracking-wide text-white transition-colors whitespace-nowrap disabled:opacity-60 cursor-pointer"
                style={{ backgroundColor: 'var(--accent)' }}
              >
                <Send className="w-3.5 h-3.5" />
                {submitting ? 'Sending...' : 'Send Reply'}
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
