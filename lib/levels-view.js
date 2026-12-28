// The words of the level tests (lib/levels.js) that several screens say: the names of the levels and the sets, the head
// of the overview, a date, a count of mistakes. Pure functions from the data to strings; web/src/levels/ places them.
// The explanation of a question is in English, with its French a touch away (decision of 19/12/2026).
import { t, num, getLang } from './i18n.js';

// A title kept in the data in both languages.
export const label = (text) => (typeof text === 'string' ? text : text[getLang()] ?? text.fr);
export const dateText = (at) => new Date(at).toLocaleDateString(getLang() === 'en' ? 'en-US' : 'fr-FR', { day: 'numeric', month: 'short' });
export const mistakesText = (n) => (n ? t(n > 1 ? '{n} erreurs' : '{n} erreur', { n: num(n) }) : t('sans faute'));
export const setName = (set) => t('Série {n}', { n: num(set.number) });
export const LEVEL_NAME = { b2: 'B2', c1: 'C1' };

// What the screen says first, as the Mots and Phrases screens do: what was done, then what is left to know.
export function levelHeadline(view, level) {
  if (!view.done) return { lead: level === 'b2' ? t('{n} séries pour être sûr de ton B2.', { n: num(view.total) }) : t('{n} séries pour viser le C1.', { n: num(view.total) }), count: null, rest: null };
  const lead = t(view.done > 1 ? '{done} séries faites sur {total}.' : '{done} série faite sur {total}.', { done: num(view.done), total: num(view.total) });
  if (!view.mistakes) return { lead, count: null, rest: t('Aucune erreur.') };
  return { lead, count: num(view.mistakes), rest: view.mistakes > 1 ? t('erreurs.') : t('erreur.') };
}

// What a level is for, said once above its sets.
export const ABOUT = {
  b2: () => t("Les bases du B2, à maîtriser sans hésiter : un test de niveau les vérifie d'abord, et un examinateur les entend tout de suite. Chaque série mélange une question par règle : rien ne dit quelle règle est en jeu. La règle et son explication viennent après ta réponse. Seul ton dernier essai compte."),
  c1: () => t("Ce qu'un test de niveau vérifie au C1. Chaque série mélange une question par règle, comme le vrai test : rien ne dit quelle règle est en jeu. La règle et son explication viennent après ta réponse. Seul ton dernier essai compte."),
};
