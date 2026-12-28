// The steps of a round, as lib/learn.js and lib/learn-phrase.js build them.

export interface Sentence {
  en: string;
  fr?: string;
  at: [number, number];
  form: string;
}

export interface StepPhrase {
  en: string;
  fr: string;
}

export interface Step {
  kind: 'read' | 'meaning' | 'reverse' | 'pick' | 'type' | 'listen' | 'intention' | 'order' | 'hole';
  /** Absent for a word. */
  of?: 'phrase';
  word: string;
  attempt: number;
  meaning?: string | null;
  sentence?: Sentence | null;
  sentences?: Sentence[];
  options?: string[];
  answer?: number;
  accept?: string[];
  phrase: StepPhrase;
  hole: { at: [number, number]; form: string };
  tiles?: string[];
  act?: string;
  frame?: string;
  register?: string;
  serves?: string[];
}

export interface Answered {
  value: string | number;
  correct: boolean;
}

export interface Tunnel {
  subject: string;
  round: number;
  steps: Step[];
  index: number;
  answered: Answered | null;
  mistakes: number;
  done: boolean;
}
