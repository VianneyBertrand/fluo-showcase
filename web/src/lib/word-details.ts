// What the data files say about a word (data/, built by scripts/build_*.py). The names are those of the files.

export interface Related {
  syn?: string[];
  ant?: string[];
}

/** One line per nature in which the word is common: « nom  prise, compréhension ». */
export interface Nature extends Related {
  nature: string;
  fr: string;
  sense?: string;
}

export interface Sense {
  fr: string;
  sense?: string;
}

/** `at`: where the word sits in the sentence. `meaning`: the French sense the sentence belongs to. */
export interface Example {
  en: string;
  fr?: string;
  at?: number[];
  source?: string;
  meaning?: string;
}

/** The forms a learner cannot guess: ["Passé et participe", ["wept"]]. */
export type Form = [label: string, words: string[]];

export interface WordDetails {
  word: string;
  ipa?: string;
  rank?: number;
  /** Much rarer in speech than in writing. */
  written?: boolean;
  natures?: Nature[];
  senses?: Sense[];
  synonyms?: Related & { other?: (Related & { fr: string })[] };
  forms?: Record<string, Form[]>;
  examples?: Example[];
}
