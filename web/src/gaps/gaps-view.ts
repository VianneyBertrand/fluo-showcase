import { gapCounts, learnedCounts } from '../../../lib/dashboard.js';
import { phraseGaps } from '../../../lib/phrases.js';
import { BANDS, STATUS, gaps } from '../../../lib/vocab.js';
import type { Library, Phrase, Sheet, Word } from '@/data/types';

export type GapsTab = 'review' | 'learned';

/** What the Gaps screen lists: the words of a tab band by band, then the phrases. */
export function gapsView({ tab, words, sheet, library, phrases }: { tab: GapsTab; words: Word[]; sheet: Sheet; library: Library; phrases: Sheet }) {
  const status = tab === 'learned' ? STATUS.LEARNED : STATUS.UNKNOWN;
  const shown = gaps(words, sheet, status) as Word[];
  const answers = { words, sheet, library, phrases };
  return {
    words: shown,
    bands: (BANDS as number[]).map((band) => ({ band, words: shown.filter((word) => word.band === band) })).filter((group) => group.words.length),
    phrases: phraseGaps(library, phrases, status) as Phrase[],
    toReview: gapCounts(answers).total as number,
    learned: learnedCounts(answers).total as number,
  };
}
