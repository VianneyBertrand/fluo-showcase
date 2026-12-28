import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { webSources } from '../scripts/web-files.mjs';

// Decision of 27/11/2026: the app has two verbs, read and highlight. A word or a phrase is « lu », never « vu »,
// on every screen: the dashboard, Mots, the exercise, the phrase lists.
test('no screen says « vu » for a word or a phrase that was read', () => {
  const lib = readdirSync(new URL('../lib/', import.meta.url)).filter((name) => name.endsWith('.js')).map((name) => `../lib/${name}`);
  for (const file of [...lib, ...webSources().map((name) => `../${name}`)]) {
    const text = readFileSync(new URL(file, import.meta.url), 'utf8');
    const found = text.match(/(?<![\p{L}])vue?s?(?![\p{L}])/giu);
    assert.equal(found, null, `${file} says « ${found?.[0]} »`);
  }
});
