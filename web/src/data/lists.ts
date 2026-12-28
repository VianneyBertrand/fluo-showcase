import { num, t, tx } from '../../../lib/i18n.js';
import { MILESTONES } from '../../../lib/milestones.js';
import type { ListId } from './types';

/** What each word list is, in the words of the page. */
export const LIST_INFO: Record<ListId, { label: string; inText: string; short: string; about: string; note: string }> = {
  nation: {
    label: tx('Liste de Nation'),
    inText: tx('la liste de Nation'),
    short: 'Nation',
    about: '',
    note: tx("Liste BNC/COCA de Paul Nation\u00a0: les familles de mots de l'anglais, des plus fréquentes aux plus rares, par tranche de 1\u202f000. La référence pour situer un niveau."),
  },
  subtitles: {
    label: tx('Sous-titres'),
    inText: tx('la liste des sous-titres'),
    short: tx('Sous-titres'),
    about: tx("Les mots les plus dits dans les sous-titres de 8\u202f388 films et séries américains, du plus courant au plus rare\u00a0: l'anglais qu'on entend."),
    note: tx('Liste SUBTLEX-US\u00a0: les mots classés un par un selon leur fréquence dans les sous-titres, par tranche de 1\u202f000.'),
  },
};

export const METHOD = tx('Cent mots par page\u00a0: tu surlignes ceux que tu ne connais pas, les autres comptent comme connus.');

/** « mots 3 001 à 4 000 ». */
export const bandRange = (band: number) => t('mots {from} à {to}', { from: num((band - 1) * 1000 + 1), to: num(band * 1000) });

export const milestones = MILESTONES as Record<number, { tag: string; text: string; sources: string[] }>;

/** The tag of a milestone of Nation's list, in the language chosen (« Romans 95 % »). */
export const tagOf = (band: number) => t(milestones[band]?.tag ?? '').replace(' %', '\u00a0%');

export const roundTo = (n: number, step: number) => Math.round(n / step) * step;

export interface Level {
  known: number;
  reached: number;
  next: number | null;
  nextAt: number;
  missing: number;
}

/** The next milestone of Nation's list and what is missing to reach it: one sentence, on the dashboard and on Mots. */
export const nextMilestoneText = (at: Level | null) =>
  at?.next
    ? t("Prochain palier à {at} familles ({tag})\u00a0: il t'en manque environ {missing}.", { at: num(at.nextAt), tag: tagOf(at.next).toLowerCase(), missing: num(Math.max(50, roundTo(at.missing, 50))) })
    : '';
