import { CSSProperties, useEffect } from 'react';

export interface HeartBurst {
  id: number;
  x: number;
  y: number;
  count?: number;
}

interface FloatingHeartsProps {
  bursts: HeartBurst[];
  onDone: (id: number) => void;
}

const PETAL_OFFSETS = [
  { dx: -90, dy: -210, spin: -48, dur: 1.65, size: 18, delay: 0 },
  { dx: -52, dy: -245, spin: 32, dur: 1.85, size: 14, delay: 0.05 },
  { dx: -16, dy: -265, spin: -22, dur: 1.75, size: 20, delay: 0.02 },
  { dx: 22, dy: -250, spin: 44, dur: 1.9, size: 15, delay: 0.07 },
  { dx: 64, dy: -225, spin: -36, dur: 1.7, size: 18, delay: 0.03 },
  { dx: 96, dy: -195, spin: 52, dur: 1.8, size: 14, delay: 0.08 },
  { dx: -38, dy: -175, spin: 28, dur: 1.55, size: 12, delay: 0.09 },
  { dx: 40, dy: -180, spin: -30, dur: 1.6, size: 13, delay: 0.06 },
  { dx: 0, dy: -210, spin: 18, dur: 1.5, size: 16, delay: 0.04 },
  { dx: -72, dy: -155, spin: -55, dur: 1.7, size: 13, delay: 0.1 },
  { dx: 74, dy: -150, spin: 48, dur: 1.65, size: 12, delay: 0.11 },
  { dx: -8, dy: -290, spin: -15, dur: 2.0, size: 14, delay: 0.06 },
];

export function FloatingHearts({ bursts, onDone }: FloatingHeartsProps) {
  useEffect(() => {
    if (bursts.length === 0) return;
    const latest = bursts[bursts.length - 1];
    const timer = window.setTimeout(() => {
      onDone(latest.id);
    }, 2200);
    return () => window.clearTimeout(timer);
  }, [bursts, onDone]);

  if (bursts.length === 0) return null;

  return (
    <div
      className="fixed inset-0 pointer-events-none z-50 overflow-hidden"
      aria-hidden="true"
    >
      {bursts.map((burst) =>
        PETAL_OFFSETS.slice(0, burst.count ?? 12).map((p, idx) => {
          const style: CSSProperties = {
            left: `${burst.x}px`,
            top: `${burst.y}px`,
            ['--drift-x' as string]: `${p.dx}px`,
            ['--drift-y' as string]: `${p.dy}px`,
            ['--spin' as string]: `${p.spin}deg`,
            ['--duration' as string]: `${p.dur}s`,
            animationDelay: `${p.delay}s`,
            color: idx % 3 === 0 ? 'var(--accent)' : idx % 3 === 1 ? '#E07A8E' : '#F2B8C3',
          };
          return (
            <span
              key={`${burst.id}-${idx}`}
              className="absolute animate-float-petal will-change-transform"
              style={style}
            >
              <svg
                width={p.size}
                height={p.size}
                viewBox="0 0 24 24"
                fill="currentColor"
              >
                <path d="M12 21.35l-1.45-1.32C5.4 15.36 2 12.28 2 8.5 2 5.42 4.42 3 7.5 3c1.74 0 3.41.81 4.5 2.09C13.09 3.81 14.76 3 16.5 3 19.58 3 22 5.42 22 8.5c0 3.78-3.4 6.86-8.55 11.54L12 21.35z" />
              </svg>
            </span>
          );
        }),
      )}
    </div>
  );
}
