/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { User, onAuthStateChanged } from 'firebase/auth';
import {
  Timestamp,
  collection,
  limit,
  onSnapshot,
  query,
  where,
} from 'firebase/firestore';
import { Copy, Heart, MessageCircleHeart } from 'lucide-react';
import { MonthsaryData } from './types/note';
import {
  DEFAULT_NOTE,
  buildShareUrl,
  computeElapsed,
  decodeNoteFromHash,
  formatPrettyDate,
  getOrdinal,
  toRoman,
} from './data/defaults';
import {
  OWNER_EMAIL,
  OperationType,
  ReplyRecord,
  auth,
  db,
  handleFirestoreError,
  sanitizeLetterId,
  testConnection,
} from './lib/firebase';
import { EnvelopeOverlay } from './components/EnvelopeOverlay';
import { FloatingHearts, HeartBurst } from './components/FloatingHearts';
import { CustomizeDrawer } from './components/CustomizeDrawer';
import { ReplyModal } from './components/ReplyModal';
import { RepliesInboxDrawer } from './components/RepliesInboxDrawer';

const DRAFT_STORAGE_KEY = 'little_notes_book_letter_draft_v6';
const HUGS_STORAGE_KEY = 'little_notes_hugs_count_v1';
const ALERTS_STORAGE_KEY = 'little_notes_browser_alerts_v1';

function loadInitialState(): { data: MonthsaryData; fromShareLink: boolean } {
  if (typeof window !== 'undefined') {
    const shared = decodeNoteFromHash(window.location.hash);
    if (shared) {
      return { data: shared, fromShareLink: true };
    }
    try {
      const saved = window.localStorage.getItem(DRAFT_STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (parsed && typeof parsed === 'object' && parsed.herName) {
          return { data: { ...DEFAULT_NOTE, ...parsed }, fromShareLink: false };
        }
      }
    } catch {
      // ignore storage errors
    }
  }
  return { data: DEFAULT_NOTE, fromShareLink: false };
}

function loadHugs(): number {
  try {
    const raw = window.localStorage.getItem(HUGS_STORAGE_KEY);
    const num = raw ? Number(raw) : 0;
    return Number.isFinite(num) && num >= 0 ? num : 0;
  } catch {
    return 0;
  }
}

function loadAlertsPref(): boolean {
  try {
    return (
      window.localStorage.getItem(ALERTS_STORAGE_KEY) === 'true' &&
      typeof Notification !== 'undefined' &&
      Notification.permission === 'granted'
    );
  } catch {
    return false;
  }
}

export default function App() {
  const initial = useMemo(() => loadInitialState(), []);
  const [data, setData] = useState<MonthsaryData>(initial.data);
  const [showEnvelope, setShowEnvelope] = useState<boolean>(
    initial.data.showEnvelopeOnShare,
  );
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [replyOpen, setReplyOpen] = useState(false);
  const [inboxOpen, setInboxOpen] = useState(false);
  const [hugs, setHugs] = useState<number>(() => loadHugs());
  const [bursts, setBursts] = useState<HeartBurst[]>([]);
  const [toast, setToast] = useState<string | null>(null);
  const [now, setNow] = useState<Date>(() => new Date());

  // Firebase Auth & real-time replies inbox state
  const [authReady, setAuthReady] = useState(false);
  const [user, setUser] = useState<User | null>(null);
  const [replies, setReplies] = useState<ReplyRecord[]>([]);
  const [alertsEnabled, setAlertsEnabled] = useState<boolean>(() =>
    loadAlertsPref(),
  );

  const burstIdRef = useRef(1);
  const toastTimerRef = useRef<number | null>(null);
  const seenReplyIdsRef = useRef<Set<string> | null>(null);

  const isOwnerAdmin = Boolean(
    user && user.emailVerified && user.email === OWNER_EMAIL,
  );
  const activeLetterId = sanitizeLetterId(data.letterId);

  const showToast = useCallback((msg: string) => {
    setToast(msg);
    if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
    toastTimerRef.current = window.setTimeout(() => setToast(null), 3400);
  }, []);

  // Startup connection validation
  useEffect(() => {
    testConnection();
  }, []);

  // Close customize drawer if signed out or not owner
  useEffect(() => {
    if (!isOwnerAdmin && drawerOpen) {
      setDrawerOpen(false);
    }
  }, [isOwnerAdmin, drawerOpen]);

  // Track Firebase auth state
  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (nextUser) => {
      setUser(nextUser);
      setAuthReady(true);
    });
    return unsubscribe;
  }, []);

  // Subscribe to live replies ONLY for verified owner admin
  useEffect(() => {
    if (!authReady || !isOwnerAdmin) {
      setReplies([]);
      seenReplyIdsRef.current = null;
      return;
    }

    const colPath = `letters/${activeLetterId}/replies`;
    const liveQuery = query(
      collection(db, 'letters', activeLetterId, 'replies'),
      where('letterId', '==', activeLetterId),
      limit(50),
    );

    const unsubscribe = onSnapshot(
      liveQuery,
      (snapshot) => {
        const docs: ReplyRecord[] = snapshot.docs.map((d) => {
          const val = d.data();
          const ts = val.createdAt as Timestamp | null | undefined;
          return {
            id: d.id,
            letterId: String(val.letterId ?? activeLetterId),
            senderName: String(val.senderName ?? ''),
            message: String(val.message ?? ''),
            isRead: Boolean(val.isRead),
            createdAtMs: ts && typeof ts.toMillis === 'function' ? ts.toMillis() : 0,
          };
        });

        docs.sort((a, b) => b.createdAtMs - a.createdAtMs);
        setReplies(docs);

        if (seenReplyIdsRef.current === null) {
          seenReplyIdsRef.current = new Set(docs.map((r) => r.id));
        } else {
          const newlyArrived = docs.filter(
            (r) => !seenReplyIdsRef.current?.has(r.id),
          );
          for (const r of newlyArrived) {
            seenReplyIdsRef.current.add(r.id);
            if (!r.isRead) {
              showToast(`New reply from ${r.senderName}!`);
              if (
                alertsEnabled &&
                typeof Notification !== 'undefined' &&
                Notification.permission === 'granted'
              ) {
                try {
                  new Notification(`New reply from ${r.senderName}`, {
                    body: r.message.slice(0, 120),
                  });
                } catch {
                  // ignore notification errors in restricted frames
                }
              }
            }
          }
        }
      },
      (error) => {
        handleFirestoreError(error, OperationType.LIST, colPath);
      },
    );

    return unsubscribe;
  }, [authReady, isOwnerAdmin, activeLetterId, alertsEnabled, showToast]);

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', data.theme);
  }, [data.theme]);

  useEffect(() => {
    document.title = `For ${data.herName} — Happy Monthsary`;
  }, [data.herName]);

  useEffect(() => {
    const timer = window.setInterval(() => setNow(new Date()), 1000);
    return () => window.clearInterval(timer);
  }, []);

  useEffect(() => {
    if (initial.fromShareLink) return;
    try {
      window.localStorage.setItem(DRAFT_STORAGE_KEY, JSON.stringify(data));
    } catch {
      // ignore quota errors
    }
  }, [data, initial.fromShareLink]);

  useEffect(() => {
    try {
      window.localStorage.setItem(HUGS_STORAGE_KEY, String(hugs));
    } catch {
      // ignore
    }
  }, [hugs]);

  const handleToggleAlerts = async () => {
    if (alertsEnabled) {
      setAlertsEnabled(false);
      window.localStorage.setItem(ALERTS_STORAGE_KEY, 'false');
      showToast('Browser alerts turned off.');
      return;
    }
    if (typeof Notification === 'undefined') {
      showToast('Browser notifications are not supported here.');
      return;
    }
    try {
      const perm = await Notification.requestPermission();
      if (perm === 'granted') {
        setAlertsEnabled(true);
        window.localStorage.setItem(ALERTS_STORAGE_KEY, 'true');
        showToast('Browser alerts enabled for new replies.');
      } else {
        showToast('Allow notifications in your browser settings.');
      }
    } catch {
      showToast('Could not enable notifications right now.');
    }
  };

  const triggerBurst = useCallback((x: number, y: number, count = 12) => {
    const id = burstIdRef.current++;
    setBursts((prev) => [...prev.slice(-2), { id, x, y, count }]);
  }, []);

  const handleBurstDone = useCallback((id: number) => {
    setBursts((prev) => prev.filter((b) => b.id !== id));
  }, []);

  const elapsed = useMemo(
    () => computeElapsed(data.startDate, now),
    [data.startDate, now],
  );

  const monthLabel =
    data.monthOverride.trim() || `${getOrdinal(elapsed.months)} Monthsary`;

  const parsedOverrideMonth = parseInt(data.monthOverride.trim(), 10);
  const chapterNumber =
    Number.isFinite(parsedOverrideMonth) && parsedOverrideMonth > 0
      ? parsedOverrideMonth
      : elapsed.months;

  const letterParagraphs = useMemo(
    () =>
      data.letterBody
        .split(/\n\s*\n/)
        .map((p) => p.trim())
        .filter(Boolean),
    [data.letterBody],
  );

  const handleSendHug = (e: React.MouseEvent<HTMLButtonElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    triggerBurst(rect.left + rect.width / 2, rect.top + 8, 12);
    setHugs((h) => h + 1);
  };

  const handleReplySent = (center: { x: number; y: number }) => {
    triggerBurst(center.x, center.y, 12);
    showToast(`Reply delivered to ${data.hisName}.`);
  };

  const handleCopyShareLink = async () => {
    const url = buildShareUrl(data);
    try {
      await navigator.clipboard.writeText(url);
    } catch {
      const textarea = document.createElement('textarea');
      textarea.value = url;
      textarea.style.position = 'fixed';
      textarea.style.opacity = '0';
      document.body.appendChild(textarea);
      textarea.select();
      document.execCommand('copy');
      document.body.removeChild(textarea);
    }
    showToast('Shareable link copied — send it to her.');
  };

  const handleResetDefault = () => {
    setData(DEFAULT_NOTE);
    try {
      window.localStorage.removeItem(DRAFT_STORAGE_KEY);
    } catch {
      // ignore
    }
    showToast('Reset back to sample letter.');
  };

  const handleEnvelopeOpen = (center: { x: number; y: number }) => {
    setShowEnvelope(false);
    triggerBurst(center.x, center.y, 12);
  };

  const todayFormatted = formatPrettyDate(
    `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`,
  );

  const unreadCount = replies.filter((r) => !r.isRead).length;

  return (
    <div className="min-h-screen bg-[var(--bg-canvas)] text-[var(--ink-primary)] paper-grain flex flex-col">
      {showEnvelope && (
        <EnvelopeOverlay
          herName={data.herName}
          hisName={data.hisName}
          monthLabel={monthLabel}
          onOpen={handleEnvelopeOpen}
        />
      )}

      <FloatingHearts bursts={bursts} onDone={handleBurstDone} />

      {/* Quiet 3-Zone Top Bar */}
      <header className="w-full border-b border-[var(--border-hairline)] bg-[var(--bg-canvas)]/90 backdrop-blur-sm sticky top-0 z-30">
        <div className="max-w-5xl mx-auto px-5 sm:px-8 h-16 flex items-center justify-between gap-8">
          <a
            href="#letter"
            className="font-script text-2xl sm:text-3xl text-[var(--ink-primary)] whitespace-nowrap shrink-0 leading-none"
          >
            Little Notes
          </a>

          <nav
            className="hidden sm:flex items-center gap-7 text-[15px] font-book text-[var(--ink-secondary)]"
            aria-label="Primary navigation"
          >
            <a
              href="#letter"
              className="hover:text-[var(--ink-primary)] hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0"
            >
              The Letter
            </a>
            <button
              type="button"
              onClick={() => setShowEnvelope(true)}
              className="hover:text-[var(--ink-primary)] hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              Envelope
            </button>
            {isOwnerAdmin && (
              <>
                <button
                  type="button"
                  onClick={() => setInboxOpen(true)}
                  className="hover:text-[var(--ink-primary)] hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  Replies
                  {unreadCount > 0 && (
                    <span
                      className="ml-1.5 italic font-medium"
                      style={{ color: 'var(--accent)' }}
                    >
                      · {unreadCount} new
                    </span>
                  )}
                </button>
                <button
                  type="button"
                  onClick={() => setDrawerOpen(true)}
                  className="hover:text-[var(--ink-primary)] hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  Edit
                </button>
              </>
            )}
          </nav>

          {isOwnerAdmin ? (
            <button
              type="button"
              onClick={() => setDrawerOpen(true)}
              className="px-4 py-2 rounded-sm text-sm font-book font-medium tracking-wide text-white transition-colors duration-150 whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2"
              style={{
                backgroundColor: 'var(--accent)',
                outlineColor: 'var(--accent)',
              }}
            >
              Share Link
            </button>
          ) : (
            <button
              type="button"
              onClick={() => setReplyOpen(true)}
              className="px-4 py-2 rounded-sm text-sm font-book font-medium tracking-wide text-white transition-colors duration-150 whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2"
              style={{
                backgroundColor: 'var(--accent)',
                outlineColor: 'var(--accent)',
              }}
            >
              Write a Reply
            </button>
          )}
        </div>
      </header>

      {/* Main Open-Book Romantic Letter */}
      <main
        id="letter"
        className="flex-1 max-w-5xl w-full mx-auto px-4 sm:px-8 py-10 sm:py-16 flex flex-col justify-center"
      >
        <div className="text-center mb-8 sm:mb-10 animate-gentle-reveal">
          <p className="font-book italic text-sm sm:text-base text-[var(--ink-muted)]">
            {monthLabel} · Together since {formatPrettyDate(data.startDate)}
          </p>
          <h1
            className="mt-2 font-script text-[var(--ink-primary)] leading-[1.18]"
            style={{ fontSize: 'clamp(2.6rem, 5vw, 4.1rem)' }}
          >
            {data.bookTitle}
          </h1>
        </div>

        {/* Two-Page Open Book Spread */}
        <article
          className="book-spread rounded-sm border border-[var(--border-hairline)] grid grid-cols-1 lg:grid-cols-12 overflow-hidden animate-gentle-reveal"
          aria-label={`Monthsary letter for ${data.herName}`}
        >
          {/* Left Page: Pure Typographic Book Title Page */}
          <div className="lg:col-span-5 book-spine-left px-8 py-14 sm:px-12 sm:py-16 flex flex-col items-center justify-between text-center border-b lg:border-b-0 lg:border-r border-[var(--border-hairline)]">
            <div className="w-full">
              <p className="font-book italic text-xs text-[var(--ink-muted)] tracking-widest">
                Chapter {toRoman(chapterNumber)}
              </p>
              <div
                className="mx-auto mt-3 h-px w-12"
                style={{ backgroundColor: 'var(--accent-border)' }}
                aria-hidden="true"
              />
            </div>

            <div className="my-12 w-full flex flex-col items-center">
              <p className="font-book italic text-base text-[var(--ink-muted)] tracking-wide">
                Dedicated to
              </p>
              <p className="mt-2 font-script text-6xl sm:text-7xl text-[var(--ink-primary)] leading-[1.15]">
                {data.herName}
              </p>

              <div
                className="my-7 flex items-center justify-center gap-3 w-40"
                aria-hidden="true"
              >
                <span
                  className="h-px flex-1"
                  style={{ backgroundColor: 'var(--border-hairline)' }}
                />
                <span
                  className="w-1.5 h-1.5 rotate-45 shrink-0"
                  style={{ backgroundColor: 'var(--accent)' }}
                />
                <span
                  className="h-px flex-1"
                  style={{ backgroundColor: 'var(--border-hairline)' }}
                />
              </div>

              <p className="font-book italic text-lg text-[var(--ink-secondary)] max-w-[24ch] mx-auto leading-relaxed">
                {data.chapterCaption}
              </p>
            </div>

            <div className="w-full">
              <div className="pt-5 border-t border-[var(--border-hairline)] flex flex-wrap items-center justify-center gap-x-2.5 gap-y-1 text-sm font-book text-[var(--ink-muted)] tabular-nums">
                <span>{elapsed.days} days</span>
                <span aria-hidden="true">·</span>
                <span>{String(elapsed.hours).padStart(2, '0')} hrs</span>
                <span aria-hidden="true">·</span>
                <span>{String(elapsed.minutes).padStart(2, '0')} min</span>
                <span aria-hidden="true">·</span>
                <span>{String(elapsed.seconds).padStart(2, '0')} sec</span>
              </div>
              <p className="mt-2 font-book italic text-xs text-[var(--ink-muted)]">
                from {data.hisName}
              </p>
            </div>
          </div>

          {/* Right Page: Handwritten-feel Book Letter */}
          <div className="lg:col-span-7 book-spine-right px-8 py-11 sm:px-14 sm:py-14 flex flex-col justify-between">
            <div>
              <div className="flex items-center justify-between text-xs font-book italic text-[var(--ink-muted)] pb-6">
                <span>{todayFormatted}</span>
                <span className="tabular-nums">p. 01</span>
              </div>

              <h2 className="font-script text-4xl sm:text-[42px] text-[var(--ink-primary)] leading-[1.2]">
                {data.letterSalutation}
              </h2>

              <div className="mt-7 space-y-5 font-book text-[18px] sm:text-[19px] leading-[1.85] text-[var(--ink-secondary)]">
                {letterParagraphs.map((paragraph, i) => (
                  <p key={i} className={i === 0 ? 'letter-dropcap' : undefined}>
                    {paragraph}
                  </p>
                ))}
              </div>
            </div>

            <div className="mt-10 pt-7 border-t border-[var(--border-hairline)] flex flex-col sm:flex-row sm:items-end justify-between gap-6">
              <div>
                <p className="font-book italic text-base text-[var(--ink-muted)]">
                  {data.letterClosing}
                </p>
                <p className="mt-1 font-script text-4xl sm:text-[44px] text-[var(--ink-primary)] leading-none">
                  {data.hisName}
                </p>
                {data.letterPostscript.trim() && (
                  <p className="mt-4 font-book italic text-[15px] text-[var(--ink-muted)] max-w-xs">
                    {data.letterPostscript}
                  </p>
                )}
              </div>

              <div className="flex flex-col sm:items-end gap-2.5 shrink-0">
                <div className="flex flex-wrap items-center gap-2.5">
                  <button
                    type="button"
                    onClick={handleSendHug}
                    className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-sm text-sm font-book font-medium border transition-colors duration-150 whitespace-nowrap cursor-pointer"
                    style={{
                      backgroundColor: 'var(--accent-soft)',
                      borderColor: 'var(--accent-border)',
                      color: 'var(--accent-ink)',
                    }}
                  >
                    <Heart className="w-3.5 h-3.5 fill-current" />
                    Send a Hug
                  </button>
                  <button
                    type="button"
                    onClick={() => setReplyOpen(true)}
                    className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-sm text-sm font-book font-medium text-white transition-colors duration-150 whitespace-nowrap cursor-pointer"
                    style={{ backgroundColor: 'var(--accent)' }}
                  >
                    <MessageCircleHeart className="w-4 h-4" />
                    Write a Reply
                  </button>
                </div>
                {hugs > 0 && (
                  <p className="text-xs font-book italic text-[var(--ink-muted)] tabular-nums">
                    {hugs} {hugs === 1 ? 'hug' : 'hugs'} tucked inside
                  </p>
                )}
              </div>
            </div>
          </div>
        </article>
      </main>

      {/* Quiet Book Footer */}
      <footer className="border-t border-[var(--border-hairline)] bg-[var(--bg-canvas)]">
        <div className="max-w-5xl mx-auto px-5 sm:px-8 py-6 flex flex-col sm:flex-row items-center justify-between gap-4 text-sm font-book text-[var(--ink-muted)]">
          <p className="italic">
            Written with love for {data.herName} · by {data.hisName}
          </p>
          <div className="flex flex-wrap items-center justify-center gap-6">
            <button
              type="button"
              onClick={() => setShowEnvelope(true)}
              className="hover:text-[var(--ink-primary)] transition-colors whitespace-nowrap cursor-pointer"
            >
              Open Envelope
            </button>
            {isOwnerAdmin ? (
              <>
                <button
                  type="button"
                  onClick={() => setInboxOpen(true)}
                  className="hover:text-[var(--ink-primary)] transition-colors whitespace-nowrap cursor-pointer"
                >
                  Replies Inbox
                  {unreadCount > 0 ? ` (${unreadCount})` : ''}
                </button>
                <button
                  type="button"
                  onClick={handleCopyShareLink}
                  className="inline-flex items-center gap-1.5 font-medium text-[var(--ink-primary)] hover:opacity-75 transition-opacity whitespace-nowrap cursor-pointer"
                >
                  <Copy className="w-3.5 h-3.5" />
                  Copy Share Link
                </button>
              </>
            ) : (
              <button
                type="button"
                onClick={() => setInboxOpen(true)}
                className="text-xs italic hover:text-[var(--ink-primary)] transition-colors whitespace-nowrap cursor-pointer"
              >
                Author sign in
              </button>
            )}
          </div>
        </div>
      </footer>

      <ReplyModal
        open={replyOpen}
        letterId={activeLetterId}
        defaultSenderName={data.herName}
        hisName={data.hisName}
        notifyEmail={data.notifyEmail}
        onClose={() => setReplyOpen(false)}
        onSent={handleReplySent}
      />

      <RepliesInboxDrawer
        open={inboxOpen}
        letterId={activeLetterId}
        user={user}
        authReady={authReady}
        isOwnerAdmin={isOwnerAdmin}
        replies={replies}
        alertsEnabled={alertsEnabled}
        onToggleAlerts={handleToggleAlerts}
        onClose={() => setInboxOpen(false)}
        onNotify={showToast}
      />

      {isOwnerAdmin && (
        <CustomizeDrawer
          open={drawerOpen}
          data={data}
          onChange={setData}
          onClose={() => setDrawerOpen(false)}
          onPreviewEnvelope={() => setShowEnvelope(true)}
          onResetDefault={handleResetDefault}
          onNotify={showToast}
        />
      )}

      {toast && (
        <div
          className="fixed bottom-6 left-1/2 -translate-x-1/2 z-50 px-5 py-2.5 rounded-sm bg-[var(--ink-primary)] text-white text-sm font-book shadow-lg whitespace-nowrap animate-gentle-reveal"
          role="status"
          aria-live="polite"
        >
          {toast}
        </div>
      )}
    </div>
  );
}
