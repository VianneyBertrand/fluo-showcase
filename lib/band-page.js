// The page of a band (decision of 27/11/2026): a band is shown as the text it is, one dash per word, as long as the
// word, in the order the words are read (the pages of the exercise, one after the other). A word known at first
// sight is an ink dash, a gap is a dash under a stroke of highlighter, a word learned since is green, a word not
// read yet is pale. The Mots screen draws it as a paragraph, the dashboard as a narrow column: the same marks, in
// the same order, only smaller. Pure functions from the answers to a drawing; the screens only place it.
import { STATUS, statusOf, gaps } from './vocab.js';
import { t, num } from './i18n.js';

// How a page is drawn, in pixels. unit: the length of a dash per letter; min: the shortest dash; gap: between two
// dashes; pitch: from a line to the next; thick: a dash; mark: the height of the highlighter stroke; reach: how far
// the stroke goes past each end of its dash.
export const PAGE = {
  large: { unit: 0.95, min: 3, gap: 3, pitch: 8, thick: 3, mark: 8, reach: 3 },
  small: { unit: 0.4, min: 1, gap: 1.5, pitch: 3, thick: 1.5, mark: 3, reach: 1 },
};

// One mark per word of a band, in the order it is read. order: the words of the band, page after page.
export function bandMarks(order, sheet) {
  return order.map((word) => ({ length: word.length, status: statusOf(sheet, word) }));
}

const half = (value) => Math.round(value * 2) / 2;

// The marks set like a text in a column of a given width: left to right, a new line when the next dash would cross
// the right edge. Every mark gets one dash, none is dropped, none leaves the column.
export function pageLayout(marks, width, size) {
  const dashes = [];
  let x = 0;
  let line = 0;
  for (const mark of marks) {
    const w = Math.min(width, Math.max(size.min, half(mark.length * size.unit)));
    if (x > 0 && x + w > width) {
      x = 0;
      line++;
    }
    dashes.push({ x, line, w, status: mark.status });
    x += w + size.gap;
  }
  return { width, lines: marks.length ? line + 1 : 0, height: marks.length ? (line + 1) * size.pitch : 0, dashes };
}

const n = (value) => String(Math.round(value * 100) / 100);

// The drawing: one path per kind of word (four at most), and one for the strokes of highlighter, slanted like the
// stroke behind a word. In the order they are painted; the colours come from the style sheet.
export function pageShapes(layout, size) {
  const paths = { unseen: '', [STATUS.KNOWN]: '', [STATUS.LEARNED]: '', [STATUS.UNKNOWN]: '' };
  let strokes = '';
  const slant = size.mark * 0.08; // the lean of the stroke behind a word (9 degrees)
  for (const dash of layout.dashes) {
    const y = dash.line * size.pitch + size.pitch / 2;
    paths[dash.status ?? 'unseen'] += `M${n(dash.x)} ${n(y)}h${n(dash.w)}`;
    if (dash.status !== STATUS.UNKNOWN) continue;
    const left = dash.x - size.reach;
    const right = dash.x + dash.w + size.reach;
    const top = y - size.mark / 2;
    const bottom = y + size.mark / 2;
    strokes += `M${n(left - slant)} ${n(bottom)}L${n(left + slant)} ${n(top)}L${n(right + slant)} ${n(top)}L${n(right - slant)} ${n(bottom)}Z`;
  }
  return [
    { name: 'unseen', d: paths.unseen },
    { name: 'known', d: paths[STATUS.KNOWN] },
    { name: 'learned', d: paths[STATUS.LEARNED] },
    { name: 'stroke', d: strokes },
    { name: 'gap', d: paths[STATUS.UNKNOWN] },
  ].filter((shape) => shape.d);
}

// The gaps of one band, as the Lacunes screen lists them: the same words, in the same order (the order of the list).
export function bandGaps(words, sheet, band) {
  return gaps(words, sheet)
    .filter((w) => w.band === band)
    .map((w) => w.word);
}

// A taste of what waits in a band: the first words of it still to read, in the order they will be read.
export function bandTaste(order, sheet, count = 7) {
  const taste = [];
  for (const word of order) {
    if (statusOf(sheet, word) === null) taste.push(word);
    if (taste.length === count) break;
  }
  return taste;
}

// The head of the Mots screen, in the two verbs of the app: what was read, what was highlighted.
// seen, total: the words of the list read so far, and all of them; gaps: the words still highlighted.
// lead is a full sentence; count is the figure to highlight (null when there is none) and rest what follows it.
export function readHeadline({ seen, total, gaps: marked }) {
  if (!seen) return { lead: t('{n} mots à lire.', { n: num(total) }), count: null, rest: null };
  const lead = seen > 1 ? t('{n} mots lus.', { n: num(seen) }) : t('1 mot lu.');
  if (!marked) return { lead, count: null, rest: t('Aucun surligné.') };
  return { lead, count: num(marked), rest: marked > 1 ? t('surlignés.') : t('surligné.') };
}
