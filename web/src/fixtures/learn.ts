import type { Step } from '@/learn/types';

const SENTENCE = { en: 'I am afraid of spiders.', fr: "J'ai peur des araignées.", at: [5, 11] as [number, number], form: 'afraid' };
const PHRASE = { en: 'Yeah, exactly.', fr: 'Oui, exactement.' };

/** Steps as lib/learn.js and lib/learn-phrase.js build them, to show each component on its own. */
export const wordStep = (kind: Step['kind']): Step => ({
  kind,
  word: 'afraid',
  attempt: 0,
  meaning: 'qui a peur',
  sentence: SENTENCE,
  sentences: [SENTENCE],
  options: ['qui a peur', 'réveillé', 'absent', 'seul'],
  answer: 0,
  phrase: PHRASE,
  hole: { at: [6, 13], form: 'exactly' },
});

export const phraseStep = (kind: Step['kind'], tiles?: string[]): Step => ({ ...wordStep(kind), of: 'phrase', options: ['Yeah, exactly.', 'Not at all.', 'I see your point.', 'Sorry to interrupt.'], tiles });
