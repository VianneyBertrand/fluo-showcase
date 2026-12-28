// The words shown in Storybook are real ones: a translation or a sentence is never made up, not even for an example.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const json = (path) => JSON.parse(readFileSync(new URL(`../${path}`, import.meta.url), 'utf8'));
const FILES = { ipa: 'pronunciations', natures: 'natures', senses: 'translations', synonyms: 'synonyms', forms: 'forms', examples: 'examples' };

test('the words of the stories are those of data/', () => {
  const words = Object.entries(json('web/src/fixtures/words.json'));
  assert.ok(words.length);
  for (const [field, file] of Object.entries(FILES)) {
    const data = json(`data/${file}.json`);
    for (const [word, details] of words) assert.deepEqual(details[field], data[word], `${word}: ${field}`);
  }
});

test('the gaps of the stories and tests are words and phrases of data/', () => {
  const { words, library } = json('web/src/fixtures/gaps.json');
  const all = json('data/words.json');
  const phrases = json('data/phrases.json');
  for (const word of words) assert.deepEqual(word, all.find((w) => w.word === word.word));
  for (const key of ['families', 'acts', 'situations', 'phrases']) {
    for (const entry of library[key]) assert.deepEqual(entry, phrases[key].find((e) => e.id === entry.id), `${key}: ${entry.id}`);
  }
});
