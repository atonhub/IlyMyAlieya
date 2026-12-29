export type ThemeId = 'roseberry' | 'berry' | 'sage' | 'dusk';

export interface MonthsaryData {
  letterId: string;
  notifyEmail: string;
  herName: string;
  hisName: string;
  startDate: string; // YYYY-MM-DD
  monthOverride: string; // optional manual label, empty = auto-calculated
  bookTitle: string;
  chapterCaption: string;
  letterSalutation: string;
  letterBody: string; // paragraphs separated by blank lines
  letterClosing: string;
  letterPostscript: string;
  theme: ThemeId;
  showEnvelopeOnShare: boolean;
}

export interface ThemeOption {
  id: ThemeId;
  name: string;
  swatch: string;
}
