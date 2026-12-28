// Pure vocabulary logic, shared by the browser (web/src/) and the tests.
// Each word list has its own answer sheet: progress.lists[list].words[word]. The same word answered in
// one list says nothing about the other (decision of 21/10/2026). Everything shown is derived from the sheet.
// Most functions below take a sheet ({ words }), not the whole progress.
// The results of the level tests (B2, C1) sit next to the sheets, under `levels` (lib/levels.js, decision of 19/12/2026).
import { isValidResults, isValidRuns } from './levels.js';

// 100 words a page (decision of 21/10/2026, was 50).
export const PAGE_SIZE = 100;
export const BANDS = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10];

// nation    = Paul Nation's BNC/COCA word families, by bands of 1000, alphabetical inside a band
// subtitles = SUBTLEX-US, words ranked one by one by how often they are said in films and TV series
export const LISTS = ['nation', 'subtitles'];

// known   = recognised during the sweep
// unknown = a gap, waiting to be reviewed
// learned = was a gap, then marked as learned in the review list
export const STATUS = { KNOWN: 'known', UNKNOWN: 'unknown', LEARNED: 'learned' };

export function emptySheet() {
  return { words: {} };
}

export function emptyProgress() {
  return { version: 2, lists: Object.fromEntries(LISTS.map((list) => [list, emptySheet()])), phrases: emptySheet(), levels: {}, levelRuns: {} };
}

// Version 1 held a single sheet: the Nation answers. Nothing is lost moving to version 2.
export function migrateProgress(stored) {
  if (!stored) return emptyProgress();
  if (stored.version === 1) return { ...emptyProgress(), lists: { ...emptyProgress().lists, nation: { words: stored.words } } };
  // Answers stored before the phrases existed have no phrase sheet: give them an empty one.
  // Answers stored before the level tests have no results: give them none.
  return { ...stored, lists: { ...emptyProgress().lists, ...stored.lists }, phrases: stored.phrases ?? emptySheet(), levels: stored.levels ?? {}, levelRuns: stored.levelRuns ?? {} };
}

export function sheetOf(progress, list) {
  return progress.lists[list];
}

export function withSheet(progress, list, sheet) {
  return { ...progress, lists: { ...progress.lists, [list]: sheet } };
}

// Phrase answers live in their own sheet, next to the lists and not inside them: LISTS, statusAcross and
// bandStats only ever see words, so a phrase id can never be mistaken for a word.
export function phraseSheet(progress) {
  return progress.phrases;
}

export function withPhraseSheet(progress, sheet) {
  return { ...progress, phrases: sheet };
}

export function statusOf(sheet, word) {
  return sheet.words[word]?.status ?? null;
}

// What the reader knows of a word, whichever list holds it. Answers are kept per list (decision of 21/10/2026):
// a word marked unknown in one of them is a gap, even if the other counts it as known.
export function statusAcross(progress, word) {
  const found = LISTS.map((list) => statusOf(sheetOf(progress, list), word));
  return [STATUS.UNKNOWN, STATUS.LEARNED, STATUS.KNOWN].find((status) => found.includes(status)) ?? null;
}

export function setStatus(sheet, word, status, now) {
  return { ...sheet, words: { ...sheet.words, [word]: { status, at: now } } };
}

// Nation's list is alphabetical inside a band: a fixed shuffle spreads the letters across pages, so the
// first pages of a band already give a fair estimate of it. A ranked list keeps its order, most used first.
export function bandOrder(words, band) {
  const inBand = words.filter((w) => w.band === band);
  if (inBand.every((w) => typeof w.rank === 'number')) return inBand.sort((a, b) => a.rank - b.rank).map((w) => w.word);
  const list = inBand.map((w) => w.word);
  const random = mulberry32(band * 7919);
  for (let i = list.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [list[i], list[j]] = [list[j], list[i]];
  }
  return list;
}

export function pagesOf(order, size = PAGE_SIZE) {
  const pages = [];
  for (let i = 0; i < order.length; i += size) pages.push(order.slice(i, i + size));
  return pages;
}

export function isPageDone(sheet, page) {
  return page.every((word) => statusOf(sheet, word) !== null);
}

// First page with an unseen word; the last page when the band is finished.
export function nextPageIndex(sheet, pages) {
  const index = pages.findIndex((page) => !isPageDone(sheet, page));
  return index === -1 ? pages.length - 1 : index;
}

// The clicks a page opens with: its words already answered unknown. A page can be partly answered when the
// list changes (new words slip in): without this, validating it would turn those gaps into known words.
export function selectionFor(sheet, page) {
  return new Set(page.filter((word) => statusOf(sheet, word) === STATUS.UNKNOWN));
}

// The clicks on a page not validated yet: clicking a word adds it to the gaps, clicking it again takes it out.
export function toggled(selected, word) {
  const next = new Set(selected);
  next.has(word) ? next.delete(word) : next.add(word);
  return next;
}

// Where the sweep of a list resumes: the first band that still has words to see, the first band once all are seen.
export function resumeBand(stats) {
  return (stats.find((s) => s.seen < s.total) ?? stats[0]).band;
}

// One step per page of a band, for the exercise header: answered or not, and which one is open.
export function pageSteps(sheet, pages, openIndex) {
  return pages.map((page, index) => ({ index, done: isPageDone(sheet, page), open: index === openIndex }));
}

// Score of a page: its answers once validated, else the clicks so far (the words left unclicked will count as known).
export function pageTally(sheet, page, selected) {
  const done = isPageDone(sheet, page);
  const unknown = page.filter((word) => (done ? statusOf(sheet, word) === STATUS.UNKNOWN : selected.has(word))).length;
  return { done, unknown, known: page.length - unknown };
}

// Validating a page: the clicked words are gaps, every other word is known.
// A word already learned stays learned unless it is clicked again.
export function validatePage(sheet, page, unknownWords, now) {
  const unknown = new Set(unknownWords);
  const words = { ...sheet.words };
  for (const word of page) {
    if (unknown.has(word)) words[word] = { status: STATUS.UNKNOWN, at: now };
    else if (words[word]?.status !== STATUS.LEARNED) words[word] = { status: STATUS.KNOWN, at: now };
  }
  return { ...sheet, words };
}

// Clicking a word on a page already validated: a gap becomes known; a known or learned word becomes a gap.
export function toggleWord(sheet, word, now) {
  const next = statusOf(sheet, word) === STATUS.UNKNOWN ? STATUS.KNOWN : STATUS.UNKNOWN;
  return setStatus(sheet, word, next, now);
}

// knownRate = share of the seen words that were known at first sight.
// Learning a gap later does not raise it: it measures where the vocabulary stood, not the review work.
export function bandStats(words, sheet) {
  return BANDS.map((band) => {
    const stats = { band, total: 0, seen: 0, known: 0, unknown: 0, learned: 0 };
    for (const w of words) {
      if (w.band !== band) continue;
      stats.total++;
      const status = statusOf(sheet, w.word);
      if (status) {
        stats.seen++;
        stats[status]++;
      }
    }
    stats.knownRate = stats.seen ? stats.known / stats.seen : null;
    return stats;
  });
}

// Gaps to review, in the order of the list: most frequent band first (Nation), most used word first (subtitles).
export function gaps(words, sheet, status = STATUS.UNKNOWN) {
  return words.filter((w) => statusOf(sheet, w.word) === status);
}

function isValidSheet(sheet) {
  if (!sheet || typeof sheet.words !== 'object' || sheet.words === null) return false;
  const allowed = new Set(Object.values(STATUS));
  return Object.values(sheet.words).every((entry) => entry && allowed.has(entry.status) && typeof entry.at === 'string');
}

// Only version 2 is written; version 1 is read through migrateProgress.
// The phrase sheet is required: a progress is never written without it, so phrase answers can never be erased.
export function isValidProgress(value) {
  if (!value || value.version !== 2 || typeof value.lists !== 'object' || value.lists === null) return false;
  const lists = Object.keys(value.lists);
  // A tab from before the level tests sends no `levels` key: valid, and the results stored stay (lib/merge.js). A
  // `levels` key that is there must be valid.
  return lists.length === LISTS.length && LISTS.every((list) => isValidSheet(value.lists[list])) && isValidSheet(value.phrases)
    && (!('levels' in value) || isValidResults(value.levels))
    && (!('levelRuns' in value) || isValidRuns(value.levelRuns));
}

// A tab still running the page from before the phrases sends a valid progress with no `phrases` key at all.
// Its words must be saved and the phrase answers kept: the server fills in the phrase sheet it already stores
// (lib/handlers.js). Only that one defect: a `phrases` key that is there must be valid, and every word list is required.
export function lacksOnlyPhraseSheet(value) {
  if (!value || typeof value !== 'object' || Array.isArray(value) || 'phrases' in value) return false;
  return isValidProgress({ ...value, phrases: emptySheet() });
}

function mulberry32(seed) {
  return function () {
    seed |= 0;
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
