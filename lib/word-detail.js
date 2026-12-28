// What the card of a word shows and where it goes, worked out without a browser. web/src/components/word-card/ draws it.

export const dictionaryUrl = (word) =>
  `https://dictionary.cambridge.org/dictionary/english-french/${encodeURIComponent(word)}`;

// [{ meaning, sentences }] in order: consecutive sentences of one sense are one group; a sentence without a sense
// makes a group without a label.
export const bySense = (list) =>
  list.reduce((groups, e) => {
    const last = groups.at(-1);
    if (last && last.meaning === (e.meaning ?? null)) last.sentences.push(e);
    else groups.push({ meaning: e.meaning ?? null, sentences: [e] });
    return groups;
  }, []);

// Synonyms and antonyms first show the words the reader already knows: a known synonym anchors the new word,
// while one more unknown word next to it is one more thing to learn (decision of 15/11/2026). Then the words
// not seen yet, then the reader's own gaps. The source's order is kept inside each group.
// status: word -> 'known' | 'learned' | 'unknown' | null.
export function knownFirst(words, status) {
  const rank = (word) => ({ known: 0, learned: 0, unknown: 2 })[status?.(word)] ?? 1;
  return words
    .map((word, index) => ({ word, index, rank: rank(word) }))
    .sort((a, b) => a.rank - b.rank || a.index - b.index)
    .map((entry) => entry.word);
}

// The card's other senses that no nature line already gives: "Aussi : fracas, cliquetis  loud sound".
export function otherSenses(senses, natures) {
  const words = (fr) => fr.toLowerCase().split(/,\s*/).map((w) => w.trim()).filter(Boolean);
  const shown = new Set(natures.flatMap((n) => words(n.fr)));
  return (senses ?? []).filter((s) => !words(s.fr).some((w) => shown.has(w)));
}

// Hovering opens a card only when nothing is pinned, and never right after a close: the word left under the
// mouse once the card disappears would reopen it (bug of 21/10/2026). The hover comes back once the mouse
// has really moved away from where the card was closed.
export const HOVER_RESUME_DISTANCE = 12; // px

export function hoverMayOpen({ pinned, closedAt }, point) {
  if (pinned) return false;
  if (!closedAt) return true;
  return Math.hypot(point.x - closedAt.x, point.y - closedAt.y) >= HOVER_RESUME_DISTANCE;
}

// Where the card goes next to the word it describes: below it if it fits, else above if it fits, else on the
// side with more room, shortened (maxHeight) and scrollable. Always inside the window, with a gutter.
export function cardPosition(anchor, card, viewport, { gutter = 16, gap = 8 } = {}) {
  const width = Math.min(card.width, viewport.width - 2 * gutter);
  const left = Math.min(Math.max(anchor.left, gutter), viewport.width - gutter - width);
  const roomBelow = viewport.height - gutter - (anchor.bottom + gap);
  const roomAbove = anchor.top - gap - gutter;
  const placement = card.height <= roomBelow || roomBelow >= roomAbove ? 'below' : 'above';
  const maxHeight = Math.max(0, placement === 'below' ? roomBelow : roomAbove);
  const height = Math.min(card.height, maxHeight);
  const top = placement === 'below' ? anchor.bottom + gap : anchor.top - gap - height;
  return { left, top, width, maxHeight, placement };
}

// On a phone the card is a sheet over the bottom of the screen, and the list behind stays in use: how far the
// page must scroll for the touched word to sit between the header and the sheet (0 when it already does).
// Positive: scroll down. A word taller than the room keeps its top in view.
export function revealScroll(anchor, room, margin = 12) {
  const top = room.top + margin;
  const bottom = room.bottom - margin;
  if (anchor.top < top || anchor.bottom - anchor.top > bottom - top) return anchor.top - top;
  if (anchor.bottom > bottom) return anchor.bottom - bottom;
  return 0;
}
