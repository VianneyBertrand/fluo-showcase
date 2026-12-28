import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { STATUS, emptySheet, pagesOf, validatePage, setStatus, statusOf, selectionFor, isPageDone } from '../lib/vocab.js';
import { listPhrases, listOrder, libraryLists, familyActs, frameLists, framesSummary, framesOrder, phraseGaps } from '../lib/phrases.js';
import { gapCounts, phraseProgress } from '../lib/dashboard.js';
import { pageLayout, pageShapes } from '../lib/band-page.js';
import { PHRASE_PAGE, FRAMES_PAGE, pageKey, pageMarks, listState, isNext, phraseHeadline } from '../lib/phrase-page.js';
import { formatRoute } from '../lib/route.js';
import { LIB } from './fixtures/phrases.js';

const LIBRARY = JSON.parse(readFileSync(new URL('../data/phrases.json', import.meta.url)));
const NOW = '2026-11-27T10:00:00.000Z';
const count = (marks, status) => marks.filter((mark) => mark.status === status).length;

// A reading of the whole library, page after page, as the reader does it: the situations one after the other, then
// the intentions of each family. On each page the first `unknownPerPage` phrases not read yet are left unknown (the
// gaps already there are kept, as the screen does) and one of them is learned since. Every step is a state the
// Phrases screen can be in: lists not opened that already hold phrases read, lists half read, lists finished.
function* reading(unknownPerPage) {
  let sheet = emptySheet();
  yield sheet;
  const lists = [...LIBRARY.situations.map((s) => ['situation', s.id]), ...LIBRARY.acts.map((a) => ['act', a.id])];
  for (const [kind, id] of lists) {
    for (const page of pagesOf(listOrder(LIBRARY, kind, id))) {
      if (isPageDone(sheet, page)) continue;
      const fresh = page.filter((phraseId) => statusOf(sheet, phraseId) === null).slice(0, unknownPerPage);
      sheet = validatePage(sheet, page, [...selectionFor(sheet, page), ...fresh], NOW);
      if (fresh.length) sheet = setStatus(sheet, fresh[0], STATUS.LEARNED, NOW);
      yield sheet;
    }
  }
}

// Every 5th step of a reading, and its last one.
function* states(unknownPerPage) {
  let step = 0;
  let last = null;
  for (const sheet of reading(unknownPerPage)) {
    last = sheet;
    if (step++ % 5 === 0) yield sheet;
  }
  yield last;
}

// Every drawing the phrase screens can show, with the row whose figures sit next to it.
function drawings(sheet) {
  const all = libraryLists(LIBRARY, sheet).map((row) => ({ key: pageKey(row), row }));
  for (const family of LIBRARY.families) for (const row of familyActs(LIBRARY, sheet, family.id)) all.push({ key: pageKey(row), row });
  for (const row of frameLists(LIBRARY, sheet)) all.push({ key: pageKey(row), row });
  all.push({ key: FRAMES_PAGE, row: framesSummary(LIBRARY, sheet) });
  return all;
}

// Decision of 27/11/2026: a list of phrases is drawn as its page, one dash per phrase, in the order it is read.
test('the page of a list has one dash per phrase, in the order it is read, and as many of each kind as its row counts', () => {
  let checked = 0;
  for (const sheet of states(3)) {
    for (const { key, row } of drawings(sheet)) {
      const marks = pageMarks(LIBRARY, sheet, key);
      assert.equal(marks.length, row.total, key);
      assert.equal(count(marks, STATUS.UNKNOWN), row.unknown, key);
      assert.equal(count(marks, STATUS.LEARNED), row.learned, key);
      assert.equal(count(marks, null), row.total - row.seen, key);
      if (key !== FRAMES_PAGE) {
        const phrases = listPhrases(LIBRARY, row.kind, row.id);
        assert.deepEqual(marks.map((m) => m.status), phrases.map((p) => statusOf(sheet, p.id)), key);
        assert.deepEqual(marks.map((m) => m.length), phrases.map((p) => p.en.length), key);
      }
      checked++;
    }
  }
  assert.ok(checked > 3000, 'every drawing of every state was checked');
  const frames = pageMarks(LIBRARY, emptySheet(), FRAMES_PAGE);
  const byId = new Map(LIBRARY.phrases.map((p) => [p.id, p]));
  assert.deepEqual(frames.map((m) => m.length), framesOrder(LIBRARY).map((id) => byId.get(id).en.length), 'the frames together: frame after frame');
  assert.deepEqual(pageMarks(LIBRARY, emptySheet(), 'situation/nope'), []);
  assert.deepEqual(pageMarks(LIBRARY, emptySheet(), 'nope'), []);
});

// One sheet of answers: a phrase cannot be a gap in a drawing and known in another.
test('a phrase answered once has the same mark in every drawing that holds it', () => {
  for (const sheet of states(4)) {
    const seenAs = new Map();
    for (const { key, row } of drawings(sheet)) {
      const ids = key === FRAMES_PAGE ? framesOrder(LIBRARY) : listOrder(LIBRARY, row.kind, row.id);
      const marks = pageMarks(LIBRARY, sheet, key);
      ids.forEach((id, i) => {
        if (!seenAs.has(id)) seenAs.set(id, marks[i].status);
        assert.equal(marks[i].status, seenAs.get(id), `${id} in ${key}`);
        assert.equal(marks[i].status, statusOf(sheet, id));
      });
    }
    assert.equal(seenAs.size, LIBRARY.phrases.length, 'every phrase is drawn somewhere');
  }
});

test('whatever the width, every phrase keeps its dash, in its order, inside the column and clear of its neighbours', () => {
  const sheet = [...reading(5)][9];
  for (const key of ['situation/meeting', 'family/attitude', 'family/social', FRAMES_PAGE, pageKey(frameLists(LIBRARY, sheet)[0])]) {
    const marks = pageMarks(LIBRARY, sheet, key);
    assert.ok(marks.length > 0, key);
    for (let width = 12; width <= 960; width += 41) {
      const layout = pageLayout(marks, width, PHRASE_PAGE);
      assert.equal(layout.dashes.length, marks.length);
      assert.deepEqual(layout.dashes.map((d) => d.status), marks.map((m) => m.status));
      let before = null;
      for (const dash of layout.dashes) {
        assert.ok(dash.w >= Math.min(PHRASE_PAGE.min, width), 'a dash can be seen');
        assert.ok(dash.x >= 0 && dash.x + dash.w <= width, `a dash stays in a column of ${width}`);
        if (before && before.line === dash.line) assert.ok(dash.x >= before.x + before.w + PHRASE_PAGE.gap, 'two dashes of a line never touch');
        else assert.equal(dash.x, 0, 'a line starts at the left edge');
        before = dash;
      }
    }
  }
  const [short, long] = pageLayout([{ length: 20, status: null }, { length: 60, status: null }], 400, PHRASE_PAGE).dashes;
  assert.ok(short.w < long.w, 'a longer phrase gets a longer dash');
});

// The marks are those of the Mots screen: same line, same dash, same stroke of highlighter.
test('a phrase list is drawn with the lines, the dashes and the strokes of the Mots screen, one stroke per gap', async () => {
  const { PAGE } = await import('../lib/band-page.js');
  for (const part of ['pitch', 'thick', 'mark', 'reach', 'gap', 'min']) assert.equal(PHRASE_PAGE[part], PAGE.large[part], part);
  for (const sheet of states(3)) {
    for (const row of libraryLists(LIBRARY, sheet)) {
      const shapes = pageShapes(pageLayout(pageMarks(LIBRARY, sheet, pageKey(row)), 416, PHRASE_PAGE), PHRASE_PAGE);
      const drawn = (name) => shapes.find((shape) => shape.name === name)?.d ?? '';
      assert.equal(drawn('stroke').split('Z').length - 1, row.unknown);
      assert.equal(drawn('unseen') !== '', row.seen < row.total);
      assert.equal(drawn('learned') !== '', row.learned > 0);
    }
  }
});

// Decision of 27/11/2026: the head of the Phrases screen says what was read and what was highlighted. Its figures
// are those of the dashboard (phrases read, each once) and of the sidebar and the Lacunes screen (phrase gaps).
test('the head of the Phrases screen counts the phrases as the dashboard, the sidebar and the drawings do', () => {
  for (const sheet of states(3)) {
    const progress = phraseProgress(LIBRARY, sheet);
    const counts = gapCounts({ words: [], sheet: emptySheet(), library: LIBRARY, phrases: sheet });
    assert.equal(counts.phrases, phraseGaps(LIBRARY, sheet).length);
    // A phrase is in one family: the strokes drawn in the block by intention are the gaps, each once.
    const families = libraryLists(LIBRARY, sheet).filter((row) => row.kind === 'family');
    assert.equal(families.reduce((sum, row) => sum + count(pageMarks(LIBRARY, sheet, pageKey(row)), STATUS.UNKNOWN), 0), counts.phrases);
    assert.equal(families.reduce((sum, row) => sum + row.seen, 0), progress.seen);
    const head = phraseHeadline({ seen: progress.seen, total: progress.total, gaps: counts.phrases });
    const text = [head.lead, head.count, head.rest].filter(Boolean).join(' ');
    if (!progress.seen) assert.equal(text, `${LIBRARY.phrases.length.toLocaleString('fr-FR')} phrases à lire.`);
    else {
      assert.ok(head.lead.startsWith(progress.seen.toLocaleString('fr-FR')));
      assert.equal(head.count, counts.phrases ? counts.phrases.toLocaleString('fr-FR') : null);
    }
  }
});

test('the head of the Phrases screen in words: nothing read, nothing highlighted, one, several', () => {
  const text = (input) => {
    const head = phraseHeadline(input);
    return [head.lead, head.count, head.rest].filter(Boolean).join(' ');
  };
  const n = (value) => value.toLocaleString('fr-FR');
  assert.equal(text({ seen: 0, total: 2375, gaps: 0 }), `${n(2375)} phrases à lire.`);
  assert.equal(text({ seen: 100, total: 2375, gaps: 0 }), '100 phrases lues. Aucune surlignée.');
  assert.equal(text({ seen: 100, total: 2375, gaps: 1 }), '100 phrases lues. 1 surlignée.');
  assert.equal(text({ seen: 1200, total: 2375, gaps: 63 }), `${n(1200)} phrases lues. 63 surlignées.`);
  assert.equal(text({ seen: 1, total: 2375, gaps: 1 }), '1 phrase lue. 1 surlignée.');
});

test('the small library of the tests draws too: its frames together, in the order of the index', () => {
  const sheet = setStatus(setStatus(emptySheet(), 'p2', STATUS.UNKNOWN, NOW), 'p4', STATUS.LEARNED, NOW);
  assert.deepEqual(pageMarks(LIB, sheet, FRAMES_PAGE), [
    { length: 'I see it differently.'.length, status: STATUS.UNKNOWN },
    { length: 'That works for me.'.length, status: null },
    { length: 'Fair enough.'.length, status: null },
    { length: 'I didn\'t <catch> "that"'.length, status: STATUS.LEARNED },
  ]);
  assert.deepEqual(pageMarks(LIB, sheet, 'situation/user-test'), [{ length: 21, status: STATUS.UNKNOWN }]);
});
