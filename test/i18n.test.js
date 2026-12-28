import { test, afterEach } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { EN } from '../lib/i18n-en.js';
import { t, setLang, getLang, initialLang, num, pct, plural } from '../lib/i18n.js';
import { interfaceTexts } from '../scripts/i18n-keys.mjs';
import { withLabels, libraryLists, listInfo, listsOfPhrase } from '../lib/phrases.js';
import { emptySheet, STATUS, setStatus } from '../lib/vocab.js';
import { readHeadline } from '../lib/band-page.js';
import { phraseHeadline } from '../lib/phrase-page.js';
import { gapsHeadline } from '../lib/gaps-page.js';

const read = (path) => JSON.parse(readFileSync(new URL(`../${path}`, import.meta.url)));
const LIBRARY = read('data/phrases.json');
const LABELS = read('data/phrases-en.json');

afterEach(() => setLang('fr'));

// Decision of 27/11/2026: the interface exists in French and in English. Every text of it, found in the sources,
// has its English: none missing, none left over from a text that is gone.
test('every text of the interface has its English, and the dictionary holds nothing else', () => {
  const texts = interfaceTexts();
  assert.ok(texts.size > 250);
  const missing = [...texts].filter((text) => !(text in EN));
  assert.deepEqual(missing, []);
  const unused = Object.keys(EN).filter((text) => !texts.has(text));
  assert.deepEqual(unused, []);
});

test('a text and its English have the same holes and the same tags', () => {
  const holes = (text) => [...text.matchAll(/\{(\w+)\}/g)].map((m) => m[1]).sort();
  const tags = (text) => [...text.matchAll(/<\/?(\w+)/g)].map((m) => m[1]).sort();
  for (const [fr, en] of Object.entries(EN)) {
    assert.ok(en.trim() || fr.trim() === '', `empty English for ${fr}`);
    assert.deepEqual(holes(en), holes(fr), fr);
    assert.deepEqual(tags(en), tags(fr), fr);
  }
});

// Decision of 27/11/2026: English on a first visit, even for a French browser (more immersive, and readable at once
// by an English-speaking employer); the choice made on this device is kept.
test('the language on arrival: the one chosen before, else English whatever the browser', () => {
  assert.equal(initialLang('en'), 'en');
  assert.equal(initialLang('fr'), 'fr');
  for (const missing of [null, undefined, '', 'de', 'FR']) assert.equal(initialLang(missing), 'en');
  assert.equal(initialLang(null, ['fr-FR', 'fr']), 'en'); // a French browser: still English
});

test('a text in each language: holes filled, numbers and shares written the way each language does', () => {
  assert.equal(t('Tranche {band}k, page {page} sur {pages}', { band: 4, page: 2, pages: 10 }), 'Tranche 4k, page 2 sur 10');
  assert.equal(num(3300), '3 300');
  assert.equal(pct(0.98), '98 %');
  assert.equal(plural(3, 'lacune', 'lacunes'), '3 lacunes');
  setLang('en');
  assert.equal(getLang(), 'en');
  assert.equal(t('Tranche {band}k, page {page} sur {pages}', { band: 4, page: 2, pages: 10 }), 'Band 4k, page 2 of 10');
  assert.equal(num(3300), '3,300');
  assert.equal(pct(0.98), '98%');
  assert.equal(plural(1, 'lacune', 'lacunes'), '1 gap');
  assert.equal(t('a text that is not in the dictionary'), 'a text that is not in the dictionary');
  assert.equal(setLang('de'), 'fr', 'an unknown language falls back to French');
});

// The phrase lists keep their phrases, their order and their French; only their names change.
test('every situation, family and intention has an English name, and two intentions never share one', () => {
  for (const kind of ['situations', 'families', 'acts']) {
    assert.deepEqual(Object.keys(LABELS[kind]).sort(), LIBRARY[kind].map((x) => x.id).sort(), kind);
    for (const item of LIBRARY[kind]) {
      assert.ok(LABELS[kind][item.id].label, `${kind} ${item.id}`);
      assert.equal(Boolean(LABELS[kind][item.id].description), Boolean(item.description), `${kind} ${item.id}: a description for a description`);
    }
  }
  const acts = Object.values(LABELS.acts).map((a) => a.label.toLowerCase());
  assert.equal(new Set(acts).size, acts.length);
});

test('the library in English: same phrases, same lists and counts, English names everywhere they show', () => {
  const english = withLabels(LIBRARY, LABELS);
  assert.equal(english.phrases, LIBRARY.phrases);
  const sheet = setStatus(emptySheet(), LIBRARY.phrases[0].id, STATUS.UNKNOWN, '2026-11-27T10:00:00.000Z');
  const fr = libraryLists(LIBRARY, sheet);
  const en = libraryLists(english, sheet);
  assert.deepEqual(en.map(({ label, description, ...rest }) => rest), fr.map(({ label, description, ...rest }) => rest));
  for (const list of en) {
    const names = LABELS[list.kind === 'situation' ? 'situations' : 'families'][list.id];
    assert.equal(list.label, names.label);
  }
  const act = LIBRARY.acts[0];
  assert.equal(listInfo(english, 'act', act.id).label, LABELS.acts[act.id].label);
  assert.equal(listInfo(english, 'act', act.id).back.label, LABELS.families[act.family].label);
  for (const phrase of LIBRARY.phrases.slice(0, 50)) {
    for (const list of listsOfPhrase(english, phrase).filter((l) => l.kind !== 'frame')) {
      assert.ok(Object.values(LABELS).some((names) => names[list.id]?.label === list.label), list.id);
    }
  }
});

// The French a learner reads (the meaning of a phrase, of a word) stays French; the French of the interface does not
// show on an English screen. The screens themselves are swept in web/src/app.test.tsx; here, the heads that lib/ writes.
test('the English heads of the screens hold no French text of the interface', () => {
  const french = Object.entries(EN)
    .filter(([fr, en]) => fr !== en && fr.replace(/\{\w+\}/g, '').trim().length > 7 && !/[{<]/.test(fr))
    .map(([fr]) => fr);
  setLang('en');
  const texts = [
    Object.values(readHeadline({ seen: 3300, total: 9998, gaps: 163 })).join(' '),
    Object.values(phraseHeadline({ seen: 120, total: 2375, gaps: 14 })).join(' '),
    Object.values(phraseHeadline({ seen: 0, total: 2375, gaps: 0 })).join(' '),
    Object.values(gapsHeadline({ total: 163, learned: 9 })).join(' '),
    Object.values(gapsHeadline({ total: 0, learned: 0 })).join(' '),
  ];
  for (const text of texts) {
    for (const fr of french) assert.ok(!text.includes(fr), `« ${fr} » on an English screen`);
  }
});
