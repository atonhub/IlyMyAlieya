import { useState } from 'react';
import { Heart } from 'lucide-react';

interface EnvelopeOverlayProps {
  herName: string;
  hisName: string;
  monthLabel: string;
  onOpen: (rect: { x: number; y: number }) => void;
}

export function EnvelopeOverlay({
  herName,
  hisName,
  monthLabel,
  onOpen,
}: EnvelopeOverlayProps) {
  const [opening, setOpening] = useState(false);

  const handleOpen = (e: React.MouseEvent<HTMLButtonElement>) => {
    if (opening) return;
    setOpening(true);
    const r = e.currentTarget.getBoundingClientRect();
    const center = { x: r.left + r.width / 2, y: r.top + r.height / 2 };
    window.setTimeout(() => {
      onOpen(center);
    }, 420);
  };

  return (
    <div
      className={`fixed inset-0 z-50 flex items-center justify-center p-6 paper-grain transition-opacity duration-500 ${
        opening ? 'opacity-0 pointer-events-none' : 'opacity-100'
      }`}
      style={{ backgroundColor: 'var(--bg-canvas)' }}
      role="dialog"
      aria-modal="true"
      aria-label={`Love letter envelope for ${herName}`}
    >
      <div
        className={`w-full max-w-lg transition-transform duration-500 ease-out ${
          opening ? 'scale-105 -translate-y-4' : 'scale-100 translate-y-0'
        }`}
      >
        <p className="text-center text-base italic text-[var(--ink-muted)] mb-5 font-book">
          {monthLabel} · A letter from {hisName}
        </p>

        {/* Tactile cotton envelope */}
        <div
          className="relative bg-[var(--bg-surface)] rounded-sm border border-[var(--border-hairline)] overflow-hidden"
          style={{
            boxShadow: '0 26px 64px -28px rgba(43, 31, 33, 0.2)',
          }}
        >
          <svg
            viewBox="0 0 520 148"
            className="w-full h-auto block"
            aria-hidden="true"
            style={{ backgroundColor: '#F3ECE2' }}
          >
            <path
              d="M0,0 L520,0 L260,136 Z"
              fill="#FFFDF8"
              stroke="var(--border-hairline)"
              strokeWidth="1.5"
            />
          </svg>

          {/* Wax seal button overlapping flap tip */}
          <div className="flex justify-center -mt-10 relative z-10">
            <button
              type="button"
              onClick={handleOpen}
              className="group w-20 h-20 rounded-full flex items-center justify-center text-white transition-transform duration-200 hover:scale-105 active:scale-95 focus-visible:outline-2 focus-visible:outline-offset-4 cursor-pointer"
              style={{
                backgroundColor: 'var(--accent)',
                boxShadow:
                  'inset 0 2px 5px rgba(255,255,255,0.28), inset 0 -3px 6px rgba(0,0,0,0.24), 0 8px 20px -6px rgba(43,31,33,0.38)',
                outlineColor: 'var(--accent)',
              }}
              aria-label="Break wax seal and open letter"
            >
              <Heart className="w-7 h-7 fill-white/95 transition-transform duration-200 group-hover:scale-110" />
            </button>
          </div>

          <div className="px-8 sm:px-12 pt-7 pb-12 text-center">
            <p className="font-book italic text-sm text-[var(--ink-muted)] tracking-wide">
              For
            </p>
            <h1 className="mt-1 font-script text-5xl sm:text-6xl text-[var(--ink-primary)] leading-[1.15]">
              {herName}
            </h1>
            <p className="mt-4 font-book text-lg leading-relaxed text-[var(--ink-secondary)] max-w-sm mx-auto">
              Tap the wax seal to open a little letter written just for you.
            </p>
            <div className="mt-8">
              <button
                type="button"
                onClick={handleOpen}
                className="inline-flex items-center justify-center px-8 py-2.5 rounded-sm text-base font-book font-medium tracking-wide text-white transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 whitespace-nowrap cursor-pointer"
                style={{
                  backgroundColor: 'var(--accent)',
                  outlineColor: 'var(--accent)',
                }}
              >
                Open Letter
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
