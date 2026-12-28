import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { BANDS, LISTS, STATUS, emptySheet, bandOrder, pagesOf, validatePage, bandStats, setStatus, statusOf, gaps } from '../lib/vocab.js';
import { gapCounts, sweepProgress } from '../lib/dashboard.js';
import { PAGE, bandMarks, pageLayout, pageShapes, bandGaps, bandTaste, readHeadline } from '../lib/band-page.js';
import { LIB } from './fixtures/phrases.js';

const read = (file) => JSON.parse(readFileSync(new URL(`../data/${file}`, import.meta.url)));
const WORDS = { nation: read('words.json'), subtitles: read('subtitles-words.json') };
const NOW = '2026-11-27T10:00:00.000Z';
const ORDERS = Object.fromEntries(LISTS.map((list) => [list, Object.fromEntries(BANDS.map((band) => [band, bandOrder(WORDS[list], band)]))]));

// A sweep of a list, page after page, the first `unknownPerPage` words of each page left unknown and one of them
// learned since: every step of it is a state the Mots screen and the dashboard can be in.
function* sweep(list, unknownPerPage) {
  let sheet = emptySheet();
  yield sheet;
  for (const band of BANDS) {
    for (const page of pagesOf(ORDERS[list][band])) {
      sheet = validatePage(sheet, page, page.slice(0, unknownPerPage), NOW);
      if (unknownPerPage) sheet = setStatus(sheet, page[0], STATUS.LEARNED, NOW);
      yield sheet;
    }
  }
}

// Every 7th step of a sweep, and its last one: enough states to meet a band not started, half read and finished.
function* states(list, unknownPerPage) {
  let step = 0;
  let last = null;
  for (const sheet of sweep(list, unknownPerPage)) {
    last = sheet;
    if (step++ % 7 === 0) yield sheet;
  }
  yield last;
}

const count = (items, status) => items.filter((item) => item.status === status).length;

// Decision of 27/11/2026: a band is drawn as its page, one dash per word, in the order the words are read.
test('the page of a band has one dash per word, in the order it is read, and as many of each kind as the band counts', () => {
  for (const list of LISTS) {
    for (const sheet of states(list, 4)) {
      const stats = bandStats(WORDS[list], sheet);
      for (const band of BANDS) {
        const order = ORDERS[list][band];
        const marks = bandMarks(order, sheet);
        const s = stats[band - 1];
        assert.equal(marks.length, s.total);
        assert.deepEqual(marks.map((m) => m.status), order.map((word) => statusOf(sheet, word)));
        assert.deepEqual(marks.map((m) => m.length), order.map((word) => word.length));
        assert.equal(count(marks, STATUS.KNOWN), s.known);
        assert.equal(count(marks, STATUS.UNKNOWN), s.unknown);
        assert.equal(count(marks, STATUS.LEARNED), s.learned);
        assert.equal(count(marks, null), s.total - s.seen);
      }
    }
  }
});

// The Mots screen draws the page as a paragraph, the dashboard as a narrow column: the same marks, smaller.
test('whatever the width and the size, every mark keeps its dash, in its order, inside the column and clear of its neighbours', () => {
  const sheet = [...sweep('nation', 5)][17];
  for (const band of [1, 2, 10]) {
    for (const list of LISTS) {
      const marks = bandMarks(ORDERS[list][band], sheet);
      for (const size of Object.values(PAGE)) {
        for (let width = 12; width <= 960; width += 37) {
          const layout = pageLayout(marks, width, size);
          assert.equal(layout.dashes.length, marks.length);
          assert.deepEqual(layout.dashes.map((d) => d.status), marks.map((m) => m.status));
          assert.equal(layout.height, layout.lines * size.pitch);
          assert.equal(layout.dashes.at(-1).line, layout.lines - 1);
          let before = null;
          for (const dash of layout.dashes) {
            assert.ok(dash.w >= Math.min(size.min, width), 'a dash can be seen');
            assert.ok(dash.x >= 0 && dash.x + dash.w <= width, `a dash stays in a column of ${width}`);
            if (before && before.line === dash.line) assert.ok(dash.x >= before.x + before.w + size.gap, 'two dashes of a line never touch');
            else {
              assert.equal(dash.line, before ? before.line + 1 : 0, 'the lines follow one another');
              assert.equal(dash.x, 0, 'a line starts at the left edge');
            }
            before = dash;
          }
        }
      }
    }
  }
});

test('a longer word gets a longer dash, and a narrower column a taller page', () => {
  const marks = [{ length: 2, status: null }, { length: 6, status: null }, { length: 13, status: null }];
  for (const size of Object.values(PAGE)) {
    const [short, mid, long] = pageLayout(marks, 400, size).dashes;
    assert.ok(short.w < mid.w && mid.w < long.w);
  }
  const band = bandMarks(ORDERS.nation[3], emptySheet());
  assert.ok(pageLayout(band, 300, PAGE.large).height > pageLayout(band, 528, PAGE.large).height);
  assert.deepEqual(pageLayout([], 300, PAGE.large), { width: 300, lines: 0, height: 0, dashes: [] });
});

// The yellow means a gap and nothing else: as many strokes of highlighter as the band has gaps, never one more.
test('the drawing lays one stroke of highlighter per gap, and none in a band without gaps', () => {
  for (const sheet of states('nation', 3)) {
    const stats = bandStats(WORDS.nation, sheet);
    for (const band of BANDS) {
      const shapes = pageShapes(pageLayout(bandMarks(ORDERS.nation[band], sheet), 528, PAGE.large), PAGE.large);
      const drawn = (name) => shapes.find((shape) => shape.name === name)?.d ?? '';
      assert.equal(drawn('stroke').split('Z').length - 1, stats[band - 1].unknown);
      assert.equal(drawn('gap') !== '', stats[band - 1].unknown > 0);
      assert.equal(drawn('unseen') !== '', stats[band - 1].seen < stats[band - 1].total);
      assert.equal(drawn('learned') !== '', stats[band - 1].learned > 0);
    }
  }
});

// The words shown when a band is opened are the gaps of the Lacunes screen: the same words, in the same order.
test('band after band, the gaps of the bands are the gaps of the list, in the order of the Lacunes screen', () => {
  for (const list of LISTS) {
    for (const sheet of states(list, 6)) {
      const perBand = BANDS.map((band) => bandGaps(WORDS[list], sheet, band));
      assert.deepEqual(perBand.flat(), gaps(WORDS[list], sheet).map((w) => w.word));
      const stats = bandStats(WORDS[list], sheet);
      BANDS.forEach((band, i) => assert.equal(perBand[i].length, stats[band - 1].unknown));
    }
  }
});

test('the taste of a band is made of the first words still to read, in the order they will be read', () => {
  for (const list of LISTS) {
    for (const sheet of states(list, 2)) {
      for (const band of BANDS) {
        const order = ORDERS[list][band];
        const unread = order.filter((word) => statusOf(sheet, word) === null);
        assert.deepEqual(bandTaste(order, sheet), unread.slice(0, 7));
        assert.deepEqual(bandTaste(order, sheet, 3), unread.slice(0, 3));
      }
    }
  }
});

// Decision of 27/11/2026: the head of the Mots screen says what was read and what was highlighted, for the list
// shown. Its figure is the one of the sidebar and of the Lacunes screen for that list, and the number of strokes drawn.
test('the head of the Mots screen counts the words read and the gaps of the list, as the other screens do', () => {
  for (const list of LISTS) {
    for (const sheet of states(list, 3)) {
      const stats = bandStats(WORDS[list], sheet);
      const progress = sweepProgress(stats);
      const counts = gapCounts({ words: WORDS[list], sheet, library: LIB, phrases: emptySheet() });
      const drawn = BANDS.reduce((sum, band) => sum + count(bandMarks(ORDERS[list][band], sheet), STATUS.UNKNOWN), 0);
      assert.equal(counts.words, drawn);
      const head = readHeadline({ seen: progress.seen, total: progress.total, gaps: counts.words });
      const text = [head.lead, head.count, head.rest].filter(Boolean).join(' ');
      if (!progress.seen) assert.equal(text, `${WORDS[list].length.toLocaleString('fr-FR')} mots à lire.`);
      else {
        assert.ok(head.lead.startsWith(progress.seen.toLocaleString('fr-FR')));
        assert.equal(head.count, counts.words ? counts.words.toLocaleString('fr-FR') : null);
      }
    }
  }
});

test('the head of the Mots screen in words: nothing read, nothing highlighted, one, several', () => {
  const text = (input) => {
    const head = readHeadline(input);
    return [head.lead, head.count, head.rest].filter(Boolean).join(' ');
  };
  assert.equal(text({ seen: 0, total: 10000, gaps: 0 }), '10 000 mots à lire.');
  assert.equal(text({ seen: 100, total: 10000, gaps: 0 }), '100 mots lus. Aucun surligné.');
  assert.equal(text({ seen: 100, total: 10000, gaps: 1 }), '100 mots lus. 1 surligné.');
  assert.equal(text({ seen: 3300, total: 10000, gaps: 163 }), '3 300 mots lus. 163 surlignés.');
  assert.equal(text({ seen: 1, total: 10000, gaps: 1 }), '1 mot lu. 1 surligné.');
});
