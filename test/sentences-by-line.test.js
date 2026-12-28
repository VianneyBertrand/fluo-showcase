import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const read = (file) => JSON.parse(readFileSync(new URL(`../data/${file}`, import.meta.url)));
const natures = read('natures.json');
const examples = read('examples.json');
const picks = read('sources/examples-lines.json');
const WANTED = 5;

// The top lines of a card, one per French (yellow: « jaune » adjective and noun is one line): [index, French].
const distinctLines = (lines) => {
  const seen = new Set();
  return lines.flatMap((line, i) => (line.fr && !seen.has(line.fr) ? (seen.add(line.fr), [[i, line.fr]]) : []));
};

// Decision of 27/11/2026 (outlet showed five sentences of « exutoire », none of « magasin d'usine » or « prise de
// courant »): a card whose top lines give several senses shows one sentence per line, in the order of the lines,
// then fills the remaining places with the sense its sentences followed until then. Each sentence says which line it
// shows, and the sentence of every other line is one a second reader kept (data/sources/examples-lines.json).
test('every card shows one sentence per top line, in their order, then its first sense', () => {
  const wrong = [];
  let cards = 0;
  for (const [word, list] of Object.entries(examples)) {
    // Shown by sense since 19/12/2026 (test/sentences-by-sense.test.js): no longer by top line.
    if (list.some((e) => 'meaning' in e)) continue;
    const lines = distinctLines(natures[word] ?? []);
    if (lines.length < 2) {
      if (list.some((e) => 'line' in e)) wrong.push(`${word} : a line on a card with one line`);
      continue;
    }
    cards++;
    const own = picks[word] ?? {};
    const illustrated = lines.filter(([, fr]) => !own[fr]?.none); // an insult line the reader chose not to illustrate
    const block = list.slice(0, illustrated.length);
    if (block.map((e) => e.line).join() !== illustrated.map(([i]) => i).join()) {
      wrong.push(`${word} : lines ${list.map((e) => e.line)} for ${illustrated.map(([i]) => i)}`);
      continue;
    }
    const primary = block.filter((e) => !own[natures[word][e.line].fr]);
    if (primary.length !== 1) wrong.push(`${word} : ${primary.length} lines without a chosen sentence`);
    for (const e of block) {
      const pick = own[natures[word][e.line].fr];
      if (pick && (pick.source !== e.source || (pick.source === 'claude' && pick.en !== e.en))) {
        wrong.push(`${word} : « ${e.en} » is not the sentence kept for « ${natures[word][e.line].fr} »`);
      }
    }
    if (list.slice(illustrated.length).some((e) => e.line !== primary[0]?.line)) wrong.push(`${word} : the rest is not its first sense`);
    if (list.length > WANTED) wrong.push(`${word} : ${list.length} sentences`);
  }
  const bySense = Object.values(examples).filter((list) => list.some((e) => 'meaning' in e)).length;
  assert.ok(cards + bySense > 3000, `${cards} cards with several lines, ${bySense} shown by sense`);
  assert.deepEqual(wrong.slice(0, 20), []);
});

test('outlet shows the vent, the factory shop and the socket, in the order of its lines, then the vent again', () => {
  const lines = examples.outlet.map((e) => natures.outlet[e.line].fr);
  assert.deepEqual(lines, ['exutoire, débouché', "magasin d'usine, point de vente", 'prise de courant', 'exutoire, débouché', 'exutoire, débouché']);
  assert.match(examples.outlet[2].fr, /prise/);
});

// The chosen sentences were read twice: each is a Tatoeba sentence or a written one with its translation, or a
// refusal with its reason, and every one belongs to a line its card still shows.
test('every sentence chosen for a top line is complete and belongs to a line of its card', () => {
  for (const [word, own] of Object.entries(picks)) {
    for (const [fr, pick] of Object.entries(own)) {
      assert.ok(natures[word]?.some((line) => line.fr === fr), `${word} : « ${fr} » is no longer a top line`);
      if (pick.none) continue;
      assert.match(pick.source, /^(tatoeba #\d+|claude)$/, word);
      if (pick.source === 'claude') assert.ok(pick.en && pick.fr && !/—/.test(pick.en + pick.fr), `${word} : ${pick.en}`);
    }
  }
  const refused = Object.values(picks).flatMap((own) => Object.values(own)).filter((pick) => pick.none);
  assert.ok(refused.length <= 40, `${refused.length} lines left without a sentence`);
});
