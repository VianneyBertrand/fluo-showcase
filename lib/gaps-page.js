// The head of the Lacunes screen (decision of 27/11/2026): as the Mots and the Phrases screens open on what was read
// and what was highlighted, the Lacunes screen opens on what is left to review and what was learned since.
// A pure function from the counts to a sentence; the screen only places it.
import { t, num } from './i18n.js';

// total: what is left to review, the figure of the sidebar and the dashboard (gapCounts); learned: what was learned
// since, words and phrases (learnedCounts).
// count is the figure to highlight (null when nothing is left), lead what follows it, rest the second line (or null).
export function gapsHeadline({ total, learned }) {
  const rest = learned ? t('{n} appris depuis.', { n: num(learned) }) : null;
  if (!total) return { count: null, lead: t('Rien à revoir.'), rest };
  return { count: num(total), lead: t('à revoir.'), rest };
}
