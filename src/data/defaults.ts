import { MonthsaryData, ThemeOption } from '../types/note';
import { DEFAULT_LETTER_ID, sanitizeLetterId } from '../lib/firebase';

export const THEME_OPTIONS: ThemeOption[] = [
  { id: 'roseberry', name: 'Roseberry', swatch: '#A6344B' },
  { id: 'berry', name: 'Berry Wine', swatch: '#7A2742' },
  { id: 'sage', name: 'Sage Meadow', swatch: '#3C6655' },
  { id: 'dusk', name: 'Sky Dusk', swatch: '#39547D' },
];

export const DEFAULT_NOTE: MonthsaryData = {
  letterId: DEFAULT_LETTER_ID,
  notifyEmail: '',
  herName: 'Alieya',
  hisName: 'Aton',
  startDate: '2026-01-30',
  monthOverride: '11th Monthsary',
  bookTitle: 'Happy 11th Monthsary, mahal ko',
  chapterCaption: 'Eleven months of love, laughter, and choosing each other.',
  letterSalutation: 'Mahal ko,',
  letterBody: [
    "Can you believe it's been 11 months with you, my love? Months filled with so much love, laughter, patience, effort, and even disagreements — and all of it has been worth it, mahal.",
    "If you ever thought I regretted meeting you, or because of the things I said — no. Ikaw ang pinakamahalagang taong nakilala ko. Sa mga nasabi ko noon, I'm really sorry po. Maybe I said them out of anger, pero deep inside I know how very, very grateful I am to have you in my life. Without you, my life would be a mess. You bring so much color into my life, mahal.",
    "I'm wishing for us to make more memories next year. Even when distance gets in the way, we will always find a way. Next time, magkasama na tayo, baby — hindi na po tayo magwoworry about the time. I want to live that life with only you, and spend more time with you in the future.",
    'Mahal na mahal kita, mahal ko. Super miss na po namin ikaw, kimchi pot :))',
  ].join('\n\n'),
  letterClosing: 'Forever yours,',
  letterPostscript: '',
  theme: 'roseberry',
  showEnvelopeOnShare: true,
};

export function getOrdinal(n: number): string {
  const s = ['th', 'st', 'nd', 'rd'];
  const v = n % 100;
  return n + (s[(v - 20) % 10] || s[v] || s[0]);
}

export function toRoman(num: number): string {
  if (!Number.isFinite(num) || num <= 0 || num > 3999) return String(num);
  const pairs: Array<[number, string]> = [
    [1000, 'M'],
    [900, 'CM'],
    [500, 'D'],
    [400, 'CD'],
    [100, 'C'],
    [90, 'XC'],
    [50, 'L'],
    [40, 'XL'],
    [10, 'X'],
    [9, 'IX'],
    [5, 'V'],
    [4, 'IV'],
    [1, 'I'],
  ];
  let n = Math.floor(num);
  let out = '';
  for (const [val, sym] of pairs) {
    while (n >= val) {
      out += sym;
      n -= val;
    }
  }
  return out;
}

export function computeElapsed(startDateStr: string, now: Date) {
  const parsed = new Date(`${startDateStr}T00:00:00`);
  if (Number.isNaN(parsed.getTime())) {
    return { days: 0, hours: 0, minutes: 0, seconds: 0, months: 1 };
  }
  const diffMs = Math.max(0, now.getTime() - parsed.getTime());
  const totalSeconds = Math.floor(diffMs / 1000);
  const days = Math.floor(totalSeconds / 86400);
  const hours = Math.floor((totalSeconds % 86400) / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const seconds = totalSeconds % 60;

  let months =
    (now.getFullYear() - parsed.getFullYear()) * 12 +
    (now.getMonth() - parsed.getMonth());
  if (now.getDate() < parsed.getDate()) {
    months -= 1;
  }
  months = Math.max(1, months);

  return { days, hours, minutes, seconds, months };
}

export function formatPrettyDate(dateStr: string): string {
  const d = new Date(`${dateStr}T00:00:00`);
  if (Number.isNaN(d.getTime())) return dateStr;
  return d.toLocaleDateString('en-US', {
    month: 'long',
    day: 'numeric',
    year: 'numeric',
  });
}

function toBase64Url(str: string): string {
  const bytes = new TextEncoder().encode(str);
  let binary = '';
  for (let i = 0; i < bytes.length; i += 1) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

function fromBase64Url(base64url: string): string {
  const padded = base64url.replace(/-/g, '+').replace(/_/g, '/');
  const padLen = (4 - (padded.length % 4)) % 4;
  const binary = atob(padded + '='.repeat(padLen));
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i += 1) {
    bytes[i] = binary.charCodeAt(i);
  }
  return new TextDecoder().decode(bytes);
}

export function encodeNoteToHash(data: MonthsaryData): string {
  const compact = {
    id: sanitizeLetterId(data.letterId),
    em: data.notifyEmail.trim(),
    h: data.herName,
    s: data.hisName,
    d: data.startDate,
    mo: data.monthOverride,
    bt: data.bookTitle,
    cc: data.chapterCaption,
    ls: data.letterSalutation,
    lb: data.letterBody,
    lc: data.letterClosing,
    ps: data.letterPostscript,
    t: data.theme,
    e: data.showEnvelopeOnShare ? 1 : 0,
  };
  return `#l=${toBase64Url(JSON.stringify(compact))}`;
}

export function decodeNoteFromHash(hash: string): MonthsaryData | null {
  if (!hash || (!hash.startsWith('#l=') && !hash.startsWith('#s='))) return null;
  try {
    const raw = fromBase64Url(hash.slice(3));
    const c = JSON.parse(raw);
    if (!c || typeof c !== 'object') return null;

    return {
      letterId:
        typeof c.id === 'string' && c.id.trim()
          ? sanitizeLetterId(c.id)
          : DEFAULT_LETTER_ID,
      notifyEmail: typeof c.em === 'string' ? c.em.trim() : '',
      herName: typeof c.h === 'string' && c.h.trim() ? c.h : DEFAULT_NOTE.herName,
      hisName: typeof c.s === 'string' && c.s.trim() ? c.s : DEFAULT_NOTE.hisName,
      startDate: typeof c.d === 'string' && c.d ? c.d : DEFAULT_NOTE.startDate,
      monthOverride: typeof c.mo === 'string' ? c.mo : '',
      bookTitle:
        typeof c.bt === 'string' && c.bt.trim()
          ? c.bt
          : typeof c.hl === 'string' && c.hl.trim()
            ? c.hl
            : DEFAULT_NOTE.bookTitle,
      chapterCaption:
        typeof c.cc === 'string'
          ? c.cc
          : typeof c.ld === 'string'
            ? c.ld
            : DEFAULT_NOTE.chapterCaption,
      letterSalutation:
        typeof c.ls === 'string' ? c.ls : DEFAULT_NOTE.letterSalutation,
      letterBody: typeof c.lb === 'string' ? c.lb : DEFAULT_NOTE.letterBody,
      letterClosing: typeof c.lc === 'string' ? c.lc : DEFAULT_NOTE.letterClosing,
      letterPostscript:
        typeof c.ps === 'string' ? c.ps : DEFAULT_NOTE.letterPostscript,
      theme: ['roseberry', 'berry', 'sage', 'dusk'].includes(c.t)
        ? c.t
        : DEFAULT_NOTE.theme,
      showEnvelopeOnShare: c.e !== 0,
    };
  } catch {
    return null;
  }
}

export function buildShareUrl(data: MonthsaryData): string {
  const base = `${window.location.origin}${window.location.pathname}`;
  const isDefault =
    data.letterId === DEFAULT_NOTE.letterId &&
    data.notifyEmail === DEFAULT_NOTE.notifyEmail &&
    data.herName === DEFAULT_NOTE.herName &&
    data.hisName === DEFAULT_NOTE.hisName &&
    data.startDate === DEFAULT_NOTE.startDate &&
    data.monthOverride === DEFAULT_NOTE.monthOverride &&
    data.bookTitle === DEFAULT_NOTE.bookTitle &&
    data.chapterCaption === DEFAULT_NOTE.chapterCaption &&
    data.letterSalutation === DEFAULT_NOTE.letterSalutation &&
    data.letterBody === DEFAULT_NOTE.letterBody &&
    data.letterClosing === DEFAULT_NOTE.letterClosing &&
    data.letterPostscript === DEFAULT_NOTE.letterPostscript &&
    data.theme === DEFAULT_NOTE.theme &&
    data.showEnvelopeOnShare === DEFAULT_NOTE.showEnvelopeOnShare;

  return isDefault ? base : `${base}${encodeNoteToHash(data)}`;
}
