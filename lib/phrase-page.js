// The page of a phrase list (decision of 27/11/2026): a list of phrases is drawn like a band of words on the Mots
// screen (lib/band-page.js), one dash per phrase, as long as the phrase, in the order the list is read. The marks are
// the same: ink for a phrase known at first sight, a dash under a stroke of highlighter for a gap, green for one
// learned since, pale for one not read yet. A phrase answered in one list has the same mark in every list that
// holds it: nothing is drawn from anywhere but the one sheet of phrase answers.
// Pure functions from the answers to marks, a state and a sentence; the screens only place them.
import { statusOf } from './vocab.js';
import { listPhrases, framesOrder } from './phrases.js';
import { t, num } from './i18n.js';

// How the page of a phrase list is drawn, in pixels: the height of the lines, the dashes and the strokes of the Mots
// screen, a phrase of average length drawn about as long as a word of average length there.
export const PHRASE_PAGE = { unit: 0.22, min: 3, gap: 3, pitch: 8, thick: 3, mark: 8, reach: 3 };

// The place of a drawing on a screen names what it draws: a list (« situation/meeting », « family/attitude »,
// « act/agree », « frame/sounds-like ») or all the frames together (« frames »).
export const FRAMES_PAGE = 'frames';
export const pageKey = ({ kind, id }) => `${kind}/${id}`;

// One mark per phrase, in the order given.
const marksOf = (phrases, sheet) => phrases.map((phrase) => ({ length: phrase.en.length, status: statusOf(sheet, phrase.id) }));

// The marks of a drawing, from its key. An unknown list has none.
export function pageMarks(library, sheet, key) {
  if (key === FRAMES_PAGE) {
    const byId = new Map(library.phrases.map((phrase) => [phrase.id, phrase]));
    return marksOf(framesOrder(library).map((id) => byId.get(id)), sheet);
  }
  const cut = String(key).indexOf('/');
  return marksOf(listPhrases(library, key.slice(0, cut), key.slice(cut + 1)), sheet);
}

// How far the reading of a list went: 'new' (nothing read), 'going', 'done' (everything read).
export const listState = ({ seen, total }) => (seen === 0 ? 'new' : seen >= total ? 'done' : 'going');

// Whether a row is the one where the reading of the phrases goes on. next comes from phraseProgress (lib/dashboard.js):
// the dashboard and the Phrases screen send the reader to the same list. Nothing read yet: no list is singled out.
export const isNext = (row, standing) => Boolean(standing?.seen > 0 && standing.next && standing.next.kind === row.kind && standing.next.id === row.id);

// The head of the Phrases screen, in the two verbs of the app, as the head of the Mots screen: what was read, what
// was highlighted. seen, total: the phrases read so far and all of them, each counted once; gaps: the phrases still
// highlighted. lead is a full sentence; count is the figure to highlight (null when there is none), rest what follows.
export function phraseHeadline({ seen, total, gaps: marked }) {
  if (!seen) return { lead: t('{n} phrases à lire.', { n: num(total) }), count: null, rest: null };
  const lead = seen > 1 ? t('{n} phrases lues.', { n: num(seen) }) : t('1 phrase lue.');
  if (!marked) return { lead, count: null, rest: t('Aucune surlignée.') };
  return { lead, count: num(marked), rest: marked > 1 ? t('surlignées.') : t('surlignée.') };
}
