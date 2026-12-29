import { useEffect, useState } from 'react';
import { Check, Copy, Eye, RotateCcw, X } from 'lucide-react';
import { MonthsaryData, ThemeId } from '../types/note';
import { THEME_OPTIONS, buildShareUrl } from '../data/defaults';

interface CustomizeDrawerProps {
  open: boolean;
  data: MonthsaryData;
  onChange: (next: MonthsaryData) => void;
  onClose: () => void;
  onPreviewEnvelope: () => void;
  onResetDefault: () => void;
  onNotify: (msg: string) => void;
}

type TabId = 'letter' | 'details';

export function CustomizeDrawer({
  open,
  data,
  onChange,
  onClose,
  onPreviewEnvelope,
  onResetDefault,
  onNotify,
}: CustomizeDrawerProps) {
  const [tab, setTab] = useState<TabId>('letter');
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    window.addEventListener('keydown', onKey);
    return () => {
      document.body.style.overflow = prev;
      window.removeEventListener('keydown', onKey);
    };
  }, [open, onClose]);

  if (!open) return null;

  const shareUrl = buildShareUrl(data);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(shareUrl);
    } catch {
      const textarea = document.createElement('textarea');
      textarea.value = shareUrl;
      textarea.style.position = 'fixed';
      textarea.style.opacity = '0';
      document.body.appendChild(textarea);
      textarea.select();
      document.execCommand('copy');
      document.body.removeChild(textarea);
    }
    setCopied(true);
    onNotify('Shareable link copied to clipboard.');
    window.setTimeout(() => setCopied(false), 2400);
  };

  const updateField = <K extends keyof MonthsaryData>(
    key: K,
    value: MonthsaryData[K],
  ) => {
    onChange({ ...data, [key]: value });
  };

  const inputClass =
    'w-full rounded-sm border border-[var(--border-hairline)] bg-white px-3.5 py-2.5 text-[15px] font-book text-[var(--ink-primary)] placeholder:text-[var(--ink-muted)] focus:outline-none focus:border-[var(--accent)] transition-colors';
  const labelClass =
    'block text-sm font-book font-medium text-[var(--ink-secondary)] mb-1.5';

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end bg-[#1F1618]/45 backdrop-blur-[2px]"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label="Customize and share your letter"
    >
      <aside
        className="w-full max-w-lg h-full bg-[var(--bg-canvas)] border-l border-[var(--border-hairline)] flex flex-col animate-gentle-reveal"
        style={{ boxShadow: '-18px 0 50px -24px rgba(43,31,33,0.28)' }}
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="px-6 py-5 bg-[var(--bg-surface)] border-b border-[var(--border-hairline)] flex items-center justify-between gap-4">
          <div>
            <h2 className="font-script text-3xl text-[var(--ink-primary)] leading-none">
              Customize & Share
            </h2>
            <p className="text-sm font-book italic text-[var(--ink-muted)] mt-1">
              Write your letter, then copy the link to send her.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="w-10 h-10 rounded-sm border border-[var(--border-hairline)] flex items-center justify-center text-[var(--ink-primary)] hover:bg-[var(--bg-subtle)] transition-colors cursor-pointer shrink-0"
            aria-label="Close customize panel"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Two clean tabs */}
        <div className="px-6 py-3 bg-[var(--bg-surface)] border-b border-[var(--border-hairline)]">
          <div className="grid grid-cols-2 gap-1 p-1 bg-[var(--bg-subtle)] rounded-sm">
            {(
              [
                ['letter', 'The Letter'],
                ['details', 'Details & Theme'],
              ] as const
            ).map(([id, label]) => (
              <button
                key={id}
                type="button"
                onClick={() => setTab(id)}
                className={`py-2 text-sm font-book font-medium rounded-sm transition-colors whitespace-nowrap cursor-pointer ${
                  tab === id
                    ? 'bg-white text-[var(--ink-primary)] shadow-xs'
                    : 'text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]'
                }`}
              >
                {label}
              </button>
            ))}
          </div>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto px-6 py-6 space-y-5">
          {tab === 'letter' && (
            <>
              <div>
                <label className={labelClass} htmlFor="letterSalutation">
                  Opening Salutation
                </label>
                <input
                  id="letterSalutation"
                  type="text"
                  className={inputClass}
                  value={data.letterSalutation}
                  onChange={(e) =>
                    updateField('letterSalutation', e.target.value)
                  }
                  placeholder="Mahal ko,"
                />
              </div>

              <div>
                <label className={labelClass} htmlFor="letterBody">
                  Your Love Letter
                </label>
                <textarea
                  id="letterBody"
                  rows={12}
                  className={`${inputClass} leading-relaxed`}
                  value={data.letterBody}
                  onChange={(e) => updateField('letterBody', e.target.value)}
                  placeholder="Write your heart out. Leave a blank line between paragraphs."
                />
                <p className="mt-1.5 text-xs font-book italic text-[var(--ink-muted)]">
                  Leave a blank line between paragraphs for classic book spacing.
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className={labelClass} htmlFor="letterClosing">
                    Sign-off Line
                  </label>
                  <input
                    id="letterClosing"
                    type="text"
                    className={inputClass}
                    value={data.letterClosing}
                    onChange={(e) => updateField('letterClosing', e.target.value)}
                    placeholder="Forever yours,"
                  />
                </div>
                <div>
                  <label className={labelClass} htmlFor="letterPostscript">
                    Postscript (optional)
                  </label>
                  <input
                    id="letterPostscript"
                    type="text"
                    className={inputClass}
                    value={data.letterPostscript}
                    onChange={(e) =>
                      updateField('letterPostscript', e.target.value)
                    }
                    placeholder="P.S. Save me a slow dance."
                  />
                </div>
              </div>
            </>
          )}

          {tab === 'details' && (
            <>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className={labelClass} htmlFor="herName">
                    Her Name
                  </label>
                  <input
                    id="herName"
                    type="text"
                    className={inputClass}
                    value={data.herName}
                    onChange={(e) => updateField('herName', e.target.value)}
                    placeholder="Alieya"
                  />
                </div>
                <div>
                  <label className={labelClass} htmlFor="hisName">
                    Your Name
                  </label>
                  <input
                    id="hisName"
                    type="text"
                    className={inputClass}
                    value={data.hisName}
                    onChange={(e) => updateField('hisName', e.target.value)}
                    placeholder="Aton"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className={labelClass} htmlFor="startDate">
                    Start Date
                  </label>
                  <input
                    id="startDate"
                    type="date"
                    className={inputClass}
                    value={data.startDate}
                    onChange={(e) => updateField('startDate', e.target.value)}
                  />
                </div>
                <div>
                  <label className={labelClass} htmlFor="monthOverride">
                    Month Label (optional)
                  </label>
                  <input
                    id="monthOverride"
                    type="text"
                    className={inputClass}
                    value={data.monthOverride}
                    onChange={(e) => updateField('monthOverride', e.target.value)}
                    placeholder="Auto-calculated"
                  />
                </div>
              </div>

              <div>
                <label className={labelClass} htmlFor="bookTitle">
                  Page Heading
                </label>
                <input
                  id="bookTitle"
                  type="text"
                  className={inputClass}
                  value={data.bookTitle}
                  onChange={(e) => updateField('bookTitle', e.target.value)}
                />
              </div>

              <div>
                <label className={labelClass} htmlFor="chapterCaption">
                  Short Dedication Line
                </label>
                <input
                  id="chapterCaption"
                  type="text"
                  className={inputClass}
                  value={data.chapterCaption}
                  onChange={(e) => updateField('chapterCaption', e.target.value)}
                />
              </div>

              <div>
                <label className={labelClass} htmlFor="notifyEmail">
                  Your Email for Reply Ping (optional)
                </label>
                <input
                  id="notifyEmail"
                  type="email"
                  className={inputClass}
                  value={data.notifyEmail}
                  onChange={(e) => updateField('notifyEmail', e.target.value)}
                  placeholder="you@example.com"
                />
                <p className="mt-1.5 text-xs font-book italic text-[var(--ink-muted)] leading-relaxed">
                  Replies always arrive live in your Replies Inbox. Adding an email also gives her a one-tap button to ping your mail app.
                </p>
              </div>

              <div>
                <label className={labelClass}>Ink & Ribbon Palette</label>
                <div className="grid grid-cols-2 gap-2.5">
                  {THEME_OPTIONS.map((t) => {
                    const active = data.theme === t.id;
                    return (
                      <button
                        key={t.id}
                        type="button"
                        onClick={() => updateField('theme', t.id as ThemeId)}
                        className={`flex items-center gap-3 px-3.5 py-2.5 rounded-sm border text-sm font-book text-left transition-colors cursor-pointer ${
                          active
                            ? 'bg-white border-[var(--accent)] text-[var(--ink-primary)] font-medium'
                            : 'bg-white/60 border-[var(--border-hairline)] text-[var(--ink-secondary)] hover:bg-white'
                        }`}
                      >
                        <span
                          className="w-4 h-4 rounded-full shrink-0"
                          style={{ backgroundColor: t.swatch }}
                          aria-hidden="true"
                        />
                        <span className="truncate">{t.name}</span>
                      </button>
                    );
                  })}
                </div>
              </div>

              <label className="flex items-start gap-3 p-4 rounded-sm bg-[var(--bg-surface)] border border-[var(--border-hairline)] cursor-pointer">
                <input
                  type="checkbox"
                  checked={data.showEnvelopeOnShare}
                  onChange={(e) =>
                    updateField('showEnvelopeOnShare', e.target.checked)
                  }
                  className="mt-1 accent-[var(--accent)] w-4 h-4 shrink-0"
                />
                <span>
                  <span className="block text-sm font-book font-medium text-[var(--ink-primary)]">
                    Seal inside an envelope on share
                  </span>
                  <span className="block text-xs font-book italic text-[var(--ink-muted)] mt-0.5 leading-relaxed">
                    When she opens your link, she taps the wax seal to open the book letter.
                  </span>
                </span>
              </label>

              <button
                type="button"
                onClick={onResetDefault}
                className="inline-flex items-center gap-2 text-xs font-book text-[var(--ink-muted)] hover:text-[var(--ink-primary)] transition-colors cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                Reset to sample letter
              </button>
            </>
          )}
        </div>

        {/* Share Link Footer */}
        <div className="px-6 py-4 bg-[var(--bg-surface)] border-t border-[var(--border-hairline)] space-y-3">
          <div className="flex items-center gap-2">
            <input
              type="text"
              readOnly
              value={shareUrl}
              onFocus={(e) => e.currentTarget.select()}
              className="flex-1 min-w-0 rounded-sm border border-[var(--border-hairline)] bg-[var(--bg-subtle)] px-3 py-2 text-xs text-[var(--ink-secondary)] font-mono truncate focus:outline-none"
              aria-label="Generated shareable link"
            />
            <button
              type="button"
              onClick={handleCopy}
              className="inline-flex items-center justify-center gap-2 px-4 py-2 rounded-sm text-sm font-book font-medium text-white whitespace-nowrap shrink-0 transition-colors cursor-pointer"
              style={{ backgroundColor: 'var(--accent)' }}
            >
              {copied ? (
                <>
                  <Check className="w-3.5 h-3.5" />
                  Copied
                </>
              ) : (
                <>
                  <Copy className="w-3.5 h-3.5" />
                  Copy Link
                </>
              )}
            </button>
          </div>
          <div className="flex items-center justify-between text-xs font-book italic text-[var(--ink-muted)]">
            <span>Everything is stored inside the link itself.</span>
            <button
              type="button"
              onClick={() => {
                onClose();
                onPreviewEnvelope();
              }}
              className="inline-flex items-center gap-1.5 not-italic font-medium text-[var(--ink-primary)] hover:opacity-75 transition-opacity whitespace-nowrap cursor-pointer"
            >
              <Eye className="w-3.5 h-3.5" />
              Preview Her View
            </button>
          </div>
        </div>
      </aside>
    </div>
  );
}
