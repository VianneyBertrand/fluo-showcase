import { test } from 'node:test';
import assert from 'node:assert/strict';
import { emptyProgress, setStatus, withSheet, withPhraseSheet, isValidProgress, STATUS } from '../lib/vocab.js';
import { mergeProgress } from '../lib/merge.js';

const D1 = '2026-11-01T00:00:00.000Z';
const D2 = '2026-11-02T00:00:00.000Z';

const answer = (progress, list, word, status, at) => withSheet(progress, list, setStatus(progress.lists[list], word, status, at));
const phrase = (progress, id, status, at) => withPhraseSheet(progress, setStatus(progress.phrases, id, status, at));

test('merging into an empty account keeps every visitor answer', () => {
  let v = answer(emptyProgress(), 'nation', 'stare', STATUS.KNOWN, D1);
  v = answer(v, 'subtitles', 'door', STATUS.UNKNOWN, D1);
  v = phrase(v, 'p1', STATUS.LEARNED, D2);
  const merged = mergeProgress(emptyProgress(), v);
  assert.deepEqual(merged, v);
  assert.ok(isValidProgress(merged));
});

test('merging nothing changes nothing', () => {
  let a = answer(emptyProgress(), 'nation', 'stare', STATUS.KNOWN, D1);
  a = phrase(a, 'p1', STATUS.UNKNOWN, D1);
  const merged = mergeProgress(a, emptyProgress());
  assert.deepEqual(merged, a);
  assert.ok(isValidProgress(merged));
});

test('answers on different words are all kept', () => {
  const a = answer(emptyProgress(), 'nation', 'stare', STATUS.KNOWN, D1);
  const b = phrase(answer(emptyProgress(), 'nation', 'door', STATUS.UNKNOWN, D1), 'p1', STATUS.KNOWN, D1);
  const merged = mergeProgress(a, b);
  assert.equal(merged.lists.nation.words.stare.status, STATUS.KNOWN);
  assert.equal(merged.lists.nation.words.door.status, STATUS.UNKNOWN);
  assert.equal(merged.phrases.words.p1.status, STATUS.KNOWN);
  assert.ok(isValidProgress(merged));
});

test('the same word answered twice: the later answer wins, whichever side it comes from', () => {
  const older = answer(emptyProgress(), 'nation', 'stare', STATUS.KNOWN, D1);
  const newer = answer(emptyProgress(), 'nation', 'stare', STATUS.UNKNOWN, D2);
  for (const merged of [mergeProgress(older, newer), mergeProgress(newer, older)]) {
    assert.deepEqual(merged.lists.nation.words.stare, { status: STATUS.UNKNOWN, at: D2 });
    assert.ok(isValidProgress(merged));
  }
});

test('a tie keeps the incoming answer', () => {
  const base = answer(emptyProgress(), 'nation', 'stare', STATUS.KNOWN, D1);
  const incoming = answer(emptyProgress(), 'nation', 'stare', STATUS.UNKNOWN, D1);
  const merged = mergeProgress(base, incoming);
  assert.equal(merged.lists.nation.words.stare.status, STATUS.UNKNOWN);
  assert.ok(isValidProgress(merged));
});

test('phrase answers follow the same rule as words', () => {
  const older = phrase(emptyProgress(), 'p1', STATUS.KNOWN, D1);
  const newer = phrase(emptyProgress(), 'p1', STATUS.UNKNOWN, D2);
  assert.equal(mergeProgress(newer, older).phrases.words.p1.status, STATUS.UNKNOWN);
  assert.equal(mergeProgress(older, newer).phrases.words.p1.status, STATUS.UNKNOWN);
});

test('the inputs are not modified', () => {
  const a = answer(emptyProgress(), 'nation', 'stare', STATUS.KNOWN, D1);
  const b = answer(emptyProgress(), 'nation', 'stare', STATUS.UNKNOWN, D2);
  const copies = [structuredClone(a), structuredClone(b)];
  mergeProgress(a, b);
  assert.deepEqual([a, b], copies);
});
