// Pure merge of two progress objects, used server-side so that two devices never erase each other's answers.
// Answers are only ever added or changed, never removed: the result holds every key of both sides.
import { LISTS, emptyProgress } from './vocab.js';
import { mergeResults, unsentResults } from './levels.js';

// For a word on both sides the most recent `at` wins (ISO strings compare chronologically); a tie keeps `incoming`.
function mergeSheets(base, incoming) {
  const words = { ...base.words };
  for (const [word, entry] of Object.entries(incoming.words)) {
    const current = words[word];
    if (!current || entry.at >= current.at) words[word] = entry;
  }
  return { ...base, words };
}

export function mergeProgress(base, incoming) {
  const lists = Object.fromEntries(LISTS.map((list) => [list, mergeSheets(base.lists[list], incoming.lists[list])]));
  // The results of the level tests: a side without any (a tab from before them) keeps the other side's.
  return { ...base, lists, phrases: mergeSheets(base.phrases, incoming.phrases), levels: mergeResults(base.levels, incoming.levels), levelRuns: mergeResults(base.levelRuns, incoming.levelRuns) };
}

// The answers of `current` the server has not acknowledged: those of a word (or phrase) that is new, or whose date
// differs from the acknowledged one. A valid progress holding only those; with nothing acknowledged (null), all of them.
export function unsentAnswers(acknowledged, current) {
  const base = acknowledged ?? emptyProgress();
  const unsentSheet = (known, now) => ({
    words: Object.fromEntries(Object.entries(now.words).filter(([word, entry]) => known.words[word]?.at !== entry.at)),
  });
  return {
    ...emptyProgress(),
    lists: Object.fromEntries(LISTS.map((list) => [list, unsentSheet(base.lists[list], current.lists[list])])),
    phrases: unsentSheet(base.phrases, current.phrases),
    levels: unsentResults(base.levels, current.levels),
    levelRuns: unsentResults(base.levelRuns, current.levelRuns),
  };
}
