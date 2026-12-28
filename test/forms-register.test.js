import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const read = (file) => JSON.parse(readFileSync(new URL(`../data/${file}`, import.meta.url)));
const forms = read('forms.json');
const register = read('register.json');
const listed = new Set([...read('words.json'), ...read('subtitles-words.json')].map((w) => w.word));
const LABELS = ['Passé et participe', 'Passé', 'Participe', 'Pluriel', 'Comparatif', 'Superlatif'];

// The spellings a rule gives, as in scripts/build_forms.py: a form one of them gives is guessable.
function regular(word, suffix) {
  const found = new Set([word + suffix]);
  const vowel = (c) => 'aeiou'.includes(c);
  if (word.endsWith('e') && suffix[0] === 'e') found.add(word + suffix.slice(1));
  if (word.length > 1 && word.endsWith('y') && !vowel(word.at(-2))) found.add(word.slice(0, -1) + 'i' + (suffix === 's' ? 'es' : suffix));
  if (word.length > 2 && !vowel(word.at(-1)) && !'wxy'.includes(word.at(-1)) && vowel(word.at(-2)) && !vowel(word.at(-3))) found.add(word + word.at(-1) + suffix);
  if (word.endsWith('c')) found.add(word + 'k' + suffix);
  if (suffix === 's' && /(s|x|z|ch|sh|o)$/.test(word)) found.add(word + 'es');
  return found;
}
const SUFFIX = { 'Passé et participe': 'ed', Passé: 'ed', Participe: 'ed', Pluriel: 's', Comparatif: 'er', Superlatif: 'est' };

// Decision of 15/11/2026: only the forms a learner cannot guess; nothing for a regular word.
test('forms: only words of the lists, per nature, known labels in order, at least one form no rule gives', () => {
  for (const [word, byNature] of Object.entries(forms)) {
    assert.ok(listed.has(word), word);
    for (const [nature, slots] of Object.entries(byNature)) {
      assert.ok(['verbe', 'nom', 'adjectif'].includes(nature), `${word} : ${nature}`);
      const labels = slots.map(([label]) => label);
      assert.deepEqual(labels, LABELS.filter((l) => labels.includes(l)), `${word} : ${labels}`);
      const fits = { verbe: ['Passé et participe', 'Passé', 'Participe'], nom: ['Pluriel'], adjectif: ['Comparatif', 'Superlatif'] }[nature];
      assert.ok(labels.every((l) => fits.includes(l)), `${word} : ${labels} under ${nature}`);
      const unguessable = slots.some(([label, words]) => words.some((w) => !regular(word, SUFFIX[label]).has(w)));
      assert.ok(unguessable, `${word} : ${JSON.stringify(slots)} are all regular`);
      for (const [label, words] of slots) {
        assert.ok(words.length >= 1 && words.every((w) => /^[a-z]+$/.test(w)), `${word} : ${words}`);
        if (label === 'Pluriel') assert.ok(!words.includes(word), `${word} : an uncountable noun has no plural line`);
      }
    }
  }
  const expected = {
    weep: { verbe: [['Passé et participe', ['wept']]] },
    go: { verbe: [['Passé', ['went']], ['Participe', ['gone']]] },
    mouse: { nom: [['Pluriel', ['mice']]] },
    child: { nom: [['Pluriel', ['children']]] },
    good: { adjectif: [['Comparatif', ['better']], ['Superlatif', ['best']]] },
  };
  for (const [word, byNature] of Object.entries(expected)) {
    for (const [nature, slots] of Object.entries(byNature)) assert.deepEqual(forms[word]?.[nature], slots, `${word} ${nature}`);
  }
  for (const word of ['stop', 'travel', 'try', 'box', 'dust', 'charisma']) assert.equal(forms[word], undefined, `${word} : nothing to learn`);
});

// Decision of 15/11/2026: at least three times as frequent in texts as in speech (two, the measure of the lesson
// plan, labelled half of a band). Bookish words keep it, everyday speech never gets it.
test('the written-language label goes to bookish words, never to everyday speech', () => {
  for (const [word, value] of Object.entries(register)) {
    assert.ok(listed.has(word), word);
    assert.equal(value, 'written', word);
  }
  for (const word of ['undergo', 'undertake', 'foster', 'cite', 'shrug', 'senate', 'shore']) assert.equal(register[word], 'written', word);
  for (const word of ['okay', 'yeah', 'hey', 'mom', 'guy', 'kid', 'stuff', 'damn', 'wanna', 'hardware', 'nod', 'oven', 'weep']) assert.equal(register[word], undefined, word);
});
