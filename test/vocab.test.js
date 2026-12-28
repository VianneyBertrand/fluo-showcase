import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import {
  BANDS, PAGE_SIZE, STATUS, LISTS, emptySheet, emptyProgress, migrateProgress, sheetOf, withSheet, statusOf, bandOrder, pagesOf, isPageDone, nextPageIndex,
  validatePage, toggleWord, setStatus, bandStats, gaps, isValidProgress, selectionFor, statusAcross, phraseSheet, withPhraseSheet,
  lacksOnlyPhraseSheet,
} from '../lib/vocab.js';

const words = JSON.parse(readFileSync(new URL('../data/words.json', import.meta.url)));
const NOW = '2026-10-21T10:00:00.000Z';

// Every page of every band, with a pseudo-random set of clicked words.
function sweepAll() {
  let progress = emptySheet();
  const clicked = new Set();
  for (const band of BANDS) {
    for (const page of pagesOf(bandOrder(words, band))) {
      const unknown = page.filter((_, i) => (i * 31 + band) % 7 === 0);
      unknown.forEach((w) => clicked.add(w));
      progress = validatePage(progress, page, unknown, NOW);
    }
  }
  return { progress, clicked };
}

test('the list holds 9 998 unique headwords across the 10 bands', () => {
  assert.equal(words.length, 9998);
  assert.equal(new Set(words.map((w) => w.word)).size, words.length);
  for (const band of BANDS) {
    const size = words.filter((w) => w.band === band).length;
    assert.ok(size >= 998 && size <= 1000, `band ${band} has ${size} words`);
  }
});

test('each band order is a fixed shuffle of exactly that band', () => {
  for (const band of BANDS) {
    const order = bandOrder(words, band);
    const expected = words.filter((w) => w.band === band).map((w) => w.word);
    assert.deepEqual([...order].sort(), [...expected].sort());
    assert.deepEqual(bandOrder(words, band), order, `band ${band} order changes between calls`);
    assert.notDeepEqual(order, expected, `band ${band} is still alphabetical`);
  }
});

test('the pages of a band cover every word once, 100 per page: a band of 1000 in 10 pages', () => {
  assert.equal(PAGE_SIZE, 100);
  for (const band of BANDS) {
    const order = bandOrder(words, band);
    const pages = pagesOf(order);
    assert.deepEqual(pages.flat(), order);
    assert.ok(pages.every((p) => p.length > 0 && p.length <= PAGE_SIZE));
    assert.equal(pages.length, Math.ceil(order.length / 100), `band ${band}`);
  }
});

test('answers given on 50-word pages: every two old pages make one 100-word page done', () => {
  for (const band of BANDS) {
    const order = bandOrder(words, band);
    for (let done = 0; done <= 6; done += 2) {
      let sheet = emptySheet();
      for (const old of pagesOf(order, 50).slice(0, done)) sheet = validatePage(sheet, old, [old[0]], NOW);
      const pages = pagesOf(order);
      assert.equal(nextPageIndex(sheet, pages), done / 2, `band ${band}, ${done} old pages`);
      assert.ok(pages.slice(0, done / 2).every((p) => isPageDone(sheet, p)));
    }
  }
});

test('validating a page: clicked words are gaps, all the others are known', () => {
  const { progress, clicked } = sweepAll();
  for (const w of words) {
    assert.equal(statusOf(progress, w.word), clicked.has(w.word) ? STATUS.UNKNOWN : STATUS.KNOWN, w.word);
  }
});

test('band counts always add up to the band size, at every step of a full sweep', () => {
  let progress = emptySheet();
  for (const band of BANDS) {
    for (const page of pagesOf(bandOrder(words, band))) {
      progress = validatePage(progress, page, page.slice(0, 3), NOW);
      for (const s of bandStats(words, progress)) {
        assert.equal(s.seen, s.known + s.unknown + s.learned);
        assert.ok(s.seen <= s.total);
      }
    }
  }
  assert.ok(bandStats(words, progress).every((s) => s.seen === s.total));
});

test('the gap list is exactly the unknown words, most frequent band first', () => {
  const { progress, clicked } = sweepAll();
  const list = gaps(words, progress);
  assert.deepEqual(new Set(list.map((w) => w.word)), clicked);
  for (let i = 1; i < list.length; i++) assert.ok(list[i - 1].band <= list[i].band);
});

test('a learned word leaves the gap list but does not raise the known-at-first-sight rate', () => {
  const { progress } = sweepAll();
  const [first] = gaps(words, progress);
  const before = bandStats(words, progress)[first.band - 1];
  const after = setStatus(progress, first.word, STATUS.LEARNED, NOW);
  assert.ok(!gaps(words, after).some((w) => w.word === first.word));
  assert.ok(gaps(words, after, STATUS.LEARNED).some((w) => w.word === first.word));
  assert.equal(bandStats(words, after)[first.band - 1].knownRate, before.knownRate);
});

test('re-validating a page keeps learned words learned unless they are clicked again', () => {
  const page = pagesOf(bandOrder(words, 4))[0];
  let progress = validatePage(emptySheet(), page, [page[0], page[1]], NOW);
  progress = setStatus(progress, page[0], STATUS.LEARNED, NOW);
  progress = setStatus(progress, page[1], STATUS.LEARNED, NOW);
  progress = validatePage(progress, page, [page[1]], NOW);
  assert.equal(statusOf(progress, page[0]), STATUS.LEARNED);
  assert.equal(statusOf(progress, page[1]), STATUS.UNKNOWN);
});

test('clicking a word on a validated page moves it in and out of the gap list', () => {
  const page = pagesOf(bandOrder(words, 2))[0];
  let progress = validatePage(emptySheet(), page, [], NOW);
  progress = toggleWord(progress, page[5], NOW);
  assert.ok(gaps(words, progress).some((w) => w.word === page[5]));
  progress = toggleWord(progress, page[5], NOW);
  assert.equal(gaps(words, progress).length, 0);
});

test('clicking a learned word on a page puts it back in the gap list (forgotten again)', () => {
  const page = pagesOf(bandOrder(words, 3))[0];
  let progress = validatePage(emptySheet(), page, [page[0]], NOW);
  progress = setStatus(progress, page[0], STATUS.LEARNED, NOW);
  progress = toggleWord(progress, page[0], NOW);
  assert.equal(statusOf(progress, page[0]), STATUS.UNKNOWN);
});

test('the next page is the first one not validated, the last one when the band is done', () => {
  const pages = pagesOf(bandOrder(words, 1));
  let progress = emptySheet();
  assert.equal(nextPageIndex(progress, pages), 0);
  progress = validatePage(progress, pages[0], [], NOW);
  assert.ok(isPageDone(progress, pages[0]));
  assert.equal(nextPageIndex(progress, pages), 1);
  for (const page of pages) progress = validatePage(progress, page, [], NOW);
  assert.equal(nextPageIndex(progress, pages), pages.length - 1);
});

test('the server only accepts well-formed progress', () => {
  assert.ok(isValidProgress(emptyProgress()));
  assert.ok(isValidProgress(withSheet(emptyProgress(), 'nation', sweepAll().progress)));
  assert.ok(!isValidProgress(null));
  assert.ok(!isValidProgress({ version: 1, words: {} }), 'version 1 is only read, never written');
  assert.ok(!isValidProgress(withSheet(emptyProgress(), 'subtitles', { words: { cat: { status: 'maybe', at: NOW } } })));
  assert.ok(!isValidProgress({ version: 2, lists: { nation: emptySheet() } }), 'every list needs its sheet');
});

const subtitles = JSON.parse(readFileSync(new URL('../data/subtitles-words.json', import.meta.url)));

test('moving to one sheet per list keeps every Nation answer and starts the subtitle sheet empty', () => {
  const nation = sweepAll().progress;
  const migrated = migrateProgress({ version: 1, words: nation.words });
  assert.deepEqual(sheetOf(migrated, 'nation'), nation);
  assert.deepEqual(sheetOf(migrated, 'subtitles'), emptySheet());
  assert.ok(isValidProgress(migrated));
  assert.deepEqual(migrateProgress(migrated), migrated, 'migrating twice changes nothing');
  assert.deepEqual(migrateProgress(null), emptyProgress());
});

test('an answer in one list never shows in the other (decision of 21/10/2026)', () => {
  const word = 'owe';
  assert.ok(words.some((w) => w.word === word) && subtitles.some((w) => w.word === word));
  let progress = emptyProgress();
  progress = withSheet(progress, 'nation', setStatus(sheetOf(progress, 'nation'), word, STATUS.UNKNOWN, NOW));
  assert.equal(statusOf(sheetOf(progress, 'nation'), word), STATUS.UNKNOWN);
  assert.equal(statusOf(sheetOf(progress, 'subtitles'), word), null);
  assert.equal(gaps(subtitles, sheetOf(progress, 'subtitles')).length, 0);
});

test('the subtitle list ranks 10 000 unique words, most said first, by bands of 1000', () => {
  assert.equal(subtitles.length, 10000);
  assert.equal(new Set(subtitles.map((w) => w.word)).size, subtitles.length);
  subtitles.forEach((w, i) => {
    assert.equal(w.rank, i + 1);
    assert.equal(w.band, Math.floor(i / 1000) + 1);
    if (i > 0) assert.ok(subtitles[i - 1].perMillion >= w.perMillion, `${w.word} is more frequent than the word before it`);
  });
});

test('the subtitle list groups forms under one word and leaves out names and contraction pieces', () => {
  const has = (word) => subtitles.some((w) => w.word === word);
  for (const word of ['go', 'see', 'child', 'I', 'okay', 'gonna']) assert.ok(has(word), word);
  for (const word of ['went', 'gone', 'children', 'don', 'isn', 'll', 't']) assert.ok(!has(word), word);
  assert.ok(subtitles.every((w) => /^[a-z]+$|^I$/.test(w.word)), 'only lowercase words, no names');
});

test('a ranked list keeps its order on the pages, most used word first', () => {
  for (const band of BANDS) {
    const order = bandOrder(subtitles, band);
    assert.deepEqual(order, subtitles.filter((w) => w.band === band).map((w) => w.word));
    assert.deepEqual(pagesOf(order).flat(), order);
  }
  assert.deepEqual(LISTS, ['nation', 'subtitles']);
});

test('a partly answered page keeps its gaps when validated again (list fixed on 21/10/2026)', () => {
  const page = ['alpha', 'beta', 'gamma', 'delta'];
  let sheet = setStatus(emptySheet(), 'alpha', STATUS.UNKNOWN, NOW);
  sheet = setStatus(sheet, 'beta', STATUS.KNOWN, NOW);
  sheet = setStatus(sheet, 'gamma', STATUS.LEARNED, NOW);
  assert.ok(!isPageDone(sheet, page), 'delta is new: the page is open again');
  const selection = selectionFor(sheet, page);
  assert.deepEqual([...selection], ['alpha']);
  const after = validatePage(sheet, page, [...selection], NOW);
  assert.equal(statusOf(after, 'alpha'), STATUS.UNKNOWN, 'the old gap is still a gap');
  assert.equal(statusOf(after, 'beta'), STATUS.KNOWN);
  assert.equal(statusOf(after, 'gamma'), STATUS.LEARNED);
  assert.equal(statusOf(after, 'delta'), STATUS.KNOWN);
});

test('fixed subtitle list: plural nouns with their own meaning stay words of their own', () => {
  const has = (word) => subtitles.some((w) => w.word === word);
  for (const word of ['pants', 'glasses', 'sunglasses', 'cola', 'year', 'child', 'bill', 'god']) assert.ok(has(word), word);
  for (const word of ['years', 'children', 'teeth', 'sunglass', 'pantie', 'mercus', 'cocoum']) assert.ok(!has(word), word);
  const pants = subtitles.find((w) => w.word === 'pants');
  const pant = subtitles.find((w) => w.word === 'pant');
  assert.ok(!pant || pant.rank > pants.rank, 'pants (le pantalon) is far more used than pant (haleter)');
});

// Decision of 15/11/2026: what the reader knows of a word, for the synonyms of a card, looks in both lists;
// a gap in one list is a gap.
test('across the lists, a word is a gap if one list says so, else learned, else known, else not seen', () => {
  const sheetWith = (status) => (status ? setStatus(emptySheet(), 'cry', status, NOW) : emptySheet());
  const least = [STATUS.UNKNOWN, STATUS.LEARNED, STATUS.KNOWN];
  for (const a of [null, ...least]) {
    for (const b of [null, ...least]) {
      const progress = withSheet(withSheet(emptyProgress(), 'nation', sheetWith(a)), 'subtitles', sheetWith(b));
      const expected = least.find((s) => s === a || s === b) ?? null;
      assert.equal(statusAcross(progress, 'cry'), expected, `${a} / ${b}`);
      assert.equal(statusAcross(progress, 'weep'), null);
    }
  }
});

test('a fresh progress has an empty phrase sheet, apart from the word lists', () => {
  const progress = emptyProgress();
  assert.deepEqual(phraseSheet(progress), { words: {} });
  assert.deepEqual(Object.keys(progress.lists), LISTS);
});

test('answers stored before the phrases are read and written back without loss', () => {
  const stored = { version: 2, lists: { nation: { words: { cat: { status: 'known', at: NOW } } }, subtitles: { words: {} } } };
  const read = migrateProgress(stored);
  assert.deepEqual(read.lists, stored.lists);
  assert.deepEqual(phraseSheet(read), { words: {} });
  assert.equal(isValidProgress(read), true);
});

// A tab still running the page from before the phrases sends its words without a phrase sheet. It must neither
// erase the phrase answers nor lose its words: the server keeps the stored phrase sheet (lib/handlers.js), and
// only a body whose ONE defect is the missing sheet gets that treatment.
test('a progress whose only defect is a missing phrase sheet is told apart from a malformed one', () => {
  const { phrases, ...stale } = emptyProgress();
  assert.equal(isValidProgress(stale), false, 'never written as it is');
  assert.equal(lacksOnlyPhraseSheet(stale), true);
  const words = withSheet(emptyProgress(), 'nation', setStatus(emptySheet(), 'cat', STATUS.UNKNOWN, NOW));
  delete words.phrases;
  assert.equal(lacksOnlyPhraseSheet(words), true);
  assert.equal(lacksOnlyPhraseSheet(emptyProgress()), false, 'valid already: nothing to fill in');
  assert.equal(lacksOnlyPhraseSheet({ ...emptyProgress(), phrases: null }), false, 'a phrase key that is there must be valid');
  assert.equal(lacksOnlyPhraseSheet({ ...emptyProgress(), phrases: { words: { p0001: { status: 'maybe', at: NOW } } } }), false);
  assert.equal(lacksOnlyPhraseSheet({ version: 2, lists: { nation: emptySheet() } }), false, 'a word list missing too');
  assert.equal(lacksOnlyPhraseSheet({ ...stale, version: 1 }), false);
  assert.equal(lacksOnlyPhraseSheet(withSheet(stale, 'subtitles', { words: { cat: { status: 'maybe', at: NOW } } })), false);
  for (const value of [null, undefined, 'x', 3, []]) assert.equal(lacksOnlyPhraseSheet(value), false, String(value));
});

test('a phrase answer never counts as a word answer', () => {
  const progress = withPhraseSheet(emptyProgress(), setStatus(emptySheet(), 'p0001', STATUS.UNKNOWN, NOW));
  assert.equal(statusAcross(progress, 'p0001'), null);
});

// What was said only by reading the code: each half of the progress is saved without touching the other.
// Written out by hand, not through withSheet / withPhraseSheet: those are what the tests below check.
const mixed = () => ({
  version: 2,
  lists: { nation: { words: { cat: { status: STATUS.UNKNOWN, at: NOW } } }, subtitles: { words: { dog: { status: STATUS.KNOWN, at: NOW } } } },
  phrases: { words: { p0001: { status: STATUS.UNKNOWN, at: NOW } } },
});

test('saving phrase answers leaves every word sheet untouched', () => {
  const before = mixed();
  const after = withPhraseSheet(before, setStatus(phraseSheet(before), 'p0002', STATUS.KNOWN, NOW));
  assert.deepEqual(after.lists, before.lists);
  assert.equal(after.version, before.version);
  assert.equal(statusOf(phraseSheet(after), 'p0002'), STATUS.KNOWN);
});

test('saving word answers leaves the phrase sheet untouched', () => {
  const before = mixed();
  for (const list of LISTS) {
    const after = withSheet(before, list, setStatus(sheetOf(before, list), 'bird', STATUS.UNKNOWN, NOW));
    assert.deepEqual(phraseSheet(after), phraseSheet(before), list);
  }
});

test('a learned phrase stays learned when its page is validated again', () => {
  const page = ['p0001', 'p0002'];
  const sheet = setStatus(emptySheet(), 'p0001', STATUS.LEARNED, NOW);
  assert.equal(statusOf(validatePage(sheet, page, [], NOW), 'p0001'), STATUS.LEARNED, 'not clicked: still learned');
  assert.equal(statusOf(validatePage(sheet, page, ['p0001'], NOW), 'p0001'), STATUS.UNKNOWN, 'clicked: a gap again');
});

test('validating a phrase page leaves the words untouched', () => {
  const before = mixed();
  const after = withPhraseSheet(before, validatePage(phraseSheet(before), ['p0001', 'p0002', 'p0003'], ['p0003'], NOW));
  assert.deepEqual(after.lists, before.lists);
  assert.equal(statusOf(phraseSheet(after), 'p0003'), STATUS.UNKNOWN);
});
