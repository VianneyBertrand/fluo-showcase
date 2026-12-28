// Learning one phrase (decision of 26/11/2026): the same tunnel as for a word (lib/learn.js), with steps made for a
// whole phrase. Built from what the library already holds: its English, its French, its intention, its sound.
//
//   read       the phrase, its French, its intention, where it serves (no test)
//   meaning    the phrase: which French is it? (four choices)
//   intention  the phrase: what is it for? (four intentions, the three wrong ones from other families)
//   reverse    its French: which English phrase is it? (four choices)
//   order      its French, and its words shuffled: put them back in order (three words at least)
//   listen     the phrase said aloud: put its words back in order, or pick it among four when it is too short
//   hole       the phrase with its key word missing, and its French: write the word
// Round 1: read, meaning, intention, order (reverse for a phrase too short to be put in order).
// Later rounds: reverse, listen, hole, intention, on other wrong answers.
//
// The wrong answers are phrases (or intentions) of other families only: a phrase of the same family could say the
// same thing (« Sure. » and « Definitely. »), and two right answers would be a trap. The intention is asked from the
// phrase, not the other way round: « Pour poser une question, que peux-tu dire ? » would make any question right. The reader's other phrase gaps come first,
// then phrases of about the same length, so that length never gives the answer away.
import { STATUS, statusOf } from './vocab.js';
import { listPhrases, listsOfPhrase } from './phrases.js';
import { normalize, bare, seeded, shuffled, wrongAnswers, choices, tunnelOf } from './learn.js';

const MIN_TILES = 3;
const wordCount = (text) => String(text).trim().split(/\s+/).filter(Boolean).length;

// The words a phrase is put back from: its words, the full stop of the end left out and the first word in lower case
// (a capital and a final « ? » would say which tile goes where). « I » keeps its capital, and so does a word in capitals.
export function tilesOf(en) {
  const words = String(en).trim().split(/\s+/).filter(Boolean);
  if (!words.length) return [];
  words[words.length - 1] = words[words.length - 1].replace(/[.!?…]+$/, '');
  const first = words[0];
  if (!/^I\b/.test(first) && !(first.length > 1 && first === first.toUpperCase())) words[0] = first.charAt(0).toLowerCase() + first.slice(1);
  return words.filter(Boolean);
}

// The small words a hole would teach nothing with.
const LIGHT = new Set(('the a an and or but so of to in on at for with from by as is are was were be been am do does did have has had '
  + 'you your i me my we our us he him his she her it its they them their this that these those there here what who how why when where '
  + "which not no yes can could will would should just very too all any some one get got let it's i'm you're that's don't can't").split(' '));

// The word a hole is made of: the longest word of the phrase that carries meaning (three letters at least), the first
// one when two are as long. Where it sits, to cut it out. null for a phrase of a single word, or of small words only.
export function keyWordOf(en) {
  const tokens = [...String(en).matchAll(/[A-Za-z][A-Za-z'’-]*/g)].map((m) => ({ text: m[0], at: [m.index, m.index + m[0].length] }));
  if (tokens.length < 2) return null;
  let best = null;
  for (const token of tokens) {
    if (token.text.length < 3 || LIGHT.has(normalize(token.text))) continue;
    if (!best || token.text.length > best.text.length) best = token;
  }
  return best;
}

// Every phrase with what the choice of wrong answers reads of it, worked out once per library.
const indexes = new WeakMap();
function indexOf(library) {
  if (!indexes.has(library)) {
    const entries = library.phrases.map((p) => ({ id: p.id, en: p.en, fr: p.fr, family: p.family, act: p.act, words: wordCount(p.en), key: normalize(p.en), frKey: normalize(p.fr), asks: asks(p.en), frAsks: asks(p.fr) }));
    indexes.set(library, { entries, byId: new Map(entries.map((e) => [e.id, e])) });
  }
  return indexes.get(library);
}

// How a phrase ends: a question or not. Four choices where only one ends with « ? » would give the answer away.
const asks = (text) => /\?\s*$/.test(String(text));

// The phrases that can stand next to this one as wrong answers, in tiers: the reader's other gaps, then phrases of
// about its length, then any; and before all of them, in the same order, the phrases that end like this one (a
// question or not), in English and in French alike. Kept for the last phrase asked: its steps draw from the same rivals,
// round after round.
const lastRivals = new WeakMap();
function rivals(id, ctx) {
  const last = lastRivals.get(ctx);
  if (last?.id === id) return last;
  const { entries, byId } = indexOf(ctx.library);
  const mine = byId.get(id);
  const others = entries.filter((e) => e.family !== mine.family && e.key !== mine.key && e.frKey !== mine.frKey);
  const gapIds = new Set(ctx.gapIds ?? []);
  const near = (most) => others.filter((e) => Math.abs(e.words - mine.words) <= most);
  const tiers = [others.filter((e) => gapIds.has(e.id) && Math.abs(e.words - mine.words) <= 2), near(0), near(1), near(3), others];
  // Every tier of phrases that end alike first; the others only when those cannot give three.
  const alike = (key) => [...tiers.map((tier) => tier.filter((e) => e[key] === mine[key])), ...tiers.map((tier) => tier.filter((e) => e[key] !== mine[key]))];
  const found = { id, en: alike('asks'), fr: alike('frAsks') };
  lastRivals.set(ctx, found);
  return found;
}

const labelOf = (list, id) => list?.find((x) => x.id === id)?.label ?? null;

// Tiles in an order that is not already the right one (when the words allow another order at all).
function shuffledTiles(tiles, random) {
  const target = tiles.join(' ');
  for (let i = 0; i < 8; i++) {
    const out = shuffled(tiles, random);
    if (out.join(' ') !== target) return out;
  }
  return [...tiles.slice(1), tiles[0]];
}

// One step of a kind on a phrase, or null when the phrase does not have what the kind needs.
export function makePhraseStep(kind, id, ctx, { round = 1, attempt = 0 } = {}) {
  const phrase = indexOf(ctx.library).byId.get(id);
  if (!phrase) return null;
  const random = seeded(`phrase/${kind}/${id}/${round}/${attempt}`);
  const base = { of: 'phrase', kind, subject: id, attempt, phrase: { id, en: phrase.en, fr: phrase.fr } };
  const tiles = tilesOf(phrase.en);
  const englishChoices = () => {
    const wrong = wrongAnswers(rivals(id, ctx).en, (r) => r.en, [phrase.key], random);
    return wrong ? choices(phrase.en, wrong, random) : null;
  };

  if (kind === 'read') {
    const source = ctx.library.phrases.find((p) => p.id === id);
    return {
      ...base,
      act: labelOf(ctx.library.acts, phrase.act),
      frame: (ctx.library.frames ?? []).find((f) => f.id === source.frame)?.en ?? null,
      register: source.register ?? null,
      serves: listsOfPhrase(ctx.library, source).filter((list) => list.kind === 'situation').map((list) => list.label),
    };
  }
  if (kind === 'meaning') {
    const wrong = wrongAnswers(rivals(id, ctx).fr, (r) => r.fr, [phrase.frKey], random);
    return wrong ? { ...base, ...choices(phrase.fr, wrong, random) } : null;
  }
  if (kind === 'intention') {
    const act = labelOf(ctx.library.acts, phrase.act);
    if (!act) return null;
    const others = ctx.library.acts.filter((a) => a.family !== phrase.family && normalize(a.label) !== normalize(act)).map((a) => ({ label: a.label }));
    const wrong = wrongAnswers([others], (a) => a.label, [normalize(act)], random);
    return wrong ? { ...base, ...choices(act, wrong, random) } : null;
  }
  if (kind === 'reverse') {
    const options = englishChoices();
    return options ? { ...base, ...options } : null;
  }
  if (kind === 'order') {
    return tiles.length >= MIN_TILES ? { ...base, tiles: shuffledTiles(tiles, random), accept: [bare(phrase.en)] } : null;
  }
  if (kind === 'listen') {
    if (!ctx.canSpeak) return null;
    if (tiles.length >= MIN_TILES) return { ...base, tiles: shuffledTiles(tiles, random), accept: [bare(phrase.en)] };
    const options = englishChoices();
    return options ? { ...base, ...options } : null;
  }
  if (kind === 'hole') {
    const key = keyWordOf(phrase.en);
    return key ? { ...base, hole: { at: key.at, form: key.text }, accept: [normalize(key.text)] } : null;
  }
  return null;
}

// The steps of a round, without the kinds the phrase cannot feed.
export function buildPhraseSteps(id, ctx, round = 1) {
  const short = tilesOf(indexOf(ctx.library).byId.get(id)?.en ?? '').length < MIN_TILES;
  const kinds = round === 1 ? ['read', 'meaning', 'intention', short ? 'reverse' : 'order'] : ['reverse', 'listen', 'hole', 'intention'];
  return kinds.map((kind) => makePhraseStep(kind, id, ctx, { round })).filter(Boolean);
}

// A round on a phrase. Its context comes from phraseContext(), which tells answerStep how to build a step again.
// null for an unknown phrase.
export function startPhraseTunnel(id, ctx, round = 1) {
  return tunnelOf(id, buildPhraseSteps(id, ctx, round), round);
}

// The context of a phrase's tunnel: the library, the reader's other phrase gaps, whether the device can speak.
export const phraseContext = ({ library, gapIds = [], canSpeak = false }) => ({ library, gapIds, canSpeak, make: makePhraseStep });

// A tunnel opens on a phrase the reader marked: a gap, or a phrase learned since.
export function canLearnPhrase(sheet, id) {
  const status = statusOf(sheet, id);
  return status === STATUS.UNKNOWN || status === STATUS.LEARNED;
}

// The phrase gap that follows a phrase in the order of the Lacunes screen (by family, then rank), back to the first
// after the last; null when no other gap is left.
export function nextPhraseGap(library, sheet, id) {
  const order = library.families.flatMap((family) => listPhrases(library, 'family', family.id)).map((p) => p.id);
  const left = order.filter((p) => p !== id && statusOf(sheet, p) === STATUS.UNKNOWN);
  if (!left.length) return null;
  const from = order.indexOf(id);
  return left.find((p) => order.indexOf(p) > from) ?? left[0];
}
