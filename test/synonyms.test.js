import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { gunzipSync } from 'node:zlib';

const read = (file) => JSON.parse(readFileSync(new URL(`../data/${file}`, import.meta.url)));
const synonyms = read('synonyms.json');
const translations = read('translations.json');
const review = JSON.parse(readFileSync(new URL('../data/sources/synonym-review.json', import.meta.url)));
const oewn = JSON.parse(gunzipSync(readFileSync(new URL('../data/sources/synonyms-oewn.json.gz', import.meta.url))));
const listed = new Set([...read('words.json'), ...read('subtitles-words.json')].map((w) => w.word));

// Decisions of 22/10/2026 and 15/11/2026: only words of the lists; for the card's first sense at most 5 synonyms
// and 3 antonyms; then at most 2 other senses of the card, named by their French, 3 and 2 words each; no empty
// line, and no word twice on a card.
test('every synonym and antonym is another word of the lists, within the limits, never twice on a card', () => {
  for (const [word, { syn = [], ant = [], other = [], ...rest }] of Object.entries(synonyms)) {
    assert.ok(listed.has(word), `${word} is in no list`);
    assert.deepEqual(Object.keys(rest), [], word);
    assert.ok(syn.length || ant.length || other.length, `${word} : empty`);
    assert.ok(syn.length <= 5 && ant.length <= 3, `${word} : ${syn} / ${ant}`);
    assert.ok(other.length <= 2, `${word} : ${other.length} other senses`);
    const all = [...syn, ...ant];
    for (const group of other) {
      const { fr, syn: s = [], ant: a = [], ...more } = group;
      assert.deepEqual(Object.keys(more), [], word);
      assert.ok(translations[word].slice(1).some((sense) => sense.fr === fr), `${word} : « ${fr} » is not another sense of the card`);
      assert.ok((s.length || a.length) && s.length <= 3 && a.length <= 2, `${word} : ${s} / ${a}`);
      all.push(...s, ...a);
    }
    for (const w of all) {
      assert.ok(listed.has(w), `${word} : ${w} is in no list`);
      assert.notEqual(w, word);
    }
    assert.equal(new Set(all).size, all.length, `${word} : a word twice`);
  }
});

// Decision of 22/10/2026: the synonyms of the sense the card shows first, never of another sense.
test('grasp, fun, big: the synonyms follow the common sense of the card, not the others', () => {
  const expected = {
    grasp: { fr: 'saisir, agripper', has: ['clasp'], never: ['comprehend', 'fathom'] },
    big: { fr: 'grand, gros', has: ['large', 'small'], never: ['ample', 'adult'] },
    cold: { fr: 'froid', has: ['chilly', 'hot'], never: ['flu'] },
  };
  for (const [word, { fr, has, never }] of Object.entries(expected)) {
    assert.equal(translations[word][0].fr, fr, `${word} : the card's common sense changed, update this test`);
    const all = [...(synonyms[word]?.syn ?? []), ...(synonyms[word]?.ant ?? [])];
    for (const w of has) assert.ok(all.includes(w), `${word} : ${w} expected in ${all}`);
    for (const w of never) assert.ok(!all.includes(w), `${word} : ${w} belongs to another sense`);
  }
});

// fun "amusant" is the adjective: Wiktionary only gives synonyms to the noun (amusement), which are not its own.
test('a word whose common sense has no synonyms in Wiktionary gets none from another part of speech', () => {
  assert.equal(translations.fun[0].fr, 'amusant');
  assert.equal(synonyms.fun, undefined);
});

// Decision of 22/10/2026: never the Thesaurus pages, long lists in bulk where slang comes in.
test('no slang from the Thesaurus pages', () => {
  assert.ok(!synonyms.weed?.syn?.includes('broccoli'));
  assert.ok(!synonyms.automobile?.syn?.includes('cage'));
  assert.ok(!synonyms.happy?.syn?.includes('berserk'));
});

// Decisions of 22/10/2026 and 15/11/2026: nothing goes on a card unchecked. For the card's first sense, a word
// was read and judged right by the review, or, never judged, it is given by both sources (Wiktionary for that
// sense, Open English WordNet for the word). For another sense: Wiktionary gives it to that sense and WordNet
// gives it too. Sweep of every word shown.
test('every synonym and antonym shown was judged right by the review or is given by both sources', () => {
  const given = (word, kind, other) => (oewn[word] ?? []).some((sense) => sense[kind === 'syn' ? 2 : 3].includes(other));
  for (const [word, related] of Object.entries(synonyms)) {
    for (const kind of ['syn', 'ant']) {
      for (const other of related[kind] ?? []) {
        const verdict = review[word]?.[kind]?.[other];
        assert.notEqual(verdict, false, `${word} : ${other} (${kind}) was judged wrong`);
        assert.ok(verdict === true || given(word, kind, other), `${word} : ${other} (${kind}) neither judged right nor in both sources`);
      }
      for (const group of related.other ?? []) {
        for (const other of group[kind] ?? []) assert.ok(given(word, kind, other), `${word} : ${other} (« ${group.fr} ») is not in WordNet`);
      }
    }
  }
});

// Decision of 15/11/2026: the synonyms of another sense are shown, under that sense, never mixed with the first.
test('grasp: comprehend belongs to « comprendre », its own line', () => {
  const other = synonyms.grasp.other ?? [];
  assert.deepEqual(other.map((group) => group.fr), ['comprendre, saisir']);
  assert.ok(other[0].syn.includes('comprehend'));
});

test('the wrong ones found before the review are gone', () => {
  const wrong = { treat: 'leech', dine: 'dinner', cattle: 'neat', grave: 'lot', elder: 'geriatric', undergo: 'take' };
  for (const [word, other] of Object.entries(wrong)) {
    assert.ok(![...(synonyms[word]?.syn ?? []), ...(synonyms[word]?.ant ?? [])].includes(other), `${word} : ${other}`);
  }
});
