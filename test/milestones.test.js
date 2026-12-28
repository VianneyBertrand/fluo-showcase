import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { BANDS, STATUS, emptySheet, setStatus, bandOrder, bandStats } from '../lib/vocab.js';
import { MILESTONES, SOURCES, standing } from '../lib/milestones.js';

const words = JSON.parse(readFileSync(new URL('../data/words.json', import.meta.url)));
const NOW = '2026-10-21T10:00:00.000Z';

// Answers the first `count` words of a band (in sweep order), one in `every` clicked as unknown.
function answer(sheet, band, count, every) {
  bandOrder(words, band).slice(0, count).forEach((word, i) => {
    sheet = setStatus(sheet, word, i % every === 0 ? STATUS.UNKNOWN : STATUS.KNOWN, NOW);
  });
  return sheet;
}

test('every band of Nation’s list says what it opens up, with a short tag and at least one source', () => {
  for (const band of BANDS) {
    const m = MILESTONES[band];
    assert.ok(m, `band ${band}`);
    assert.ok(m.tag.length > 0 && m.tag.length <= 12, `tag of band ${band} fits under its bar`);
    assert.ok(m.text.length > 0);
    assert.ok(m.sources.length > 0);
    for (const key of m.sources) assert.ok(SOURCES[key]?.url.startsWith('https://'), `source ${key} of band ${band}`);
  }
});

test('nothing seen: no standing', () => {
  assert.equal(standing(bandStats(words, emptySheet())), null);
});

test('bands fully swept: the estimate is exactly the known words, up to the last band started', () => {
  let sheet = emptySheet();
  for (const band of [1, 2, 3]) sheet = answer(sheet, band, Infinity, 10);
  const stats = bandStats(words, sheet);
  const known = stats.reduce((sum, s) => sum + s.known, 0);
  assert.deepEqual(standing(stats), { known, total: stats[0].total + stats[1].total + stats[2].total, upTo: 3 });
});

test('a band started: its known rate speaks for the whole band', () => {
  let sheet = answer(emptySheet(), 1, Infinity, 1000); // 1k: 1 unknown in 1000
  sheet = answer(sheet, 2, 100, 4); // 2k: 100 seen, 75 % known
  const stats = bandStats(words, sheet);
  const { known, upTo } = standing(stats);
  assert.equal(upTo, 2);
  assert.equal(known, Math.round(stats[0].known + 0.75 * stats[1].total));
});

test('a band skipped counts for nothing, and the estimate never exceeds what was covered', () => {
  for (const skipped of BANDS.slice(0, -1)) {
    let sheet = emptySheet();
    for (const band of BANDS) if (band !== skipped) sheet = answer(sheet, band, 50, 3);
    const s = standing(bandStats(words, sheet));
    assert.equal(s.upTo, 10);
    assert.ok(s.known <= s.total - words.filter((w) => w.band === skipped).length, `band ${skipped} skipped`);
  }
});
