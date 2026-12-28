// What knowing each band of Nation's list opens up, from corpus studies. Shown under the bars (tag) and for
// the open band (text). Each figure assumes every band up to this one is known, proper nouns included.
// The studies used Nation's BNC lists (2006), close to the BNC/COCA list swept here.
// Only Nation's list: the subtitles list counts words one by one, not families, so these figures do not apply.

export const SOURCES = {
  nation2006: {
    label: 'Nation 2006',
    url: 'https://www.wgtn.ac.nz/lals/resources/paul-nations-resources/paul-nations-publications/publications/documents/2006-How-large-a-vocab.pdf',
  },
  webbMovies: { label: 'Webb & Rodgers 2009, films', url: 'https://doi.org/10.1093/applin/amp010' },
  webbTv: { label: 'Webb & Rodgers 2009, télévision', url: 'https://doi.org/10.1111/j.1467-9922.2009.00509.x' },
  schmitt2014: {
    label: 'Schmitt & Schmitt 2014',
    url: 'https://www.norbertschmitt.co.uk/_files/ugd/5f2482_cd19ecc5ed2942fc8cc67dd38f2d7c04.pdf',
  },
};

// 95 % of the words known = about 1 unknown word in 20; 98 % = 1 in 50, the level taken for comprehension
// without help (Nation 2006).
export const MILESTONES = {
  1: {
    tag: 'Les bases',
    text: "Les mots les plus courants : à eux seuls, environ 80 % des mots de n'importe quel texte ou conversation.",
    sources: ['nation2006'],
  },
  2: {
    tag: 'Oral 89 %',
    text: "Avec les 2 000 premières familles : 89 % des mots d'une conversation, 88 % d'un roman. On saisit le sujet, mais un mot sur dix échappe.",
    sources: ['nation2006'],
  },
  3: {
    tag: 'Films 95 %',
    text: "Fin du vocabulaire courant. Avec 3 000 familles : 95 % des mots d'une conversation, d'un film ou d'une série. Un mot inconnu sur 20 : on suit l'histoire, avec effort.",
    sources: ['nation2006', 'webbMovies', 'webbTv', 'schmitt2014'],
  },
  4: {
    tag: 'Romans 95 %',
    text: "Avec 4 000 familles : 95 % des mots d'un roman ou d'un journal. La lecture devient possible, avec un mot inconnu sur 20.",
    sources: ['nation2006'],
  },
  5: {
    tag: 'Polars 98 %',
    text: "Avec 5 000 familles : les drames, les polars et les films d'horreur passent à 98 %, un mot inconnu sur 50. C'est le seuil retenu pour comprendre sans aide.",
    sources: ['schmitt2014', 'webbMovies'],
  },
  6: {
    tag: 'Films 98 %',
    text: "Avec 6 000 familles : 98 % des mots des films américains. Environ 1,6 mot inconnu par minute, contre 3,9 à 95 %.",
    sources: ['webbMovies', 'schmitt2014'],
  },
  7: {
    tag: 'Séries 98 %',
    text: "Avec 7 000 familles : 98 % des mots des séries télé et d'une conversation spontanée, sans aide.",
    sources: ['webbTv', 'nation2006'],
  },
  8: {
    tag: 'Presse 98 %',
    text: "Avec 8 000 familles : 98 % des mots d'un journal et du journal télévisé.",
    sources: ['nation2006', 'schmitt2014'],
  },
  9: {
    tag: 'Romans 98 %',
    text: "Avec 9 000 familles : 98 % des mots d'un roman. Fin des mots de fréquence moyenne : de quoi lire et écouter presque tout sans aide.",
    sources: ['nation2006', 'schmitt2014'],
  },
  10: {
    tag: 'Mots rares',
    text: "Au-delà de 9 000 : les mots rares. Les tranches 10k à 14k réunies couvrent moins de 1 % d'un texte écrit. Elles servent surtout pour les films de guerre et d'animation, qui demandent jusqu'à 10 000 familles pour 98 %.",
    sources: ['nation2006', 'schmitt2014'],
  },
};

// Where the sweep stands: known families estimated from each band started (its known rate times its size:
// a band's pages are shuffled, so its first pages already speak for the whole band), up to the last band started.
// Bands not started count for nothing. null when no word has been seen.
export function standing(stats) {
  const started = stats.filter((s) => s.seen > 0);
  if (!started.length) return null;
  const upTo = Math.max(...started.map((s) => s.band));
  const known = started.reduce((sum, s) => sum + s.knownRate * s.total, 0);
  const total = stats.filter((s) => s.band <= upTo).reduce((sum, s) => sum + s.total, 0);
  return { known: Math.round(known), total, upTo };
}
