// Counts the answers of a stored progress object, shared by the sync and migration scripts.
import { migrateProgress, LISTS } from '../lib/vocab.js';

// Answers across all word lists and the phrase sheet, whatever the stored version: online answers that are only
// phrase answers still count, so a push never replaces them without --force.
export const countAnswers = (stored) => {
  if (!stored) return 0;
  const progress = migrateProgress(stored);
  const words = LISTS.reduce((sum, list) => sum + Object.keys(progress.lists[list].words).length, 0);
  return words + Object.keys(progress.phrases.words).length;
};
