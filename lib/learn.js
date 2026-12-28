// Learning one gap (decision of 26/11/2026): a tunnel of steps on a single word, built from what its card already
// holds (its senses, its example sentences, its sound). The reader reads the word in context, is tested on it, and
// then decides: learned, or another round. Pure logic, no browser: the screen (web/src/learn/) only shows a tunnel.
//
// A round is a list of steps. `read` is no test; the others are:
//   meaning  the word, in a sentence when it has one: which French is it? (four choices)
//   reverse  its French: which English word is it? (four choices)
//   pick     a sentence with a hole and its translation: which word is missing? (four choices)
//   type     a sentence with a hole and its translation, or the French alone: write the word
//   listen   the word said aloud, with its French: write it
// Round 1: read, meaning, pick, type. Later rounds take the word another way: reverse, listen, pick, type, on other
// sentences. A step answered wrong comes back at the end of the round, on another sentence when the word has one.
import { STATUS, statusOf, gaps } from './vocab.js';

const OPTIONS = 4;
// The phrases (lib/learn-phrase.js) add their own: intention, order, hole.
export const TEST_KINDS = ['meaning', 'reverse', 'pick', 'type', 'listen', 'intention', 'order', 'hole'];
export const isTest = (step) => TEST_KINDS.includes(step?.kind);

// What a typed answer is compared on: case, curly apostrophes and stray spaces never make it wrong.
export const normalize = (text) => String(text ?? '').toLowerCase().replace(/[’‘]/g, "'").replace(/\s+/g, ' ').trim();
// A whole phrase put back in order is compared on its words only: punctuation never makes it wrong.
export const bare = (text) => normalize(text).replace(/[.,!?;:…"“”«»]/g, '').replace(/\s+/g, ' ').trim();

// ---- What a word gives to work with ----

// The sentences of the card that say where the word is in them, each with the form it takes there (loaded, mice).
export function sentencesOf(word, examples) {
  const raw = examples?.[word];
  return (Array.isArray(raw) ? raw : raw ? [raw] : [])
    .filter((e) => e?.en && Array.isArray(e.at) && Number.isInteger(e.at[0]) && Number.isInteger(e.at[1]) && e.at[0] >= 0 && e.at[0] < e.at[1] && e.at[1] <= e.en.length)
    .map((e) => ({ en: e.en, fr: e.fr ?? '', at: [e.at[0], e.at[1]], form: e.en.slice(e.at[0], e.at[1]), ...(e.meaning ? { meaning: e.meaning } : {}) }));
}

// The sentences the reading step shows (decision of 19/12/2026, 2 until then): the first sentence of each sense, four
// senses at most, then the next sentences in order until there are three. A word without senses reads its first three.
export const READ_MOST = 4;
export const READ_LEAST = 3;
export function readSentences(sentences) {
  const firsts = [];
  const seen = new Set();
  for (const s of sentences) {
    if (s.meaning && !seen.has(s.meaning) && firsts.length < READ_MOST) {
      seen.add(s.meaning);
      firsts.push(s);
    }
  }
  const rest = sentences.filter((s) => !firsts.includes(s));
  const chosen = new Set([...firsts, ...rest.slice(0, Math.max(0, READ_LEAST - firsts.length))]);
  return sentences.filter((s) => chosen.has(s)); // in their order: the sentences of one sense stay together
}

// The French of a word as its card gives it at the top: one part per nature line (« charge, chargement ; charger »),
// three at most; the first sense of the dictionaries for a word without nature lines. null when it has neither.
export function meaningOf(word, { natures, translations }) {
  const lines = (natures?.[word] ?? []).map((line) => line.fr).filter(Boolean);
  if (lines.length) return [...new Set(lines)].slice(0, 3).join(' ; ');
  return translations?.[word]?.[0]?.fr || null;
}

const frenchTerms = (meaning) => new Set(String(meaning ?? '').toLowerCase().split(/[;,]/).map((t) => t.trim()).filter(Boolean));

// Every English word the dictionaries tie to this one (synonyms, antonyms, of any sense): never offered next to it
// as a wrong answer, since a synonym could be a right one.
function relatedOf(word, { natures, synonyms }) {
  const found = new Set();
  const collect = (value) => {
    if (typeof value === 'string') found.add(value.toLowerCase());
    else if (Array.isArray(value)) value.forEach(collect);
  };
  for (const line of natures?.[word] ?? []) {
    collect(line.syn);
    collect(line.ant);
  }
  const own = synonyms?.[word];
  collect(own?.syn);
  collect(own?.ant);
  for (const group of own?.other ?? []) {
    collect(group.syn);
    collect(group.ant);
  }
  return found;
}

// ---- Choosing the wrong answers: the same ones for the same word, round and attempt ----

export function seeded(text) {
  let seed = 2166136261;
  for (let i = 0; i < text.length; i++) seed = Math.imul(seed ^ text.charCodeAt(i), 16777619);
  return function () {
    seed |= 0;
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function shuffled(list, random) {
  const out = [...list];
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}

// Every word of the list with what the choice of wrong answers reads of it, worked out once per context (the lists
// are long, and a round asks for wrong answers several times).
const indexes = new WeakMap();
function indexOf(ctx) {
  if (!indexes.has(ctx)) {
    const seen = new Set();
    const entries = [];
    for (const entry of ctx.words) {
      const key = normalize(entry.word);
      const meaning = meaningOf(entry.word, ctx);
      if (seen.has(key) || !meaning) continue;
      seen.add(key);
      entries.push({ word: entry.word, key, meaning, terms: frenchTerms(meaning), related: relatedOf(entry.word, ctx), nature: ctx.natures?.[entry.word]?.[0]?.nature ?? null, band: entry.band ?? null });
    }
    indexes.set(ctx, { entries, byKey: new Map(entries.map((entry) => [entry.key, entry])) });
  }
  return indexes.get(ctx);
}

// The other words that can stand next to this one as wrong answers: not the word, not tied to it by the dictionaries
// (in either direction), with a French of their own that shares no term with its French (two right answers would be
// a trap). Sorted once by how close they are to the word (same nature, same band), so that the closest can be taken
// first and the choices look alike. Kept for the last word asked: its steps, round after round, draw from the same rivals.
const lastRivals = new WeakMap();
function rivals(word, ctx) {
  const last = lastRivals.get(ctx);
  if (last?.word === word) return last;
  const mine = normalize(word);
  const related = relatedOf(word, ctx);
  const terms = frenchTerms(meaningOf(word, ctx));
  const nature = ctx.natures?.[word]?.[0]?.nature ?? null;
  const band = ctx.words.find((w) => w.word === word)?.band ?? null;
  const fits = (entry) => {
    if (entry.key === mine || related.has(entry.key) || entry.related.has(mine)) return false;
    for (const term of entry.terms) if (terms.has(term)) return false;
    return true;
  };
  const sameNature = (entry) => nature !== null && entry.nature === nature;
  const sameBand = (entry) => band !== null && entry.band === band;
  const found = { word, fits, sameNature, both: [], natureOnly: [], bandOnly: [], other: [] };
  for (const entry of indexOf(ctx).entries) {
    if (!fits(entry)) continue;
    const n = sameNature(entry);
    const b = sameBand(entry);
    (n && b ? found.both : n ? found.natureOnly : b ? found.bandOnly : found.other).push(entry);
  }
  lastRivals.set(ctx, found);
  return found;
}

// Three wrong answers out of tiers of rivals, the closest tier first; `value` says what an answer shows (a word or
// its French) and no two answers show the same thing. null when the lists cannot give three. A tier is drawn from at
// random, only as far as needed, on a copy: the rivals of the word are left as they were.
export function wrongAnswers(tiers, value, taken, random) {
  const picked = [];
  const shown = new Set(taken);
  for (const tier of tiers) {
    const bucket = [...tier];
    for (let i = 0; i < bucket.length; i++) {
      const j = i + Math.floor(random() * (bucket.length - i));
      [bucket[i], bucket[j]] = [bucket[j], bucket[i]];
      const text = normalize(value(bucket[i]));
      if (shown.has(text)) continue;
      shown.add(text);
      picked.push(value(bucket[i]));
      if (picked.length === OPTIONS - 1) return picked;
    }
  }
  return null;
}

// The right answer among the wrong ones, at a place that does not depend on the order they were found in.
export function choices(right, wrong, random) {
  const options = shuffled([right, ...wrong], random);
  return { options, answer: options.indexOf(right) };
}

// ---- The steps ----

// One step of a kind, or null when the word does not have what the kind needs. `turn` moves along the sentences
// (another round, another attempt): the same step never comes back on the same sentence while another one exists.
export function makeStep(kind, word, ctx, { round = 1, attempt = 0 } = {}) {
  const sentences = sentencesOf(word, ctx.examples);
  const meaning = meaningOf(word, ctx);
  const turn = round - 1 + attempt;
  const sentence = (offset) => (sentences.length ? sentences[(offset + turn) % sentences.length] : null);
  const random = seeded(`${kind}/${word}/${round}/${attempt}`);
  const base = { kind, word, attempt };

  if (kind === 'read') {
    const shown = readSentences(sentences);
    return meaning || shown.length ? { ...base, meaning, sentences: shown } : null;
  }
  if (kind === 'meaning') {
    if (!meaning) return null;
    const near = rivals(word, ctx);
    const wrong = wrongAnswers([near.both, near.natureOnly, near.bandOnly, near.other], (r) => r.meaning, [normalize(meaning)], random);
    return wrong ? { ...base, sentence: sentence(2), ...choices(meaning, wrong, random) } : null;
  }
  if (kind === 'reverse' || kind === 'pick') {
    const shown = kind === 'pick' ? sentence(3) : null;
    if (kind === 'pick' ? !shown : !meaning) return null;
    // The reader's other gaps first: a wrong answer that is also worth meeting again.
    const near = rivals(word, ctx);
    const { byKey } = indexOf(ctx);
    const mine = [...new Set((ctx.gapWords ?? []).map(normalize))].map((key) => byKey.get(key)).filter((entry) => entry && near.fits(entry));
    const wrong = wrongAnswers([mine.filter(near.sameNature), mine, near.both, near.bandOnly, near.natureOnly, near.other], (r) => r.word, [normalize(word)], random);
    if (!wrong) return null;
    return kind === 'pick' ? { ...base, sentence: shown, ...choices(word, wrong, random) } : { ...base, meaning, ...choices(word, wrong, random) };
  }
  if (kind === 'type') {
    const shown = sentence(4);
    if (!shown && !meaning) return null;
    // In a sentence the word may take a form (loaded): the form and the word itself are both right, the word is what is learned.
    return { ...base, sentence: shown, meaning: shown ? null : meaning, accept: [...new Set([word, ...(shown ? [shown.form] : [])].map(normalize))] };
  }
  if (kind === 'listen') {
    // The French goes with the sound: two words can sound the same (sail, sale), the sense says which one is meant.
    return ctx.canSpeak && meaning ? { ...base, meaning, accept: [normalize(word)] } : null;
  }
  return null;
}

const ROUND_ONE = ['read', 'meaning', 'pick', 'type'];
const LATER_ROUNDS = ['reverse', 'listen', 'pick', 'type'];

// The steps of a round, without the kinds the word cannot feed. No two steps of a round ask the same thing the same way.
export function buildSteps(word, ctx, round = 1) {
  const kinds = round === 1 ? ROUND_ONE : LATER_ROUNDS;
  return kinds.map((kind) => makeStep(kind, word, ctx, { round })).filter(Boolean);
}

// ---- The tunnel: a round in progress ----

// A round on its steps. `subject` is what is learned: a word, or the id of a phrase. null when no step is a test.
export function tunnelOf(subject, steps, round) {
  if (!steps.some(isTest)) return null;
  return { subject, round, steps, index: 0, answered: null, mistakes: 0, tests: steps.filter(isTest).length, done: false };
}

// null when the word has nothing to be tested on (no sense and no sentence): the screen then only offers to mark it learned.
export function startTunnel(word, ctx, round = 1) {
  return tunnelOf(word, buildSteps(word, ctx, round), round);
}

export const currentStep = (tunnel) => (tunnel.done ? null : tunnel.steps[tunnel.index]);

// Whether the open step waits for a typed answer, a choice, or nothing: what the keyboard may do on the screen.
export function awaits(tunnel) {
  const step = currentStep(tunnel);
  if (!step) return 'none';
  if (!isTest(step) || tunnel.answered) return 'next';
  if ('options' in step) return 'choice';
  return step.tiles ? 'tiles' : 'text';
}

// Whether a value answers a step: the index of the choice for a step with choices, the text for a typed one.
// A phrase put back in order (it has tiles) is compared on its words only.
export function isCorrect(step, value) {
  if (!isTest(step)) return false;
  if ('options' in step) return Number(value) === step.answer;
  if (step.tiles) return step.accept.includes(bare(value));
  return (step.accept ?? []).includes(normalize(value));
}

// Answering the open step. A step is answered once: a second answer changes nothing. A wrong answer sends the step
// back to the end of the round, built again one attempt further (another sentence, other wrong answers). The context
// says how a step is built (`make`): a word's by default, a phrase's for a phrase (lib/learn-phrase.js).
export function answerStep(tunnel, value, ctx) {
  const step = currentStep(tunnel);
  if (!step || !isTest(step) || tunnel.answered) return tunnel;
  const correct = isCorrect(step, value);
  const make = ctx.make ?? makeStep;
  const again = correct ? null : make(step.kind, tunnel.subject, ctx, { round: tunnel.round, attempt: step.attempt + 1 });
  return {
    ...tunnel,
    steps: again ? [...tunnel.steps, again] : tunnel.steps,
    answered: { value, correct },
    mistakes: tunnel.mistakes + (correct ? 0 : 1),
  };
}

// Going on to the next step: only once a test is answered (a reading step needs no answer). After the last one the round is done.
export function nextStep(tunnel) {
  const step = currentStep(tunnel);
  if (!step || (isTest(step) && !tunnel.answered)) return tunnel;
  const index = tunnel.index + 1;
  return { ...tunnel, index, answered: null, done: index >= tunnel.steps.length };
}

// What a finished round says. Passing is finishing it: every test answered right, at the first try or when it came
// back. `flawless` is passing without a single wrong answer. The reader decides what it is worth (learned, or another round).
export function verdict(tunnel) {
  return { passed: tunnel.done, flawless: tunnel.done && tunnel.mistakes === 0, mistakes: tunnel.mistakes, tests: tunnel.tests };
}

// ---- Around the tunnel ----

// A tunnel opens on a word the reader marked: a gap, or a word learned since (to go over it again). Never on a word
// not seen yet or known at first sight: learning it would write an answer the sweep never asked for.
export function canLearn(sheet, word) {
  const status = statusOf(sheet, word);
  return status === STATUS.UNKNOWN || status === STATUS.LEARNED;
}

// The gap that follows a word in the order of its list, back to the first after the last; null when no other gap is left.
export function nextGap(words, sheet, word) {
  const left = gaps(words, sheet).map((w) => w.word).filter((w) => w !== word);
  if (!left.length) return null;
  const order = new Map(words.map((w, index) => [w.word, index]));
  const from = order.get(word) ?? -1;
  return left.find((w) => order.get(w) > from) ?? left[0];
}
