// The public demo (decision of 27/11/2026): fluo.day/?demo opens the app without a password, on
// made-up answers, so that a visitor of the portfolio can try it. What the visitor answers stays in their browser:
// nothing is sent, nothing touches the owner's answers. The made-up answers are always the same, so every visitor
// arrives on the same screens.
import { BANDS, STATUS, emptyProgress, bandOrder, pagesOf, setStatus } from './vocab.js';
import { listPhrases } from './phrases.js';
import { seeded } from './learn.js';

export const DEMO_AT = '2026-11-20T09:00:00.000Z';

// How far the made-up reader went in each list: pages read in each band, and the share of their words left unknown.
// Nation: the two first bands read, the third under way. Subtitles: the first band under way. Phrases: the first
// page of the first situation read.
export const DEMO_PLAN = {
  nation: [
    { band: 1, pages: 10, unknown: 0.03 },
    { band: 2, pages: 10, unknown: 0.06 },
    { band: 3, pages: 4, unknown: 0.1 },
  ],
  subtitles: [{ band: 1, pages: 3, unknown: 0.02 }],
  learnedPerBand: 2,
  phrases: { situation: 'meeting', read: 20, unknown: 4 },
};

const answer = (sheet, word, status) => setStatus(sheet, word, status, DEMO_AT);

// The answers of the demo, made from the word lists ({ nation: words, subtitles: words }) and the phrase library.
export function demoProgress(lists, library, plan = DEMO_PLAN) {
  let progress = emptyProgress();
  for (const list of Object.keys(lists)) {
    let sheet = progress.lists[list];
    for (const { band, pages, unknown } of plan[list] ?? []) {
      if (!BANDS.includes(band)) continue;
      const random = seeded(`demo/${list}/${band}`);
      const read = pagesOf(bandOrder(lists[list], band)).slice(0, pages).flat();
      let learned = 0;
      for (const word of read) {
        const gap = random() < unknown;
        // The first gaps of a band were learned since: the review is under way too.
        const status = gap && learned < plan.learnedPerBand ? (learned++, STATUS.LEARNED) : gap ? STATUS.UNKNOWN : STATUS.KNOWN;
        sheet = answer(sheet, word, status);
      }
    }
    progress = { ...progress, lists: { ...progress.lists, [list]: sheet } };
  }
  const { situation, read, unknown } = plan.phrases;
  const phrases = listPhrases(library, 'situation', situation).slice(0, read);
  const random = seeded(`demo/phrases/${situation}`);
  const order = phrases.map((p) => p.id);
  for (let i = order.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [order[i], order[j]] = [order[j], order[i]];
  }
  const gaps = new Set(order.slice(0, unknown));
  progress = { ...progress, phrases: phrases.reduce((sheet, p) => answer(sheet, p.id, gaps.has(p.id) ? STATUS.UNKNOWN : STATUS.KNOWN), progress.phrases) };
  return progress;
}

// Whether the address asks for the demo: ?demo, whatever follows it.
export const isDemo = (search) => new URLSearchParams(search).has('demo');
