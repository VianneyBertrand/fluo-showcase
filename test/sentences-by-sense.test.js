import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
import { sentencesOf, readSentences, makeStep } from '../lib/learn.js';
import { bySense } from '../lib/word-detail.js';

// Decisions of 19/12/2026 (docs/specs/2026-12-19-phrases-par-sens.md): every common sense of a word has at least two
// sentences, ten at most per word, grouped by sense on the card under a label; « Apprendre » reads 3 or 4 of them.
const read = (file) => JSON.parse(readFileSync(new URL(`../data/${file}`, import.meta.url)));
const optional = (file) => (existsSync(new URL(`../data/${file}`, import.meta.url)) ? read(file) : {});
const examples = read('examples.json');
const written = optional('sources/senses-claude.json');
const review = optional('sources/senses-review.json');
const MOST = 10;
const AT_LEAST = 2;

// [[meaning, count]] of a word's sentences, in order: consecutive sentences of one sense are one group.
const groups = (list) =>
  list.reduce((out, e) => (out.length && out.at(-1)[0] === e.meaning ? (out.at(-1)[1]++, out) : [...out, [e.meaning, 1]]), []);

test('no word has more than ten sentences', () => {
  const over = Object.entries(examples).filter(([, list]) => list.length > MOST).map(([w, list]) => `${w} : ${list.length}`);
  assert.deepEqual(over.slice(0, 20), []);
});

test('a word shown by sense gives each sense at least two sentences, together, five senses at most', () => {
  const wrong = [];
  for (const [word, list] of Object.entries(examples)) {
    if (!list.some((e) => 'meaning' in e)) continue;
    if (!list.every((e) => typeof e.meaning === 'string' && e.meaning)) { wrong.push(`${word} : a sentence without its sense`); continue; }
    const found = groups(list);
    const names = found.map(([m]) => m);
    if (new Set(names).size !== names.length) wrong.push(`${word} : the sentences of one sense are not together (${names})`);
    for (const [meaning, count] of found) if (count < AT_LEAST) wrong.push(`${word} : « ${meaning} » has ${count} sentence`);
    if (found.length > MOST / AT_LEAST) wrong.push(`${word} : ${found.length} senses`);
    if (list.some((e) => 'line' in e)) wrong.push(`${word} : a sentence still follows a top line`);
  }
  assert.deepEqual(wrong.slice(0, 20), []);
});

// Only what the second reader kept is shown: a sense it refused, a sentence it refused, never.
test('every sense the second reader kept, with two kept sentences, is on the card, in the written order', () => {
  const wrong = [];
  for (const [word, senses] of Object.entries(written)) {
    const verdicts = review[word];
    if (!verdicts) continue;
    const kept = senses
      .map((sense, i) => ({ sense, verdict: verdicts[i] }))
      .filter(({ sense, verdict }) => verdict?.ok && sense.sentences.filter((_, j) => verdict.sentences?.[j]).length >= AT_LEAST)
      .map(({ sense }) => sense.fr);
    // No kept sense with two sentences yet: the card keeps its sentences of before, without senses.
    if (!(examples[word] ?? []).some((e) => e.meaning)) { if (kept.length) wrong.push(`${word} : ${kept} not shown`); continue; }
    const shown = groups(examples[word]).map(([m]) => m);
    // In the written order, and only kept senses. A kept sense can still be missing: the build drops a sentence
    // whose word it cannot find in bold or that is a near copy of another, and a sense left with one sentence waits
    // to be completed (build_examples.py --senses-needs lists it).
    let at = 0;
    for (const m of shown) {
      const found = kept.indexOf(m, at);
      if (found < 0) { wrong.push(`${word} : « ${m} » not kept, or out of order (${kept})`); break; }
      at = found + 1;
    }
    if (kept.length && !shown.length) wrong.push(`${word} : no sense shown of ${kept}`);
  }
  assert.deepEqual(wrong.slice(0, 20), []);
});

test('reading a word shows the first sentence of each sense, four at most, at least three when there are three', () => {
  const s = (meaning, n) => ({ en: `${meaning} ${n}`, meaning });
  const titles = (list) => list.map((e) => e.en);
  const five = [s('a', 1), s('a', 2), s('b', 1), s('b', 2), s('c', 1), s('c', 2), s('d', 1), s('d', 2), s('e', 1), s('e', 2)];
  assert.deepEqual(titles(readSentences(five)), ['a 1', 'b 1', 'c 1', 'd 1']);
  // Kept in their order, so the sentences of one sense stay under one label.
  assert.deepEqual(titles(readSentences([s('a', 1), s('a', 2), s('a', 3), s('b', 1), s('b', 2)])), ['a 1', 'a 2', 'b 1']);
  assert.deepEqual(titles(readSentences([s('a', 1), s('a', 2)])), ['a 1', 'a 2']);
  const plain = [1, 2, 3, 4, 5].map((n) => ({ en: `p ${n}` }));
  assert.deepEqual(titles(readSentences(plain)), ['p 1', 'p 2', 'p 3']);
  assert.deepEqual(readSentences([]), []);
});

test('every word reads between three and four sentences when it has three, each sense of the first four once', () => {
  const ctx = { examples, natures: read('natures.json'), translations: read('translations.json') };
  const wrong = [];
  for (const word of Object.keys(examples)) {
    const all = sentencesOf(word, examples);
    const step = makeStep('read', word, ctx);
    const shown = step?.sentences ?? [];
    if (shown.length < Math.min(3, all.length) || shown.length > 4) wrong.push(`${word} : ${shown.length} of ${all.length}`);
    const senses = [...new Set(all.map((e) => e.meaning).filter(Boolean))].slice(0, 4);
    const missing = senses.filter((m) => !shown.some((e) => e.meaning === m));
    if (missing.length) wrong.push(`${word} : « ${missing} » not read`);
  }
  assert.deepEqual(wrong.slice(0, 20), []);
});

test('the sentences of a card are grouped under their sense, in order; without a sense, one group with no label', () => {
  const sentence = (en, meaning) => ({ en, meaning });
  assert.deepEqual(
    bySense([sentence('They treated him well.', 'traiter'), sentence('Treat others kindly.', 'traiter'), sentence('Doctors treated the wound.', 'soigner')]).map((g) => [g.meaning, g.sentences.length]),
    [['traiter', 2], ['soigner', 1]],
  );
  assert.deepEqual(bySense([{ en: 'He grasped it.' }, { en: 'Grasp it.' }]).map((g) => [g.meaning, g.sentences.length]), [[null, 2]]);
});

test('treat shows « soigner » among its senses, each with at least two sentences', { skip: !examples.treat?.some((e) => e.meaning) && 'pilot data not built yet' }, () => {
  const found = groups(examples.treat);
  assert.ok(found.some(([m]) => /soign/.test(m)), `treat : ${found.map(([m]) => m)}`);
  assert.ok(found.length >= 3, `treat : ${found.length} senses`);
});

// Decision of 19/12/2026, evening: a common phrasal verb counts as a sense of its verb,
// labelled « figure out : comprendre », the verb and its particle first. It is shown like any other sense.
const PHRASAL = /^([a-z]+)((?: [a-z]+){1,2}) : \S/;
test('a common phrasal verb is a sense of its verb: figure out, wake up, grow up', { skip: !Object.values(examples).some((l) => l.some((e) => PHRASAL.test(e.meaning ?? ''))) && 'phrasal senses not built yet' }, () => {
  for (const [word, particle] of [['figure', 'out'], ['wake', 'up'], ['grow', 'up']]) {
    const labels = groups(examples[word] ?? []).map(([m]) => m);
    assert.ok(labels.some((m) => m.startsWith(`${word} ${particle} : `)), `${word} : ${labels}`);
  }
  // Every phrasal label names its own verb (as written, or a form of it: woke up is still « wake up »).
  const wrong = Object.entries(examples).flatMap(([word, list]) =>
    groups(list).map(([m]) => m).filter((m) => PHRASAL.test(m) && m.split(' ')[0] !== word).map((m) => `${word} : ${m}`));
  assert.deepEqual(wrong, []);
});
