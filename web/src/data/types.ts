// The shapes of lib/ and data/, as the interface uses them. lib/ stays JavaScript: these name what it gives back.

export type ListId = 'nation' | 'subtitles';

export interface Word {
  word: string;
  band: number;
  rank?: number;
}

export interface Answer {
  status: 'known' | 'unknown' | 'learned';
  at: string;
}

export interface Sheet {
  words: Record<string, Answer>;
}

/** The last result of a set of a level test (lib/levels.js). */
export interface LevelResult {
  score: number;
  total: number;
  at: string;
  missed: string[];
}

export interface LevelRun {
  answers: Record<string, number>;
  at: string;
}

export interface Progress {
  lists: Record<ListId, Sheet>;
  phrases: Sheet;
  levels?: Record<string, LevelResult>;
  levelRuns?: Record<string, LevelRun>;
}

export interface Phrase {
  id: string;
  en: string;
  fr: string;
  act?: string;
  frame?: string;
  register?: string;
}

export interface Library {
  families: unknown[];
  acts: unknown[];
  situations: unknown[];
  phrases: Phrase[];
  frames?: unknown[];
}

export interface Store {
  mode: 'demo' | 'visitor' | 'account';
  demo: boolean;
  load: () => Promise<{ status: 'ok'; progress: Progress } | { status: 'signed-out' } | { status: 'error'; message: string }>;
  save: (progress: Progress) => Promise<{ ok: true } | { ok: false; status: number }>;
}
