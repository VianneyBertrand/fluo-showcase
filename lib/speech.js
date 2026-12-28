// Saying a word aloud with the browser's own voice (speechSynthesis): free, no server, American English
// (decision of 22/10/2026). Which voices exist depends on the device; this picks the most natural one.

export const ACCENT = 'en-US';

// Voices that every Mac lists as en-US but that sing, whisper or sound like a robot. Their names are translated
// into the Mac's language (Bubbles is "Bulles" on a French Mac, checked on 22/10/2026): both are listed.
const NOVELTY = new Set([
  'albert', 'bad news', 'bahh', 'bells', 'boing', 'bubbles', 'cellos', 'good news', 'jester', 'organ',
  'superstar', 'trinoids', 'whisper', 'wobble', 'zarvox', 'deranged', 'hysterical', 'pipe organ',
  'mauvaises nouvelles', 'bonnes nouvelles', 'bouffon', 'bulles', 'cloches', 'murmure', 'orgue', 'trinoïdes',
  'violoncelles', 'fred', 'junior', 'kathy', 'ralph', 'eddy', 'flo', 'grandma', 'grandpa', 'reed', 'rocko',
  'sandy', 'shelley',
]);
// Natural voices known by name, the preferred first: Mac and iPhone, Chrome, Windows.
const KNOWN = [
  'samantha', 'ava', 'allison', 'susan', 'zoe', 'tom', 'evan', 'nathan', 'aaron', 'nicky',
  'google us english', 'aria', 'jenny', 'guy', 'zira',
];

const langOf = (voice) => String(voice.lang ?? '').replace('_', '-').toLowerCase();
const baseName = (voice) => voice.name.toLowerCase().replace(/\s*\(.*\)$/, '').replace(/^microsoft\s+/, '').replace(/\s+online$/, '').trim();
const isNovelty = (voice) => NOVELTY.has(baseName(voice));

function score(voice) {
  const name = voice.name.toLowerCase();
  let points = 0;
  if (/premium|natural|neural/.test(name)) points += 4;
  if (/enhanced/.test(name)) points += 3;
  const known = KNOWN.indexOf(baseName(voice));
  if (known >= 0) points += 2 + (KNOWN.length - known) / (KNOWN.length + 1); // between 2 and 3, in list order
  if (voice.default) points += 1;
  return points;
}

// The best American voice, else the best English one; never a novelty voice when another exists.
// null when the device has no English voice: the utterance is then said with the browser's default.
export function pickVoice(voices) {
  const english = voices.filter((v) => langOf(v).startsWith('en'));
  const american = english.filter((v) => langOf(v) === ACCENT.toLowerCase());
  const usable = (group) => group.filter((v) => !isNovelty(v));
  const pool = [usable(american), usable(english), english].find((group) => group.length) ?? [];
  return pool.length ? pool.reduce((best, v) => (score(v) > score(best) ? v : best)) : null;
}
