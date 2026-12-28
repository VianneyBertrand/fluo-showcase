import { emptyProgress, setStatus, sheetOf, withPhraseSheet, withSheet } from '../../../lib/vocab.js';
import type { AppData } from '@/data/load';
import type { Library, Progress, Sheet, Store, Word } from '@/data/types';
import gaps from './gaps.json';

const AT = '2026-12-27T09:00:00.000Z';

/** No answer yet, then one phrase highlighted: what the tests of the saving send around. */
export const nothing = emptyProgress() as unknown as Progress;
export const answered = (id: string) => withPhraseSheet(nothing, setStatus(nothing.phrases, id, 'unknown', AT)) as Progress;

/** Two words and a phrase to review, one word learned: real words of data/ (test/web-fixtures.test.js). */
export function gapsData({ mode = 'demo', save }: { mode?: Store['mode']; save?: Store['save'] } = {}): AppData {
  const words = gaps.words as Word[];
  let progress = emptyProgress() as unknown as Progress;
  let sheet = sheetOf(progress, 'nation') as Sheet;
  for (const [word, status] of [['afraid', 'unknown'], ['awake', 'unknown'], ['absence', 'learned']] as const) sheet = setStatus(sheet, word, status, AT) as Sheet;
  progress = withSheet(progress, 'nation', sheet) as Progress;
  progress = withPhraseSheet(progress, setStatus(progress.phrases, 'p0004', 'unknown', AT)) as Progress;
  return {
    store: { mode, demo: mode === 'demo', load: async () => ({ status: 'ok', progress }), save: save ?? (async () => ({ ok: true })) },
    progress,
    account: mode === 'account' ? { id: 'ada', email: 'ada@example.com' } : null,
    words: { nation: words, subtitles: [] },
    library: gaps.library as Library,
    labels: null,
  };
}
