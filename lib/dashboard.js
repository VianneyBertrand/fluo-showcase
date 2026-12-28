// Where the reader stands, in figures: what the dashboard, the sidebar and the Lacunes screen show (decision of
// 26/11/2026). Pure functions from the answers to numbers: every screen that shows one of these figures takes it
// from here, so the same thing is never counted two ways.
import { STATUS, statusOf, gaps, resumeBand } from './vocab.js';
import { standing } from './milestones.js';
import { phraseGaps, libraryLists } from './phrases.js';

// What is left to review, as the Lacunes screen lists it: the gaps of the chosen word list, then the phrase gaps.
// The badge of the sidebar, the dashboard and the head of the Lacunes screen all show `total`.
// words: the chosen list; sheet: its answers; library: the phrases; phrases: the phrase answers.
export function gapCounts({ words, sheet, library, phrases }) {
  const inWords = gaps(words, sheet).length;
  const inPhrases = phraseGaps(library, phrases).length;
  return { words: inWords, phrases: inPhrases, total: inWords + inPhrases };
}

// What was learned since, as the Lacunes screen lists it in its two closed blocks: the words of the chosen list that
// were gaps and are learned, then the phrases. The head of the Lacunes screen shows `total`.
export function learnedCounts({ words, sheet, library, phrases }) {
  const inWords = gaps(words, sheet, STATUS.LEARNED).length;
  const inPhrases = phraseGaps(library, phrases, STATUS.LEARNED).length;
  return { words: inWords, phrases: inPhrases, total: inWords + inPhrases };
}

// How far the sweep of a word list went. stats = bandStats(...).
export function sweepProgress(stats) {
  const seen = stats.reduce((sum, s) => sum + s.seen, 0);
  const total = stats.reduce((sum, s) => sum + s.total, 0);
  return { seen, total, started: seen > 0, finished: total > 0 && seen === total, band: resumeBand(stats) };
}

// The level, on Nation's list only (the milestones count word families): the known families estimated by standing(),
// how many milestones that estimate reaches, the next one and what is missing to reach it. A milestone is reached
// when the estimate covers every family up to its band: the figures of lib/milestones.js assume exactly that.
// null when no word has been seen.
export function level(stats) {
  const where = standing(stats);
  if (!where) return null;
  let upTo = 0;
  let reached = 0;
  for (const s of stats) {
    upTo += s.total;
    if (where.known >= upTo) reached = s.band;
    else break;
  }
  const next = stats.find((s) => s.band === reached + 1) ?? null;
  const nextAt = next ? stats.filter((s) => s.band <= next.band).reduce((sum, s) => sum + s.total, 0) : null;
  return { known: where.known, reached, next: next ? next.band : null, nextAt, missing: next ? nextAt - where.known : 0 };
}

// How far the phrases went, each phrase counted once whatever the lists it serves, and where to go on: the first
// situation with a phrase left to see, then the first family. next is null when nothing is left (or nothing exists).
export function phraseProgress(library, sheet) {
  const total = library.phrases.length;
  const seen = library.phrases.filter((p) => statusOf(sheet, p.id) !== null).length;
  const lists = libraryLists(library, sheet);
  const open = (kind) => lists.find((list) => list.kind === kind && list.seen < list.total);
  const next = open('situation') ?? open('family') ?? null;
  return { seen, total, started: seen > 0, finished: total > 0 && seen === total, next: next ? { kind: next.kind, id: next.id, label: next.label } : null };
}

// The first gaps of a list, in its order: the most frequent, the ones met most often.
export function topGaps(words, sheet, count) {
  return gaps(words, sheet).slice(0, count).map((w) => w.word);
}
