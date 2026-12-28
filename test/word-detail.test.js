import { test } from 'node:test';
import assert from 'node:assert/strict';
import { knownFirst, cardPosition, hoverMayOpen, HOVER_RESUME_DISTANCE } from '../lib/word-detail.js';

test('the card always stays inside the window, wherever the word is', () => {
  for (const viewport of [{ width: 375, height: 812 }, { width: 1280, height: 800 }]) {
    for (const card of [{ width: 360, height: 220 }, { width: 360, height: 500 }]) {
      for (let x = 0; x <= viewport.width - 60; x += 23) {
        for (let y = 0; y <= viewport.height - 30; y += 37) {
          const anchor = { left: x, top: y, bottom: y + 30 };
          const pos = cardPosition(anchor, card, viewport);
          const shown = Math.min(card.height, pos.maxHeight);
          assert.ok(pos.left >= 16 && pos.left + pos.width <= viewport.width - 16, `x=${x}`);
          assert.ok(pos.top >= 16 && pos.top + shown <= viewport.height - 16, `y=${y} : the card leaves the window`);
          if (pos.placement === 'below') assert.ok(pos.top > anchor.bottom, 'below the word, never over it');
          else assert.ok(pos.top + shown < anchor.top, 'above the word, never over it');
        }
      }
    }
  }
});

test('the card prefers to open below the word, and above only when the bottom is too close', () => {
  const viewport = { width: 1280, height: 800 };
  const card = { width: 360, height: 220 };
  assert.equal(cardPosition({ left: 100, top: 100, bottom: 130 }, card, viewport).placement, 'below');
  assert.equal(cardPosition({ left: 100, top: 700, bottom: 730 }, card, viewport).placement, 'above');
});

test('a closed card does not reopen by itself under a still mouse (bug of 21/10/2026)', () => {
  const closedAt = { x: 300, y: 200 };
  for (let d = 0; d < 40; d += 1) {
    const allowed = hoverMayOpen({ pinned: false, closedAt }, { x: 300 + d, y: 200 });
    assert.equal(allowed, d >= HOVER_RESUME_DISTANCE, `${d} px from where it was closed`);
  }
  assert.equal(hoverMayOpen({ pinned: false, closedAt: null }, { x: 0, y: 0 }), true, 'no close yet: hover works');
  assert.equal(hoverMayOpen({ pinned: true, closedAt: null }, { x: 999, y: 999 }), false, 'a pinned card is never replaced by a hover');
});

// Decision of 15/11/2026: on a phone the card is a sheet over the bottom, the list behind stays in use, and the
// word just touched must stay visible between the exercise header and the sheet.
test('the touched word is brought between the header and the sheet, wherever it was on the screen', async () => {
  const { revealScroll } = await import('../lib/word-detail.js');
  const room = { top: 143, bottom: 406 }; // header bottom, sheet top
  const margin = 12;
  for (let top = -200; top <= 900; top += 7) {
    const anchor = { top, bottom: top + 26 };
    const delta = revealScroll(anchor, room, margin);
    const after = { top: anchor.top - delta, bottom: anchor.bottom - delta };
    assert.ok(after.top >= room.top + margin && after.bottom <= room.bottom - margin, `word at ${top} ends at ${after.top}`);
    const wasVisible = anchor.top >= room.top + margin && anchor.bottom <= room.bottom - margin;
    assert.equal(delta === 0, wasVisible, `a visible word does not move the page (word at ${top})`);
  }
  // No room at all (a very tall anchor): its top comes under the header.
  assert.equal(revealScroll({ top: 500, bottom: 900 }, room, margin), 500 - (143 + margin));
});

// Decision of 15/11/2026: a synonym the reader already knows comes first; their own gaps come last, highlighted.
test('synonyms the reader knows come first, then the unseen, then their gaps; the order inside each group is kept', () => {
  const known = { large: 'known', huge: 'learned', vast: 'unknown', ample: 'unknown' };
  const status = (word) => known[word] ?? null;
  assert.deepEqual(knownFirst(['vast', 'sizeable', 'large', 'ample', 'huge', 'bulky'], status), ['large', 'huge', 'sizeable', 'bulky', 'vast', 'ample']);
  // Every arrangement of the same words gives the same three groups, and nothing is lost or added.
  const words = ['large', 'huge', 'sizeable', 'vast'];
  const rank = (w) => ({ known: 0, learned: 0, unknown: 2 })[status(w)] ?? 1;
  for (const a of words) for (const b of words) for (const c of words) for (const d of words) {
    const list = [...new Set([a, b, c, d])];
    const ordered = knownFirst(list, status);
    assert.deepEqual([...ordered].sort(), [...list].sort());
    assert.deepEqual(ordered.map(rank), ordered.map(rank).sort());
  }
  assert.deepEqual(knownFirst(['b', 'a'], undefined), ['b', 'a'], 'nothing known of the reader: the source order');
});
