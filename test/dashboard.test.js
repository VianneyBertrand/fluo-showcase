import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { BANDS, STATUS, emptySheet, bandOrder, pagesOf, validatePage, bandStats, setStatus, gaps } from '../lib/vocab.js';
import { standing } from '../lib/milestones.js';
import { phraseGaps } from '../lib/phrases.js';
import { gapCounts, sweepProgress, level, phraseProgress, topGaps } from '../lib/dashboard.js';
import { LIB } from './fixtures/phrases.js';

const words = JSON.parse(readFileSync(new URL('../data/words.json', import.meta.url)));
const NOW = '2026-11-26T10:00:00.000Z';

// A sweep of Nation's list, page after page, the first `unknownPerPage` words of each page left unknown: every step
// of it is a state the dashboard can be in.
function* sweep(unknownPerPage) {
  let sheet = emptySheet();
  yield sheet;
  for (const band of BANDS) {
    for (const page of pagesOf(bandOrder(words, band))) {
      sheet = validatePage(sheet, page, page.slice(0, unknownPerPage), NOW);
      yield sheet;
    }
  }
}

// Decision of 26/11/2026: the badge of the sidebar, the dashboard and the Lacunes screen show one figure, the gaps
// of the chosen word list plus the phrase gaps.
test('the gaps to review are counted once: the words of the list plus the phrases, whatever was answered', () => {
  const phraseSheets = [
    emptySheet(),
    setStatus(emptySheet(), 'p1', STATUS.UNKNOWN, NOW),
    setStatus(setStatus(setStatus(emptySheet(), 'p1', STATUS.UNKNOWN, NOW), 'p4', STATUS.UNKNOWN, NOW), 'p2', STATUS.LEARNED, NOW),
    setStatus(emptySheet(), 'not-a-phrase', STATUS.UNKNOWN, NOW),
  ];
  let step = 0;
  for (const sheet of sweep(3)) {
    if (step++ % 9) continue;
    for (const phrases of phraseSheets) {
      const counts = gapCounts({ words, sheet, library: LIB, phrases });
      assert.equal(counts.words, gaps(words, sheet).length);
      assert.equal(counts.phrases, phraseGaps(LIB, phrases).length);
      assert.equal(counts.total, counts.words + counts.phrases);
    }
  }
  assert.deepEqual(gapCounts({ words, sheet: emptySheet(), library: LIB, phrases: phraseSheets[2] }), { words: 0, phrases: 2, total: 2 });
});

test('a word learned or known again leaves the count; an answer to an unknown phrase id never enters it', () => {
  const page = pagesOf(bandOrder(words, 1))[0];
  let sheet = validatePage(emptySheet(), page, page.slice(0, 2), NOW);
  assert.equal(gapCounts({ words, sheet, library: LIB, phrases: emptySheet() }).total, 2);
  sheet = setStatus(sheet, page[0], STATUS.LEARNED, NOW);
  assert.equal(gapCounts({ words, sheet, library: LIB, phrases: emptySheet() }).total, 1);
  assert.equal(gapCounts({ words, sheet, library: LIB, phrases: setStatus(emptySheet(), 'ghost', STATUS.UNKNOWN, NOW) }).total, 1);
});

test('the progress of a sweep: seen never passes the total, and it resumes at the first band with words left', () => {
  let before = -1;
  for (const sheet of sweep(1)) {
    const stats = bandStats(words, sheet);
    const progress = sweepProgress(stats);
    assert.equal(progress.total, words.length);
    assert.ok(progress.seen > before && progress.seen <= progress.total);
    before = progress.seen;
    assert.equal(progress.started, progress.seen > 0);
    assert.equal(progress.finished, progress.seen === progress.total);
    if (!progress.finished) assert.ok(stats[progress.band - 1].seen < stats[progress.band - 1].total);
  }
  assert.equal(before, words.length);
});

// Decision of 26/11/2026: a milestone is reached when the estimate of known families covers every family up to its
// band; the next one is the band after, and what is missing is the distance to it.
test('the level at every step of a sweep: milestones reached, the next one and what is missing agree with the estimate', () => {
  assert.equal(level(bandStats(words, emptySheet())), null);
  for (const unknownPerPage of [0, 5, 40]) {
    for (const sheet of sweep(unknownPerPage)) {
      const stats = bandStats(words, sheet);
      const where = standing(stats);
      const at = level(stats);
      if (!where) {
        assert.equal(at, null);
        continue;
      }
      assert.equal(at.known, where.known);
      const cumulative = (band) => stats.filter((s) => s.band <= band).reduce((sum, s) => sum + s.total, 0);
      assert.ok(at.reached >= 0 && at.reached <= BANDS.length);
      if (at.reached > 0) assert.ok(at.known >= cumulative(at.reached), 'a reached milestone is covered');
      if (at.next === null) {
        assert.equal(at.reached, BANDS.length);
        assert.equal(at.missing, 0);
      } else {
        assert.equal(at.next, at.reached + 1);
        assert.equal(at.nextAt, cumulative(at.next));
        assert.ok(at.missing > 0 && at.missing === at.nextAt - at.known, 'the next milestone is not covered yet');
      }
    }
  }
});

test('a perfect sweep reaches every milestone; with gaps the estimate falls short of the bands swept', () => {
  let perfect;
  for (perfect of sweep(0));
  assert.deepEqual(level(bandStats(words, perfect)), { known: words.length, reached: 10, next: null, nextAt: null, missing: 0 });
  let flawed;
  for (flawed of sweep(10));
  const at = level(bandStats(words, flawed));
  // A tenth of every page unknown: about 9 000 families known out of 10 000, so the last milestones stay out of reach.
  assert.ok(at.known > 8900 && at.known < 9100);
  assert.ok(at.reached >= 8 && at.reached < 10);
  assert.equal(at.next, at.reached + 1);
  assert.ok(at.missing > 0);
});

test('the phrases count each phrase once and go on at the first situation with a phrase left, then the first family', () => {
  assert.deepEqual(phraseProgress(LIB, emptySheet()), { seen: 0, total: 5, started: false, finished: false, next: { kind: 'situation', id: 'meeting', label: 'In a meeting' } });
  const answer = (ids) => ids.reduce((sheet, id) => setStatus(sheet, id, STATUS.KNOWN, NOW), emptySheet());
  // p2 serves both situations: answered once, it counts once.
  assert.equal(phraseProgress(LIB, answer(['p2'])).seen, 1);
  assert.deepEqual(phraseProgress(LIB, answer(['p1', 'p2', 'p3'])).next, { kind: 'family', id: 'react', label: 'React' });
  assert.deepEqual(phraseProgress(LIB, answer(['p1', 'p2', 'p3', 'p5'])).next, { kind: 'family', id: 'ask', label: 'Ask' });
  const all = phraseProgress(LIB, answer(['p1', 'p2', 'p3', 'p4', 'p5']));
  assert.deepEqual(all, { seen: 5, total: 5, started: true, finished: true, next: null });
  assert.equal(phraseProgress(LIB, setStatus(emptySheet(), 'ghost', STATUS.KNOWN, NOW)).seen, 0);
  assert.deepEqual(phraseProgress({ families: [], acts: [], situations: [], phrases: [] }, emptySheet()), { seen: 0, total: 0, started: false, finished: false, next: null });
});

test('the first gaps are the first of the list, in its order, and never more than asked', () => {
  const page = pagesOf(bandOrder(words, 2))[0];
  const sheet = validatePage(emptySheet(), page, page.slice(0, 12), NOW);
  const all = gaps(words, sheet).map((w) => w.word);
  for (const count of [0, 1, 8, 12, 50]) assert.deepEqual(topGaps(words, sheet, count), all.slice(0, count));
});
