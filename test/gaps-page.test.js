import { test, afterEach } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { BANDS, LISTS, STATUS, emptySheet, bandOrder, pagesOf, validatePage, setStatus, gaps } from '../lib/vocab.js';
import { listOrder, phraseGaps } from '../lib/phrases.js';
import { gapCounts, learnedCounts } from '../lib/dashboard.js';
import { gapsHeadline } from '../lib/gaps-page.js';
import { parseRoute } from '../lib/route.js';
import { setLang } from '../lib/i18n.js';

const read = (file) => JSON.parse(readFileSync(new URL(`../data/${file}`, import.meta.url)));
const WORDS = { nation: read('words.json'), subtitles: read('subtitles-words.json') };
const LIBRARY = read('phrases.json');
const NOW = '2026-11-27T10:00:00.000Z';

afterEach(() => setLang('fr'));

// A reader at work: page after page of a word list and of the phrase situations, a few gaps left on each page, then
// some of them learned and some of those sent back to review. Every step is a state of the Lacunes screen.
function* states(list) {
  let sheet = emptySheet();
  let phrases = emptySheet();
  yield { sheet, phrases };
  const phrasePages = LIBRARY.situations.flatMap((s) => pagesOf(listOrder(LIBRARY, 'situation', s.id)));
  let step = 0;
  for (const band of BANDS.slice(0, 4)) {
    for (const page of pagesOf(bandOrder(WORDS[list], band))) {
      sheet = validatePage(sheet, page, page.slice(0, 5), NOW);
      if (step % 2 === 0) sheet = setStatus(sheet, page[0], STATUS.LEARNED, NOW);
      if (step % 5 === 0) sheet = setStatus(sheet, page[1], STATUS.LEARNED, NOW);
      const phrasePage = phrasePages[step % phrasePages.length];
      phrases = validatePage(phrases, phrasePage, phrasePage.slice(0, 2), NOW);
      if (step % 3 === 0) phrases = setStatus(phrases, phrasePage[0], STATUS.LEARNED, NOW);
      // A word learned is sent back to review now and then: it leaves one count for the other.
      if (step % 7 === 0) sheet = setStatus(sheet, page[0], STATUS.UNKNOWN, NOW);
      step++;
      if (step % 3 === 0) yield { sheet, phrases };
    }
  }
  yield { sheet, phrases };
}

// Decision of 27/11/2026: the Lacunes screen opens on what is left to review and what was learned since.
test('the head of the Lacunes screen counts what is left as the sidebar does, and what was learned as its closed blocks list it', () => {
  let checked = 0;
  for (const list of LISTS) {
    for (const { sheet, phrases } of states(list)) {
      const input = { words: WORDS[list], sheet, library: LIBRARY, phrases };
      const left = gapCounts(input);
      const done = learnedCounts(input);
      // The two closed blocks of the screen: « Appris » under the words, « Apprises » under the phrases.
      assert.equal(done.words, gaps(WORDS[list], sheet, STATUS.LEARNED).length);
      assert.equal(done.phrases, phraseGaps(LIBRARY, phrases, STATUS.LEARNED).length);
      assert.equal(done.total, done.words + done.phrases);
      // Nothing is counted twice: a word or a phrase is either left to review or learned.
      const all = new Set([...gaps(WORDS[list], sheet), ...gaps(WORDS[list], sheet, STATUS.LEARNED)].map((w) => w.word));
      assert.equal(all.size, left.words + done.words);
      const head = gapsHeadline({ total: left.total, learned: done.total });
      assert.equal(head.count, left.total ? left.total.toLocaleString('fr-FR') : null);
      assert.equal(head.rest, done.total ? `${done.total.toLocaleString('fr-FR')} appris depuis.` : null);
      checked++;
    }
  }
  assert.ok(checked > 20);
});

test('answers to words or phrases that are in no list are never learned', () => {
  const sheet = setStatus(emptySheet(), 'not-a-word-of-the-list', STATUS.LEARNED, NOW);
  const phrases = setStatus(emptySheet(), 'ghost', STATUS.LEARNED, NOW);
  assert.deepEqual(learnedCounts({ words: WORDS.nation, sheet, library: LIBRARY, phrases }), { words: 0, phrases: 0, total: 0 });
});

test('the head of the Lacunes screen in words: nothing left, nothing learned, one, several', () => {
  const text = (input) => {
    const head = gapsHeadline(input);
    return [head.count, head.lead, head.rest].filter(Boolean).join(' ');
  };
  assert.equal(text({ total: 0, learned: 0 }), 'Rien à revoir.');
  assert.equal(text({ total: 0, learned: 12 }), 'Rien à revoir. 12 appris depuis.');
  assert.equal(text({ total: 138, learned: 0 }), '138 à revoir.');
  assert.equal(text({ total: 138, learned: 6 }), '138 à revoir. 6 appris depuis.');
  assert.equal(text({ total: 1, learned: 1 }), '1 à revoir. 1 appris depuis.');
  assert.equal(text({ total: 1234, learned: 0 }), `${(1234).toLocaleString('fr-FR')} à revoir.`);
  // Only the figure is highlighted: it is the first part, alone.
  assert.equal(gapsHeadline({ total: 138, learned: 6 }).count, '138');
  setLang('en');
  assert.equal(text({ total: 138, learned: 6 }), '138 to review. 6 learned since.');
  assert.equal(text({ total: 0, learned: 0 }), 'Nothing to review.');
});
