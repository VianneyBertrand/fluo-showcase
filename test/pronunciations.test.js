import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const read = (file) => JSON.parse(readFileSync(new URL(`../data/${file}`, import.meta.url)));
const pronunciations = read('pronunciations.json');
const translations = read('translations.json');
const lists = { nation: read('words.json'), subtitles: read('subtitles-words.json') };

// Decision of 22/10/2026: written like a learners' dictionary (Cambridge), not like Wiktionary's notes.
test('every pronunciation is one American IPA between slashes, written the learners\' way', () => {
  const words = new Set(Object.values(lists).flat().map((w) => w.word));
  for (const [word, ipa] of Object.entries(pronunciations)) {
    assert.ok(words.has(word), `${word} is in no list`);
    assert.match(ipa, /^\/[^/\[\],\s]+\/$/, `${word} : ${ipa}`);
    assert.doesNotMatch(ipa, /[ɹ.̯͜͡-]/, `${word} : ${ipa}`);
  }
});

test('the accent is American, not British', () => {
  assert.equal(pronunciations.tomato, '/təˈmeɪtoʊ/');
  assert.equal(pronunciations.grasp, '/ɡræsp/');
  assert.match(pronunciations.water, /ɚ\/$/, 'the r of water is heard');
  assert.match(pronunciations.either, /ɚ\/$/);
});

// A word written the same but said two ways takes the pronunciation of the sense shown first in its card.
test('use, live, record: the pronunciation follows the common sense of the card', () => {
  const expected = {
    use: { utiliser: '/juz/', utilité: '/jus/', usage: '/jus/' },
    live: { vivre: '/lɪv/', habiter: '/lɪv/' },
    record: { record: '/ˈrɛkɚd/', enregistrer: '/rɪˈkɔrd/' },
    tear: { larme: '/tɪr/', déchirer: '/tɛr/' },
    lead: { mener: '/lid/', plomb: '/lɛd/' },
  };
  for (const [word, byFrench] of Object.entries(expected)) {
    const common = translations[word][0].fr.split(', ')[0];
    assert.ok(byFrench[common], `${word} : common sense ${common} not covered by this test`);
    assert.equal(pronunciations[word], byFrench[common], `${word} (${common})`);
  }
});

test('almost every frequent word has its written pronunciation', () => {
  for (const [name, words] of Object.entries(lists)) {
    const first = words.filter((w) => w.band === 1);
    const missing = first.filter((w) => !pronunciations[w.word]).map((w) => w.word);
    assert.ok(missing.length <= first.length * 0.03, `${name}, 1000 premiers : ${missing.length} sans prononciation (${missing.slice(0, 20).join(', ')})`);
  }
});

// Decision of 22/10/2026: the word said alone, the way the voice says it, so the strong form of the small words.
test('the small words are written in their strong form, not the weak one', () => {
  const strong = { in: '/ɪn/', you: '/ju/', to: '/tu/', the: '/ði/', that: '/ðæt/', do: '/du/', and: '/ænd/', can: '/kæn/' };
  for (const [word, ipa] of Object.entries(strong)) assert.equal(pronunciations[word], ipa, word);
});

test('a one-syllable word has no stress mark; a longer one keeps it', () => {
  for (const [word, ipa] of Object.entries(pronunciations)) {
    const syllables = ipa.match(/aɪ|eɪ|ɔɪ|aʊ|oʊ|[aeiouyæɑɔəɚɛɝɪʊʌ]/g) ?? [];
    if (syllables.length <= 1) assert.doesNotMatch(ipa, /[ˈˌ]/, `${word} : ${ipa}`);
  }
  assert.equal(pronunciations.live, '/lɪv/');
  assert.equal(pronunciations.lion, '/ˈlaɪən/');
});

test('Wiktionary\'s traps: British spelling, months, dialects, weak forms tagged American, names', () => {
  assert.equal(pronunciations.colour, '/ˈkʌlɚ/', 'colour is said like color');
  assert.equal(pronunciations.january, '/ˈdʒænjuˌɛri/', 'months are capitalised in Wiktionary');
  assert.equal(pronunciations.ball, '/bɔl/', 'not /bɒl/, a Canadian dialect "of the US"');
  assert.equal(pronunciations.okay, '/ˌoʊˈkeɪ/', 'the General American note, not the British one');
  assert.equal(pronunciations.nose, '/noʊz/', 'General American only in phonetic brackets');
  assert.equal(pronunciations.four, '/fɔr/', 'Wiktionary writes /foɹ/');
  assert.equal(pronunciations.lion, '/ˈlaɪən/', 'not taken for the British vowel of near');
  assert.equal(pronunciations.food, '/fud/', 'not /fʊd/, "US, dialectal; Ottawa Valley"');
  assert.equal(pronunciations.camp, '/kæmp/', 'Wiktionary writes /ˈkeə̯mp/');
  assert.equal(pronunciations.coin, '/kɔɪn/', 'Wiktionary writes /koɪn/');
  assert.equal(pronunciations.weird, '/wɪrd/', 'one syllable, not /ˈwiɚd/');
  assert.equal(pronunciations.air, '/ɛr/', 'Wiktionary writes /ˈɛəɹ/');
  assert.equal(pronunciations.barrier, '/ˈbæriɚ/', 'two syllables there: ri-er');
});
