import { useEffect, useState } from 'react';
import { User, signInWithPopup, signOut } from 'firebase/auth';
import {
  Bell,
  BellOff,
  Check,
  LogOut,
  Trash2,
  X,
} from 'lucide-react';
import {
  OWNER_EMAIL,
  ReplyRecord,
  auth,
  deleteReply,
  googleProvider,
  setReplyReadStatus,
} from '../lib/firebase';

interface RepliesInboxDrawerProps {
  open: boolean;
  letterId: string;
  user: User | null;
  authReady: boolean;
  isOwnerAdmin: boolean;
  replies: ReplyRecord[];
  alertsEnabled: boolean;
  onToggleAlerts: () => void;
  onClose: () => void;
  onNotify: (msg: string) => void;
}

function formatReplyTime(ms: number): string {
  if (!ms) return 'Just now';
  const d = new Date(ms);
  return d.toLocaleString('en-US', {
    month: 'short',
    day: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  });
}

export function RepliesInboxDrawer({
  open,
  letterId,
  user,
  authReady,
  isOwnerAdmin,
  replies,
  alertsEnabled,
  onToggleAlerts,
  onClose,
  onNotify,
}: RepliesInboxDrawerProps) {
  const [signingIn, setSigningIn] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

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

  const handleSignIn = async () => {
    setSigningIn(true);
    setAuthError(null);
    try {
      await signInWithPopup(auth, googleProvider);
    } catch (err) {
      setAuthError(
        err instanceof Error && err.message.includes('popup-closed')
          ? 'Sign-in was canceled.'
          : 'Could not sign in right now. Please try again.',
      );
    } finally {
      setSigningIn(false);
    }
  };

  const handleSignOut = async () => {
    await signOut(auth);
    onNotify('Signed out.');
  };

  const handleToggleRead = async (reply: ReplyRecord) => {
    try {
      await setReplyReadStatus(letterId, reply.id, !reply.isRead);
    } catch {
      onNotify('Could not update reply status.');
    }
  };

  const handleDelete = async (replyId: string) => {
    try {
      await deleteReply(letterId, replyId);
      setConfirmDeleteId(null);
      onNotify('Reply removed.');
    } catch {
      onNotify('Could not delete reply.');
    }
  };

  const unreadCount = replies.filter((r) => !r.isRead).length;

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end bg-[#1F1618]/45 backdrop-blur-[2px]"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label="Private replies inbox"
    >
      <aside
        className="w-full max-w-md h-full bg-[var(--bg-canvas)] border-l border-[var(--border-hairline)] flex flex-col animate-gentle-reveal"
        style={{ boxShadow: '-18px 0 50px -24px rgba(43,31,33,0.28)' }}
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="px-6 py-5 bg-[var(--bg-surface)] border-b border-[var(--border-hairline)] flex items-center justify-between gap-4">
          <div>
            <h2 className="font-script text-3xl text-[var(--ink-primary)] leading-none">
              Replies Inbox
            </h2>
            <p className="text-sm font-book italic text-[var(--ink-muted)] mt-1">
              {isOwnerAdmin
                ? unreadCount > 0
                  ? `${unreadCount} unread ${unreadCount === 1 ? 'note' : 'notes'} waiting`
                  : 'All caught up'
                : 'Private notes left on your letter'}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="w-10 h-10 rounded-sm border border-[var(--border-hairline)] flex items-center justify-center text-[var(--ink-primary)] hover:bg-[var(--bg-subtle)] transition-colors cursor-pointer shrink-0"
            aria-label="Close replies inbox"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto px-6 py-6">
          {!authReady ? (
            <p className="font-book italic text-base text-[var(--ink-muted)] text-center py-12">
              Checking sign-in status...
            </p>
          ) : !user ? (
            <div className="text-center py-12 px-2 space-y-5">
              <p className="font-book text-lg text-[var(--ink-secondary)] leading-relaxed">
                Sign in with your Google account ({OWNER_EMAIL}) to read replies privately and get notified live when she responds.
              </p>
              {authError && (
                <p
                  className="text-sm font-book"
                  style={{ color: 'var(--accent-ink)' }}
                  role="alert"
                >
                  {authError}
                </p>
              )}
              <button
                type="button"
                onClick={handleSignIn}
                disabled={signingIn}
                className="inline-flex items-center justify-center px-6 py-2.5 rounded-sm text-sm font-book font-medium text-white transition-colors cursor-pointer disabled:opacity-60"
                style={{ backgroundColor: 'var(--accent)' }}
              >
                {signingIn ? 'Signing in...' : 'Sign in with Google'}
              </button>
            </div>
          ) : !isOwnerAdmin ? (
            <div className="text-center py-12 px-2 space-y-4">
              <p className="font-book text-lg text-[var(--ink-secondary)] leading-relaxed">
                Replies are private to the letter&apos;s author.
              </p>
              <p className="text-sm font-book italic text-[var(--ink-muted)]">
                Signed in as {user.email}
              </p>
              <button
                type="button"
                onClick={handleSignOut}
                className="inline-flex items-center gap-2 px-5 py-2 rounded-sm border border-[var(--border-hairline)] bg-white text-sm font-book text-[var(--ink-primary)] hover:bg-[var(--bg-subtle)] cursor-pointer"
              >
                <LogOut className="w-3.5 h-3.5" />
                Sign out
              </button>
            </div>
          ) : (
            <div className="space-y-5">
              {/* Notification alert toggle */}
              <div className="p-4 rounded-sm bg-[var(--bg-surface)] border border-[var(--border-hairline)] flex items-center justify-between gap-4">
                <div>
                  <p className="text-sm font-book font-medium text-[var(--ink-primary)]">
                    Browser reply alerts
                  </p>
                  <p className="text-xs font-book italic text-[var(--ink-muted)] mt-0.5">
                    Pop a notification when a new reply arrives live.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={onToggleAlerts}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-sm border text-xs font-book font-medium whitespace-nowrap shrink-0 cursor-pointer transition-colors"
                  style={
                    alertsEnabled
                      ? {
                          backgroundColor: 'var(--accent-soft)',
                          borderColor: 'var(--accent-border)',
                          color: 'var(--accent-ink)',
                        }
                      : {
                          backgroundColor: '#FFFFFF',
                          borderColor: 'var(--border-hairline)',
                          color: 'var(--ink-secondary)',
                        }
                  }
                >
                  {alertsEnabled ? (
                    <>
                      <Bell className="w-3.5 h-3.5" />
                      On
                    </>
                  ) : (
                    <>
                      <BellOff className="w-3.5 h-3.5" />
                      Enable
                    </>
                  )}
                </button>
              </div>

              {replies.length === 0 ? (
                <div className="text-center py-12">
                  <p className="font-script text-3xl text-[var(--ink-muted)]">
                    No replies yet
                  </p>
                  <p className="mt-2 font-book italic text-sm text-[var(--ink-muted)]">
                    When she sends a reply from your link, it will appear here right away.
                  </p>
                </div>
              ) : (
                <div className="space-y-4">
                  {replies.map((reply) => (
                    <article
                      key={reply.id}
                      className="rounded-sm border p-5 bg-[var(--bg-surface)] transition-colors"
                      style={{
                        borderColor: reply.isRead
                          ? 'var(--border-hairline)'
                          : 'var(--accent-border)',
                        backgroundColor: reply.isRead
                          ? 'var(--bg-surface)'
                          : 'var(--accent-soft)',
                      }}
                    >
                      <div className="flex items-center justify-between gap-2 text-xs font-book text-[var(--ink-muted)]">
                        <span className="font-medium text-[var(--ink-primary)] text-sm">
                          {reply.senderName}
                          {!reply.isRead && (
                            <span
                              className="ml-2 italic font-normal text-xs"
                              style={{ color: 'var(--accent-ink)' }}
                            >
                              New
                            </span>
                          )}
                        </span>
                        <span className="tabular-nums">
                          {formatReplyTime(reply.createdAtMs)}
                        </span>
                      </div>

                      <p className="mt-3 font-book text-[17px] leading-relaxed text-[var(--ink-secondary)] whitespace-pre-wrap">
                        {reply.message}
                      </p>

                      <div className="mt-4 pt-3 border-t border-[var(--border-hairline)] flex items-center justify-between gap-3">
                        <button
                          type="button"
                          onClick={() => handleToggleRead(reply)}
                          className="inline-flex items-center gap-1.5 text-xs font-book font-medium text-[var(--ink-secondary)] hover:text-[var(--ink-primary)] cursor-pointer"
                        >
                          <Check className="w-3.5 h-3.5" />
                          {reply.isRead ? 'Mark unread' : 'Mark read'}
                        </button>

                        {confirmDeleteId === reply.id ? (
                          <div className="flex items-center gap-2 text-xs font-book">
                            <button
                              type="button"
                              onClick={() => handleDelete(reply.id)}
                              className="font-medium cursor-pointer"
                              style={{ color: 'var(--accent-ink)' }}
                            >
                              Confirm delete
                            </button>
                            <button
                              type="button"
                              onClick={() => setConfirmDeleteId(null)}
                              className="text-[var(--ink-muted)] hover:text-[var(--ink-primary)] cursor-pointer"
                            >
                              Cancel
                            </button>
                          </div>
                        ) : (
                          <button
                            type="button"
                            onClick={() => setConfirmDeleteId(reply.id)}
                            className="inline-flex items-center gap-1 text-xs font-book text-[var(--ink-muted)] hover:text-[var(--accent-ink)] cursor-pointer"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                            Delete
                          </button>
                        )}
                      </div>
                    </article>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>

        {user && (
          <div className="px-6 py-4 bg-[var(--bg-surface)] border-t border-[var(--border-hairline)] flex items-center justify-between text-xs font-book text-[var(--ink-muted)]">
            <span className="truncate max-w-[230px]">{user.email}</span>
            <button
              type="button"
              onClick={handleSignOut}
              className="inline-flex items-center gap-1.5 font-medium text-[var(--ink-primary)] hover:opacity-75 whitespace-nowrap cursor-pointer"
            >
              <LogOut className="w-3.5 h-3.5" />
              Sign out
            </button>
          </div>
        )}
      </aside>
    </div>
  );
}
