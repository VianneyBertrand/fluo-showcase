// The lesson on the written pronunciation (API, the alphabet between slashes in the card): what each symbol
// sounds like, explained from French, with words of the lists as examples. It covers exactly the symbols that
// data/pronunciations.json uses (checked by a test), written the way build_pronunciations.py writes them.

// Each sound: its symbol, how it sounds from French (as), a longer note when needed, and example words.
export const LESSON = [
  {
    id: 'stress',
    title: "L'accent : quelle syllabe on appuie",
    intro: "En anglais, une syllabe de chaque mot se dit plus fort et plus longuement que les autres. Le petit trait vertical se place juste avant elle. Un mot d'une seule syllabe n'en a pas.",
    sounds: [
      { symbol: 'ˈ', as: 'accent sur la syllabe qui suit', note: 'ferry /ˈfɛri/ se dit FÈ-ri, about /əˈbaʊt/ se dit a-BAOUT.', examples: ['ferry', 'about', 'water'] },
      { symbol: 'ˌ', as: 'accent secondaire, plus léger', note: "Une deuxième syllabe un peu appuyée, dans les mots longs. Le trait est en bas.", examples: ['okay', 'understand', 'information'] },
    ],
  },
  {
    id: 'vowels',
    title: 'Les voyelles',
    intro: "C'est là que l'anglais diffère le plus du français : il distingue des voyelles que le français confond. sheep /ʃip/ (mouton) et ship /ʃɪp/ (bateau) ne se disent pas pareil.",
    sounds: [
      { symbol: 'i', as: 'i de « lit », un peu long', examples: ['see', 'eat', 'sheep'] },
      { symbol: 'ɪ', as: 'i bref et relâché, presque é', note: 'La bouche se détend : ni le i français, ni le é. sit /sɪt/ ≠ seat /sit/.', examples: ['sit', 'ship', 'big'] },
      { symbol: 'ɛ', as: 'è de « mère »', examples: ['bed', 'yes', 'ferry'] },
      { symbol: 'æ', as: 'entre a et è, bouche grande ouverte', note: 'Ouvre la bouche comme pour a, et dis è. cat /kæt/, pas « catte ».', examples: ['cat', 'bad', 'man'] },
      { symbol: 'ɑ', as: 'a de « pâte », ouvert et grave', note: 'En américain, beaucoup de o écrits se disent ainsi : hot /hɑt/, not /nɑt/.', examples: ['father', 'hot', 'car'] },
      { symbol: 'ɔ', as: 'o ouvert de « port »', examples: ['law', 'thought', 'four'] },
      { symbol: 'ʊ', as: 'ou bref et relâché', note: 'book /bʊk/ ≠ boot /but/.', examples: ['book', 'good', 'put'] },
      { symbol: 'u', as: 'ou de « fou »', examples: ['food', 'you', 'blue'] },
      { symbol: 'ʌ', as: 'a bref et sourd, entre a et eu', note: 'Le son de cup /kʌp/ : bouche peu ouverte, son court. Souvent écrit u ou o.', examples: ['cup', 'love', 'but'] },
      { symbol: 'ə', as: 'e de « le », faible et rapide', note: "La voyelle la plus fréquente de l'anglais, jamais accentuée : n'importe quelle lettre peut se réduire à ce son.", examples: ['about', 'banana', 'sofa'] },
      { symbol: 'ɚ', as: 'ə suivi du r américain, d\'un seul coup', note: 'Non accentué, en fin de mot surtout (-er, -or).', examples: ['water', 'mother', 'doctor'] },
      { symbol: 'ɝ', as: 'eu de « peur » avec le r américain', note: 'Le même son que ɚ, mais accentué : bird, word, her.', examples: ['bird', 'word', 'her'] },
    ],
  },
  {
    id: 'diphthongs',
    title: 'Les voyelles doubles',
    intro: 'Deux symboles collés : une voyelle qui glisse vers une autre dans la même syllabe.',
    sounds: [
      { symbol: 'eɪ', as: 'é qui glisse vers i, « eille »', examples: ['day', 'name', 'okay'] },
      { symbol: 'aɪ', as: 'aï, comme « aïe »', examples: ['my', 'time', 'I'] },
      { symbol: 'ɔɪ', as: 'oï, comme « cow-boy »', examples: ['boy', 'voice', 'enjoy'] },
      { symbol: 'aʊ', as: 'aou, comme « miaou »', examples: ['now', 'house', 'about'] },
      { symbol: 'oʊ', as: 'o qui glisse vers ou', note: 'Jamais un o tout seul comme en français : go /ɡoʊ/.', examples: ['go', 'no', 'phone'] },
    ],
  },
  {
    id: 'traps',
    title: 'Les consonnes pièges',
    intro: "Elles n'existent pas en français, ou s'y lisent autrement.",
    sounds: [
      { symbol: 'θ', as: 'langue entre les dents, on souffle', note: 'Comme un s, mais la langue entre les dents. Ni s, ni f.', examples: ['think', 'three', 'thought'] },
      { symbol: 'ð', as: 'langue entre les dents, avec la voix', note: 'Comme un z, la langue entre les dents. Ni z, ni d.', examples: ['the', 'this', 'mother'] },
      { symbol: 'r', as: 'r américain, langue recourbée', note: "La langue se recourbe vers l'arrière sans rien toucher ; rien à voir avec le r du fond de la gorge. Après une voyelle, il s'entend toujours : car /kɑr/.", examples: ['red', 'very', 'car'] },
      { symbol: 'h', as: 'souffle audible, jamais muet', note: 'Comme pour embuer une vitre. hat et at sont deux mots différents.', examples: ['he', 'house', 'hat'] },
      { symbol: 'j', as: 'y de « yeux », jamais le j de « jour »', examples: ['yes', 'you', 'use'] },
      { symbol: 'w', as: 'ou de « oui »', examples: ['we', 'water', 'one'] },
      { symbol: 'ŋ', as: 'ng de « parking », sans g à la fin', examples: ['sing', 'thing', 'long'] },
      { symbol: 'ʃ', as: 'ch de « chat »', examples: ['she', 'ship', 'nation'] },
      { symbol: 'ʒ', as: 'j de « jour »', note: 'Rare, au milieu des mots : usually, television.', examples: ['usually', 'television', 'measure'] },
      { symbol: 'tʃ', as: 'tch de « tchèque »', examples: ['church', 'chair', 'watch'] },
      { symbol: 'dʒ', as: 'dj de « djinn »', note: 'Le j et le g doux anglais se disent ainsi : job, page.', examples: ['job', 'page', 'judge'] },
    ],
  },
  {
    id: 'plain',
    title: 'Les consonnes comme en français',
    intro: 'Elles se lisent comme en français, à deux détails près : s se dit toujours « ss », et ɡ toujours « gu ».',
    sounds: [
      { symbol: 'p', as: 'comme en français', examples: ['pen'] },
      { symbol: 'b', as: 'comme en français', examples: ['big'] },
      { symbol: 't', as: 'comme en français', note: 'Entre deux voyelles, l\'américain l\'adoucit presque en d : water.', examples: ['time', 'water'] },
      { symbol: 'd', as: 'comme en français', examples: ['day'] },
      { symbol: 'k', as: 'comme en français', examples: ['cat'] },
      { symbol: 'ɡ', as: 'g de « gare », toujours dur', examples: ['go', 'big'] },
      { symbol: 'f', as: 'comme en français', examples: ['five'] },
      { symbol: 'v', as: 'comme en français', examples: ['very'] },
      { symbol: 's', as: 'ss, jamais z', examples: ['see', 'house'] },
      { symbol: 'z', as: 'comme en français', note: 'Souvent écrit s : is, was, easy.', examples: ['zoo', 'easy'] },
      { symbol: 'm', as: 'comme en français', examples: ['man'] },
      { symbol: 'n', as: 'comme en français', examples: ['no'] },
      { symbol: 'l', as: 'comme en français', note: 'En fin de mot, plus sombre, la langue un peu en arrière : feel.', examples: ['love', 'feel'] },
    ],
  },
];

export const LESSON_TITLE = 'Lire la prononciation';
export const LESSON_INTRO = "Entre les barres obliques, chaque symbole note un son, et toujours le même : c'est l'alphabet phonétique international (API), ici pour l'anglais américain. Le mot se lit symbole par symbole, de gauche à droite. L'icône son à côté de chaque exemple le fait entendre.";

/** The word taken apart when the lesson is not opened from one. */
export const DEFAULT_WORD = 'ferry';

export const LESSON_CREDIT = 'Prononciations : {wiktionary} (CC BY-SA 4.0, via kaikki.org).';
const SOUNDS = LESSON.flatMap((group) => group.sounds);
// Longest first, so that /tʃ/ is one sound and not t then ʃ.
const SYMBOLS = SOUNDS.map((s) => s.symbol).sort((a, b) => b.length - a.length);

export const soundOf = (symbol) => SOUNDS.find((s) => s.symbol === symbol);

// /ˈfɛri/ -> ['ˈ', 'f', 'ɛ', 'r', 'i']. A character the lesson does not know comes out alone.
export function tokenize(ipa) {
  const text = String(ipa ?? '').replace(/^\/|\/$/g, '');
  const tokens = [];
  for (let i = 0; i < text.length; ) {
    const symbol = SYMBOLS.find((s) => text.startsWith(s, i)) ?? text[i];
    tokens.push(symbol);
    i += symbol.length;
  }
  return tokens;
}

export const anchor = (symbol) => `son-${[...symbol].map((c) => c.codePointAt(0).toString(16)).join('-')}`;

const VOWELS = new Set(LESSON.filter((g) => g.id === 'vowels' || g.id === 'diphthongs').flatMap((g) => g.sounds.map((s) => s.symbol)));
const STRESS = new Set(['ˈ', 'ˌ']);

// The sounds of a pronunciation, each saying whether it is part of what a line of the lesson shows: the sound, and for
// a stress mark the start of the syllable it stresses, up to its vowel (/ˈfɛ/): a lone mark would hardly show.
export function marksOf(ipa, highlight) {
  const tokens = tokenize(ipa);
  const marked = new Set();
  tokens.forEach((t, i) => {
    if (t !== highlight) return;
    marked.add(i);
    if (!STRESS.has(t)) return;
    for (let j = i + 1; j < tokens.length && !STRESS.has(tokens[j]); j++) {
      marked.add(j);
      if (VOWELS.has(tokens[j])) break;
    }
  });
  return tokens.map((text, i) => ({ text, marked: marked.has(i) }));
}
