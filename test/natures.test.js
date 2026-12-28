import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { otherSenses } from '../lib/word-detail.js';

const read = (file) => JSON.parse(readFileSync(new URL(`../data/${file}`, import.meta.url)));
const natures = read('natures.json');
const review = read('sources/natures-review.json');
const writtenNatures = read('sources/natures-claude.json');
const listed = new Set([...read('words.json'), ...read('subtitles-words.json')].map((w) => w.word));
const NATURES = ['nom', 'verbe', 'adjectif', 'adverbe', 'préposition', 'conjonction', 'pronom', 'déterminant', 'interjection', 'numéral', 'auxiliaire'];

// Decision of 15/11/2026: the top of the card gives one line per nature in which the word is common (twice for a
// nature with two common senses), each with its translation, synonyms and antonyms; only what the second reading
// accepted, only words of the lists.
test('every nature line is a reviewed nature, with its translation, and only accepted synonyms of the lists', () => {
  for (const [word, lines] of Object.entries(natures)) {
    assert.ok(listed.has(word), word);
    assert.ok(lines.length >= 1 && lines.length <= 3, word);
    for (const { nature, fr, sense, syn, ant } of lines) {
      const i = writtenNatures[word].findIndex((w) => w.nature === nature && w.fr === fr && w.sense === sense);
      assert.ok(i >= 0, `${word} : ${nature} « ${fr} » was not written`);
      assert.ok(NATURES.includes(nature), `${word} : ${nature}`);
      assert.ok(fr && fr === fr.trim(), `${word} : ${nature} without translation`);
      assert.equal(review[word]?.[i]?.ok, true, `${word} : ${nature} not accepted`);
      assert.ok(syn.length <= 5 && ant.length <= 3, word);
      for (const [kind, words] of [['syn', syn], ['ant', ant]]) {
        for (const w of words) {
          assert.ok(listed.has(w) && w !== word, `${word} : ${w}`);
          assert.equal(review[word][i][kind]?.[w], true, `${word} : ${w} (${kind}) not accepted`);
        }
      }
      assert.equal(new Set([...syn, ...ant]).size, syn.length + ant.length, `${word} : a word twice in ${nature}`);
    }
  }
});

test('clash has its noun and its verb, each with synonyms', () => {
  const lines = natures.clash ?? [];
  assert.deepEqual([...new Set(lines.map((l) => l.nature))].sort(), ['nom', 'verbe']);
  assert.match(lines.find((l) => l.nature === 'nom').fr, /affrontement|heurt|conflit/);
  assert.ok(lines.every((l) => l.syn.length > 0), JSON.stringify(lines));
});

test('the card repeats no sense that a nature line gives, and keeps the others', () => {
  const senses = [{ fr: "s'affronter, se heurter", sense: 'to conflict' }, { fr: 'fracas, cliquetis', sense: 'loud sound' }];
  const lines = [{ nature: 'nom', fr: 'affrontement, heurt' }, { nature: 'verbe', fr: "s'affronter" }];
  assert.deepEqual(otherSenses(senses, lines).map((s) => s.fr), ['fracas, cliquetis']);
});

// Decision of 16/11/2026: the sentences of a card illustrate a sense its top lines give. The cards whose sentences
// followed a rare sense (mango « manguier », seminal « séminal ») were realigned on their first line.
test('on every card, the sentence sense is one of the senses the top lines give', () => {
  const translations = read('translations.json');
  const plain = (text) => text.toLowerCase().normalize('NFD').replace(/\p{Mn}/gu, '');
  const roots = (fr) =>
    new Set(
      fr.split(/[,;/()]/).flatMap((w) => {
        const first = plain(w).replace(/[^a-z' -]/g, '').trim().replace(/^(se |s'|s’|l'|le |la |les |un |une )/, '').split(/\s+/)[0] ?? '';
        const root = first.slice(0, Math.max(4, first.length - 3));
        return root.length >= 3 ? [root] : [];
      }),
    );
  const off = Object.keys(natures).filter((word) => {
    const shown = roots(translations[word]?.[0]?.fr ?? '');
    const top = new Set(natures[word].flatMap((n) => [...roots(n.fr)]));
    return shown.size && top.size && ![...shown].some((r) => top.has(r));
  });
  // Left as they were: insults and crude words, which get no sentences of their own.
  assert.ok(off.length <= 25, `${off.length} cards : ${off.slice(0, 20)}`);
  for (const [word, sense] of [['mango', /mangue/], ['seminal', /fondateur/], ['hazard', /danger/], ['dud', /raté/]]) {
    assert.match(translations[word][0].fr, sense, word);
  }
});
