import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { LESSON, tokenize, soundOf, marksOf } from '../lib/ipa.js';

const pronunciations = JSON.parse(readFileSync(new URL('../data/pronunciations.json', import.meta.url)));

// Decision of 22/10/2026: the lesson explains every symbol a card can show, so no card has a symbol left unexplained.
test('every symbol of every pronunciation of the lists is explained in the lesson', () => {
  const unexplained = {};
  for (const [word, ipa] of Object.entries(pronunciations)) {
    for (const token of tokenize(ipa)) if (!soundOf(token)) (unexplained[token] ??= []).push(word);
  }
  assert.deepEqual(unexplained, {});
});

test('every example of the lesson is a word of the lists that has the sound it illustrates', () => {
  for (const { sounds } of LESSON) {
    for (const { symbol, examples } of sounds) {
      for (const word of examples) {
        assert.ok(pronunciations[word], `${symbol} : ${word} has no pronunciation`);
        assert.ok(tokenize(pronunciations[word]).includes(symbol), `${symbol} : ${word} ${pronunciations[word]}`);
      }
    }
  }
});

test('a pronunciation is read sound by sound, double sounds kept whole', () => {
  assert.deepEqual(tokenize('/ˈfɛri/'), ['ˈ', 'f', 'ɛ', 'r', 'i']);
  assert.deepEqual(tokenize('/tʃɝtʃ/'), ['tʃ', 'ɝ', 'tʃ']);
  assert.deepEqual(tokenize('/ˌoʊˈkeɪ/'), ['ˌ', 'oʊ', 'ˈ', 'k', 'eɪ']);
  assert.equal(new Set(LESSON.flatMap((g) => g.sounds.map((s) => s.symbol))).size, LESSON.flatMap((g) => g.sounds).length, 'each symbol once');
});

test('in the examples, the sound is highlighted; a stress mark with the syllable it stresses', () => {
  const shown = (ipa, sound) => marksOf(ipa, sound).map(({ text, marked }) => (marked ? `[${text}]` : text)).join('');
  assert.equal(shown('/ˈfɛri/', 'ˈ'), '[ˈ][f][ɛ]ri');
  assert.equal(shown('/əˈbaʊt/', 'ˈ'), 'ə[ˈ][b][aʊ]t');
  assert.equal(shown('/ˈfɛri/', 'r'), 'ˈfɛ[r]i');
});
