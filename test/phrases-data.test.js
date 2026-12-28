import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { libraryErrors, listPhrases, listOrder, rankIn, whoIn, SLOT_TYPES } from '../lib/phrases.js';
import { buildLibrary, libraryJson, SHELVES } from '../scripts/build-phrases.mjs';

// Sweep of the real phrase data: data/phrases.json, built from data/sources/phrases-claude.json and phrases-review.json.
const readText = (file) => readFileSync(new URL(`../data/${file}`, import.meta.url), 'utf8');
const source = JSON.parse(readText('sources/phrases-claude.json'));
const review = JSON.parse(readText('sources/phrases-review.json'));
const library = JSON.parse(readText('phrases.json'));

test('the library is coherent: every phrase, every list', () => assert.deepEqual(libraryErrors(library), []));

// Decision of 24/11/2026: the six families of Threshold 1990, with these ids and labels, in this order.
test('the six families and their labels are the ones decided', () => {
  assert.deepEqual(library.families.map(({ id, label }) => ({ id, label })), [
    { id: 'information', label: 'Donner et demander une information' },
    { id: 'attitude', label: 'Exprimer une attitude' },
    { id: 'action', label: 'Faire faire' },
    { id: 'social', label: 'Vie sociale' },
    { id: 'discourse', label: 'Organiser sa parole' },
    { id: 'repair', label: 'Réparer la communication' },
  ]);
});

// Decision of 24/11/2026: the title of a list is not enough; under it, one sentence says what kind of phrases it holds.
test('every list says what it holds: families, intentions and situations have a description', () => {
  const lists = [...library.families, ...library.acts, ...library.situations];
  for (const { id, description } of lists) {
    assert.equal(typeof description, 'string', `${id}: no description`);
    assert.ok(description.trim().length > 0, `${id}: empty description`);
    assert.ok(description.length <= 140, `${id}: ${description.length} characters`);
    assert.match(description, /\.$/, `${id}: does not end with a period`);
  }
  const texts = lists.map((l) => l.description);
  assert.equal(new Set(texts).size, texts.length, 'two lists share a description');
});

// Decision of 24/11/2026: every intention of « Exprimer une attitude » is a list worth scrolling: 10 to 14 phrases for
// an ordinary act, 16 to 22 for those said all day, never padded. The floor leaves room for drops; the ceiling rose to 30
// at the second reading (24/11/2026) so that common phrases the readers found missing were not refused, then to 36 at the
// coverage pass (24/11/2026): the barest forms measured as missing (« No. », « That's right! », « So what? ») are not padding;
// then to 40 at the second reading of the frames (24/11/2026), so that each example sits under its right act (« I guess
// you're right. » is agreeing, « It's like talking to a wall. » complaining) instead of a neighbour that had room; then to
// 45 at the third measurement (24/11/2026): « What's the big deal? », « I'm not stupid. », « I understand. », « That's
// terrible. » are said constantly and belong to annoyance and caring, which were full.
test('every intention of Exprimer une attitude holds between 10 and 45 phrases', () => {
  for (const act of library.acts.filter((a) => a.family === 'attitude')) {
    const n = listPhrases(library, 'act', act.id).length;
    assert.ok(n >= 10 && n <= 45, `${act.id}: ${n} phrases`);
  }
});

// Decision of 24/11/2026: the library is not exhaustive until every intention of the five other families is a list worth
// scrolling too (10 to 14 phrases, 16 to 22 for what is said all day, never padded). The floor of 8 leaves room for drops.
test('every intention of the five other families holds at least 8 phrases', () => {
  for (const act of library.acts.filter((a) => a.family !== 'attitude')) {
    const n = listPhrases(library, 'act', act.id).length;
    assert.ok(n >= 8, `${act.family} / ${act.id}: ${n} phrases`);
  }
});

test('every act belongs to one of the six families, and every family has acts', () => {
  const families = library.families.map((f) => f.id);
  for (const act of library.acts) {
    assert.ok(families.includes(act.family), `${act.id}: ${act.family}`);
    assert.ok(act.label && act.label === act.label.trim(), act.id);
  }
  assert.equal(new Set(library.acts.map((a) => a.id)).size, library.acts.length, 'an act id twice');
  for (const family of families) assert.ok(library.acts.some((a) => a.family === family), family);
});

// The spec: Claude's six additions have no source, sit in the families it names and are marked as additions.
// Task 4 added two more, needed by the meeting and marked the same way: taking the floor, and closing.
test("Claude's additions are marked and sit in the families the spec gives them", () => {
  const added = Object.fromEntries(library.acts.filter((a) => a.added).map((a) => [a.id, a.family]));
  assert.deepEqual(added, {
    'tell-anecdote': 'information',
    complain: 'attitude',
    compliment: 'attitude',
    'joke-tease': 'attitude',
    'swearing-intensity': 'attitude',
    backchannel: 'discourse',
    'take-turn': 'discourse',
    close: 'discourse',
  });
  assert.ok(library.acts.every((a) => a.added === undefined || a.added === true), 'added is true or absent');
});

test('every situation sits on one of the eight CEFR shelves', () => {
  assert.deepEqual(SHELVES, ['conversation', 'informal-discussion', 'formal-discussion', 'goal-oriented', 'goods-services', 'information-exchange', 'interview', 'telecom']);
  for (const s of library.situations) assert.ok(SHELVES.includes(s.shelf), `${s.id}: ${s.shelf}`);
});

test('every phrase was written by a named source', () => assert.ok(library.phrases.every((p) => p.source === 'claude')));

test('no dropped phrase is published', () => {
  const dropped = Object.keys(review).filter((id) => review[id].verdict === 'drop');
  const published = new Set(library.phrases.map((p) => p.id));
  for (const id of dropped) assert.ok(!published.has(id), id);
});

// Raised from 130 to 150 at the second reading of the five families (24/11/2026): the omissions it found are real.
// Raised to 160 at the second reading of the coverage pass (24/11/2026): « Right? » and « Okay? », said constantly.
test('Réparer la communication holds about a hundred phrases', () => {
  const n = listPhrases(library, 'family', 'repair').length;
  assert.ok(n >= 90 && n <= 160, `${n} phrases`);
});

// The five situations, in this order: the first slice (meeting, user test, small talk), then the two added on
// 24/11/2026 for work in English.
test('the library holds five situations: the first three, then the job interview and the first days', () => {
  assert.deepEqual(library.situations.map(({ id, label, shelf }) => ({ id, label, shelf })), [
    { id: 'meeting', label: 'Réunion', shelf: 'formal-discussion' },
    { id: 'user-test', label: 'Test utilisateur', shelf: 'interview' },
    { id: 'small-talk', label: 'Small talk', shelf: 'conversation' },
    { id: 'job-interview', label: "Entretien d'embauche", shelf: 'interview' },
    { id: 'first-days', label: 'Premiers jours', shelf: 'information-exchange' },
  ]);
});

// The first slice: three situations of about a hundred phrases each, most common first (estimated order).
for (const id of ['meeting', 'user-test', 'small-talk']) {
  test(`${id} holds about a hundred phrases`, () => {
    const n = listPhrases(library, 'situation', id).length;
    assert.ok(n >= 90 && n <= 135, `${n} phrases`);
  });
}

// Decision of 24/11/2026: the job interview and the first days hold about 130 phrases each, a whole path from the first
// call to the offer, from « Welcome aboard! » to Friday's « How was your first week? ». Raised to 150 at their second
// reading (24/11/2026): the readers found common moments missing (why I'm leaving, visa, time zones, remote work), and
// adding them beats cutting phrases that are true to the moment. The first three situations stay at 135.
for (const id of ['job-interview', 'first-days']) {
  test(`${id} holds 110 to 150 phrases`, () => {
    const n = listPhrases(library, 'situation', id).length;
    assert.ok(n >= 110 && n <= 150, `${n} phrases`);
  });
}

// Decision of 24/11/2026: in an interview he must above all understand the questions, in their many phrasings, so the
// other side weighs more (45 to 65 % heard); in the first days he listens and asks about as much (35 to 65 % heard).
for (const [id, low, high] of [['job-interview', 0.45, 0.65], ['first-days', 0.35, 0.65]]) {
  test(`${id} says who speaks on every entry, both sides are there, and ${low * 100} to ${high * 100} % is heard`, () => {
    const list = listPhrases(library, 'situation', id);
    const who = list.map((p) => whoIn(p, 'situation', id));
    assert.ok(who.every((w) => w === 'say' || w === 'hear'), `${who.filter((w) => w !== 'say' && w !== 'hear').length} without who`);
    assert.ok(who.includes('say') && who.includes('hear'));
    const hear = who.filter((w) => w === 'hear').length;
    assert.ok(hear >= list.length * low && hear <= list.length * high, `${hear} hear out of ${list.length}`);
  });
}

// Decision of 24/11/2026: a phrase exists once. A good part of an interview or a first week is ordinary conversation,
// so each list shows phrases the library already held (ids up to p2149, the last before these two lists).
const LAST_ID_BEFORE_WORK_SITUATIONS = 2149;
for (const id of ['job-interview', 'first-days']) {
  test(`${id} reuses at least 15 phrases written before it`, () => {
    const reused = listPhrases(library, 'situation', id).filter((p) => Number(p.id.slice(1)) <= LAST_ID_BEFORE_WORK_SITUATIONS);
    assert.ok(reused.length >= 15, `${reused.length} reused`);
  });
}

// Decision of 24/11/2026: recruiter and candidate say « vous » to each other in French. Every French line shown in the
// job interview (the entry's own fr when there is one, else the phrase's) has none of tu, te, t', toi, ton, ta, tes as
// a whole word. No exception is needed: no phrase of the list quotes someone else.
test('in the job interview, no French line shown says « tu »', () => {
  const TU = /(?<!\p{L})(?:tu|te|toi|ton|ta|tes)(?!\p{L})|(?<!\p{L})t['’]/iu;
  const list = listPhrases(library, 'situation', 'job-interview');
  assert.ok(list.length > 0, 'no job interview list to read');
  for (const p of list) {
    const shown = p.in.find((e) => e.situation === 'job-interview').fr ?? p.fr;
    assert.doesNotMatch(shown, TU, `${p.id} « ${p.en} »: ${shown}`);
  }
});

// A phrase exists once: a situation shows the repair phrases already written (p0001-p0122), it does not rewrite them.
test('repair phrases are shared, not rewritten: each situation reuses at least five of them', () => {
  const repair = new Set(listPhrases(library, 'family', 'repair').map((p) => p.id));
  for (const { id } of library.situations) {
    const shown = listPhrases(library, 'situation', id).filter((p) => p.family === 'repair');
    for (const p of shown) assert.ok(repair.has(p.id), `${id}: ${p.id} is not in the repair list`);
    const reused = shown.filter((p) => Number(p.id.slice(1)) <= 122);
    assert.ok(reused.length >= 5, `${id}: ${reused.length} repair phrases reused`);
  }
});

// In a user test he facilitates (say) and must also understand the participant (hear): every entry says which.
test('the user test says who speaks: both sides are there', () => {
  const list = listPhrases(library, 'situation', 'user-test');
  const who = list.map((p) => whoIn(p, 'situation', 'user-test'));
  assert.ok(who.every((w) => w === 'say' || w === 'hear'), `${who.filter((w) => w === null).length} without who`);
  assert.ok(who.includes('say') && who.includes('hear'));
  // Understanding the participant is half the job: neither side is thin.
  const say = who.filter((w) => w === 'say').length;
  assert.ok(say >= list.length * 0.35 && say <= list.length * 0.65, `${say} say out of ${list.length}`);
});

// In a meeting and in small talk anyone says the phrase: no who, so no label is shown. The three situations with two
// sides (user test, job interview, first days) carry who on every entry; the other two on none.
test('meeting and small talk do not split who speaks', () => {
  const split = library.situations.map((s) => s.id).filter((id) => listPhrases(library, 'situation', id).some((p) => whoIn(p, 'situation', id) !== null));
  assert.deepEqual(split, ['user-test', 'job-interview', 'first-days']);
  for (const id of ['meeting', 'small-talk']) {
    for (const p of listPhrases(library, 'situation', id)) assert.equal(whoIn(p, 'situation', id), null, `${id}: ${p.id}`);
  }
});

// Every phrase of a situation does one thing of the closed lists, and sits in the list of its family.
test('every phrase of a situation is also in the list of its family', () => {
  for (const { id } of library.situations) {
    for (const p of listPhrases(library, 'situation', id)) assert.ok(rankIn(p, 'family', p.family) >= 1, `${id}: ${p.id}`);
  }
});

// Decision: each act is a list, ordered by the family order; the file stores that order as actRank.
test('in the real data, each act is a list ranked 1 to n in the order of its family', () => {
  for (const act of library.acts) {
    const inFamily = listPhrases(library, 'family', act.family).filter((p) => p.act === act.id);
    assert.deepEqual(listOrder(library, 'act', act.id), inFamily.map((p) => p.id), act.id);
    assert.deepEqual(inFamily.map((p) => p.actRank), inFamily.map((_, i) => i + 1), act.id);
  }
  assert.ok(library.phrases.every((p) => Object.keys(p).indexOf('actRank') === Object.keys(p).indexOf('rank') + 1), 'actRank sits right after rank');
});

test('every act of Réparer la communication has phrases', () => {
  const repair = listPhrases(library, 'family', 'repair');
  for (const act of library.acts.filter((a) => a.family === 'repair')) {
    assert.ok(repair.filter((p) => p.act === act.id).length >= 5, act.id);
  }
});

// Complete utterances as they are said: no blank to fill, no placeholder.
// Decision of 24/11/2026 (second reading): a bare filler (« Uh… », « Well… ») is said with its trailing dots and stands
// alone; only a single word may end that way, anything longer is an unfinished sentence. Widened at the second reading of
// the coverage pass (24/11/2026) to a filler of two words, « I mean… »; a third word is still a sentence left hanging.
test('every phrase is a complete utterance, with no blank or placeholder', () => {
  for (const p of library.phrases) {
    if (/^\p{L}+( \p{L}+)?…$/u.test(p.en)) continue;
    assert.doesNotMatch(p.en, /_{2,}|\[|\]|\.\.\.\s*$|…\s*$/, p.id);
    assert.match(p.id, /^p\d{4}$/, p.id);
  }
});

// Decision of 24/11/2026 (coverage pass): measured against real TV dialogue, the library missed the barest, most frequent
// formulas, skipped because they looked too obvious to write. They are phrases of their own, not only parts of longer ones;
// and the telephone has its list. Since final punctuation counts (commit 1cb61c6), each must exist with its own mark:
// « Yes. » is the answer, not the cry « Yes! »; « Hello. » the greeting, not the phone's « Hello? ».
test('the barest everyday forms are in the library, and the telephone has its own list', () => {
  const texts = new Set(library.phrases.map((p) => p.en));
  const forms = ['No.', 'Yes.', 'Hi.', 'Hello.', 'Okay.', 'All right.', 'Sorry.', 'Never mind.', 'Got it.', 'Oh!', 'Are you sure?', 'What are you doing?'];
  for (const form of forms) assert.ok(texts.has(form), `${form} is not a phrase of its own, exactly so`);
  const phone = library.acts.find((a) => a.id === 'phone');
  assert.equal(phone?.family, 'social');
  assert.ok(listPhrases(library, 'act', 'phone').length >= 12, 'phone holds fewer than 12 phrases');
});

// A JSON object keeps only the last of two identical keys: an id written twice would make the earlier phrase vanish
// and its stored answers silently attach to the new text. Read as text, each key must appear once, p0001..pNNNN.
test('an id is never reused: every phrase key is written once', () => {
  const text = readText('sources/phrases-claude.json');
  const start = text.search(/\n  "phrases"\s*:\s*\{/);
  assert.ok(start >= 0, 'the phrases object is found');
  const next = text.slice(start + 1).search(/\n  "[^"]+"\s*:/); // the next top-level key, if any
  const block = next === -1 ? text.slice(start) : text.slice(start, start + 1 + next);
  const raw = block.match(/"p\d{4}"\s*:\s*\{/g) ?? [];
  const ids = Object.keys(source.phrases);
  assert.equal(raw.length, ids.length, 'a phrase key is written more than once');
  assert.deepEqual(ids, ids.map((_, i) => `p${String(i + 1).padStart(4, '0')}`), 'ids go p0001 to pNNNN without a gap');
});

// ---- The frames of the real data (content pass of 24/11/2026) ----

// The highest id before the pass: examples at or below it are phrases the library already held.
const LAST_ID_BEFORE_FRAMES = 1764;
const frames = source.frames ?? [];
const writtenEn = (id) => source.phrases[id].en;

// Decision of 24/11/2026: about a hundred frames to begin with, one list, most common first; raised to 130 at the second
// reading, which found fifteen frequent moulds missing (« I'll … », « …, you know? », « Actually, … »); raised to 150 at
// the third measurement (24/11/2026), which still heard « I didn't know … », « What's with …? », « How's … doing? » missing.
test('the library holds 95 to 150 frames', () => {
  assert.ok(frames.length >= 95 && frames.length <= 150, `${frames.length} frames in the source`);
  assert.ok(library.frames.length >= 95 && library.frames.length <= 150, `${library.frames.length} frames published`);
});

// Decision of 24/11/2026: three to five examples each, chosen to show what the hole accepts; a phrase is in one frame at most.
test('every frame has 3 to 5 examples; every example exists and belongs to that frame only', () => {
  const owner = new Map();
  for (const { id, examples } of frames) {
    assert.ok(examples.length >= 3 && examples.length <= 5, `${id}: ${examples.length} examples`);
    for (const example of examples) {
      assert.ok(source.phrases[example], `${id}: ${example} is not a phrase`);
      assert.ok(!owner.has(example), `${example}: in "${owner.get(example)}" and "${id}"`);
      owner.set(example, id);
    }
  }
  for (const p of library.phrases.filter((phrase) => phrase.frame !== undefined)) assert.equal(owner.get(p.id), p.frame, p.id);
});

// What stands for « the mould »: its first content word, past pronouns, articles and auxiliaries. Spoken contractions
// are read as their full form (gonna = going to), and a word is cut at its apostrophe (don't = don t), on both sides.
const STOP = new Set('i m you re we it s a an the to do does did is are am was can could would will ll d ve t that this what how me'.split(' '));
const wordsOf = (text) => text.toLowerCase().replace(/’/g, "'").replace(/\bgonna\b/g, 'going to').replace(/\bwanna\b/g, 'want to')
  .replace(/\bgotta\b/g, 'got to').match(/[a-z]+/g) ?? [];
const firstContentWord = (mould) => {
  const words = wordsOf(mould.replace(/…/g, ' '));
  return words.find((w) => !STOP.has(w)) ?? words[0];
};

// Decision of 24/11/2026: a frame's English is the mould as said, with its hole written once as « … »; an example is
// heard as that mould. Not tested as a literal start (contractions and word order vary): each example shares at least
// the first content word of the mould.
test('every frame has exactly one hole, and every example shares the first content word of its mould', () => {
  for (const { id, en, examples } of frames) {
    assert.equal(en.split('…').length, 2, `${id}: ${en}`);
    const word = firstContentWord(en);
    for (const example of examples) assert.ok(wordsOf(writtenEn(example)).includes(word), `${id}: ${example} « ${writtenEn(example)} » lacks « ${word} »`);
  }
});

test('every frame has a French equivalent with « … » for the hole, and slots from the closed list', () => {
  for (const { id, fr, slots: mine } of frames) {
    assert.ok(typeof fr === 'string' && fr.trim().length > 0, `${id}: empty fr`);
    assert.ok(fr.includes('…'), `${id}: no « … » in ${fr}`);
    assert.ok(mine.length > 0 && mine.every((slot) => SLOT_TYPES.includes(slot)), `${id}: ${mine.join(', ')}`);
    assert.match(id, /^[a-z]+(-[a-z]+)*$/, `${id}: not kebab-case`);
  }
});

// Decision of 24/11/2026 (second reading): two moulds must not read the same in French, or the learner takes one for the
// other (« It sounds like » / « It looks like » were both « On dirait que… »). No two frames share a gloss, nor any of the
// alternatives a gloss gives between « / », its note in brackets set aside.
test('no two frames share a French gloss, nor one of its alternatives', () => {
  const owner = new Map();
  for (const { id, fr } of frames) {
    for (const part of fr.split(' / ')) {
      const key = part.replace(/\([^)]*\)/g, '').replace(/\s+/g, ' ').trim().toLowerCase();
      assert.ok(!owner.has(key), `« ${part} »: ${owner.get(key)} and ${id}`);
      owner.set(key, id);
    }
  }
});

test('no two frames have the same English, ignoring case', () => {
  const texts = frames.map((f) => f.en.toLowerCase());
  assert.equal(new Set(texts).size, texts.length);
  assert.equal(new Set(frames.map((f) => f.id)).size, frames.length, 'an id twice');
});

// Decision of 24/11/2026: the frames reveal moulds already in the library, they are not a pile of new sentences.
// Measured at the pass: 182 of 374 examples (48.7 %) were phrases written before it; 209 of 431 (48.5 %) after the second reading.
test('at least 40 % of all examples are phrases that existed before the frames', () => {
  const examples = frames.flatMap((f) => f.examples);
  const reused = examples.filter((id) => Number(id.slice(1)) <= LAST_ID_BEFORE_FRAMES);
  assert.ok(reused.length / examples.length >= 0.4, `${reused.length} of ${examples.length}`);
});

test('the build is up to date with its sources', () => {
  assert.equal(libraryJson(buildLibrary(source, review)), readText('phrases.json'));
});

// --- The build's own rules, on small sources ---

const tiny = () => ({
  families: [{ id: 'repair', label: 'Réparer' }, { id: 'social', label: 'Social' }],
  acts: [{ id: 'ask-repeat', family: 'repair', label: 'Faire répéter' }, { id: 'greet', family: 'social', label: 'Saluer' }],
  situations: [{ id: 'meeting', label: 'Réunion', shelf: 'formal-discussion' }],
  phrases: {
    p0001: { en: 'Sorry?', fr: 'Pardon ?', family: 'repair', act: 'ask-repeat' },
    p0002: { en: 'Say again?', fr: 'Tu dis ?', family: 'repair', act: 'ask-repeat', register: 'informal' },
    p0003: { en: 'Hi!', fr: 'Salut !', family: 'social', act: 'greet' },
  },
  familyOrder: { repair: ['p0002', 'p0001'], social: ['p0003'] },
  situationOrder: { meeting: [{ id: 'p0001', who: 'say' }, { id: 'p0003' }] },
});

test('the build ranks each phrase from the orders and names its source', () => {
  const lib = buildLibrary(tiny(), {});
  assert.deepEqual(lib.phrases.map((p) => [p.id, p.rank]), [['p0002', 1], ['p0001', 2], ['p0003', 1]]);
  assert.deepEqual(lib.phrases.find((p) => p.id === 'p0001').in, [{ situation: 'meeting', rank: 1, who: 'say' }]);
  assert.deepEqual(lib.phrases.find((p) => p.id === 'p0003').in, [{ situation: 'meeting', rank: 2 }]);
  assert.equal(lib.phrases.find((p) => p.id === 'p0002').register, 'informal');
  assert.ok(!('register' in lib.phrases.find((p) => p.id === 'p0001')));
  assert.ok(lib.phrases.every((p) => p.source === 'claude'));
  assert.deepEqual(libraryErrors(lib), []);
});

test('a situation entry may carry its own fr; the build copies it, and only then', () => {
  const src = tiny();
  src.situationOrder.meeting = [{ id: 'p0001', who: 'say', fr: 'Pardon, tu peux répéter ?' }, { id: 'p0003' }];
  const lib = buildLibrary(src, {});
  const entry = lib.phrases.find((p) => p.id === 'p0001').in[0];
  assert.deepEqual(entry, { situation: 'meeting', rank: 1, who: 'say', fr: 'Pardon, tu peux répéter ?' });
  assert.deepEqual(Object.keys(entry), ['situation', 'rank', 'who', 'fr']); // stable key order
  assert.ok(!('fr' in lib.phrases.find((p) => p.id === 'p0003').in[0]));
  assert.ok(!('fr' in buildLibrary(tiny(), {}).phrases.find((p) => p.id === 'p0001').in[0]));
  assert.equal(libraryJson(buildLibrary(src, {})), libraryJson(buildLibrary(src, {})));
});

test('a dropped phrase leaves its family and every situation, and the ranks close up', () => {
  const src = tiny();
  src.situationOrder.meeting = [{ id: 'p0002', who: 'hear' }, { id: 'p0001', who: 'say' }, { id: 'p0003' }];
  const lib = buildLibrary(src, { p0002: { verdict: 'drop', note: 'not said' }, p0001: { verdict: 'keep', note: '' } });
  assert.deepEqual(lib.phrases.map((p) => p.id), ['p0001', 'p0003']);
  assert.equal(lib.phrases[0].rank, 1);
  assert.deepEqual(listPhrases(lib, 'situation', 'meeting').map((p) => p.id), ['p0001', 'p0003']);
  assert.deepEqual(lib.phrases.find((p) => p.id === 'p0001').in, [{ situation: 'meeting', rank: 1, who: 'say' }]);
  assert.deepEqual(lib.phrases.find((p) => p.id === 'p0003').in, [{ situation: 'meeting', rank: 2 }]);
  assert.deepEqual(libraryErrors(lib), []);
});

test('the build refuses a phrase that is not exactly once in the order of its family', () => {
  const missing = tiny();
  missing.familyOrder.repair = ['p0001'];
  assert.throws(() => buildLibrary(missing, {}), /p0002: in the order of its family 0 times/);
  const twice = tiny();
  twice.familyOrder.repair = ['p0002', 'p0001', 'p0002'];
  assert.throws(() => buildLibrary(twice, {}), /p0002: in the order of its family 2 times/);
  const elsewhere = tiny();
  elsewhere.familyOrder.social = ['p0003', 'p0001'];
  assert.throws(() => buildLibrary(elsewhere, {}), /p0001: in the order of "social", but its family is "repair"/);
});

test('the build refuses an incoherent library, a wrong shelf or a wrong verdict', () => {
  const badAct = tiny();
  badAct.phrases.p0003.act = 'ask-repeat';
  assert.throws(() => buildLibrary(badAct, {}), /p0003: act "ask-repeat" belongs to family "repair"/);
  const badShelf = tiny();
  badShelf.situations[0].shelf = 'work';
  assert.throws(() => buildLibrary(badShelf, {}), /situation "meeting": shelf "work"/);
  assert.throws(() => buildLibrary(tiny(), { p0001: { verdict: 'maybe' } }), /p0001: verdict "maybe"/);
  assert.throws(() => buildLibrary(tiny(), { p0009: { verdict: 'keep' } }), /p0009: reviewed but not written/);
  const ghost = tiny();
  ghost.situationOrder.meeting.push({ id: 'p0042' });
  assert.throws(() => buildLibrary(ghost, {}), /situation "meeting": p0042 is not a written phrase/);
});

// Three acts in one family, interleaved in the order of the family: each act counts its own phrases.
const interleaved = () => {
  const src = tiny();
  src.acts.push({ id: 'excuse', family: 'repair', label: 'S\'excuser' });
  src.phrases.p0004 = { en: 'My bad.', fr: 'Mon erreur.', family: 'repair', act: 'excuse' };
  src.phrases.p0005 = { en: 'Sorry about that.', fr: 'Désolé.', family: 'repair', act: 'excuse' };
  src.familyOrder.repair = ['p0004', 'p0002', 'p0005', 'p0001'];
  return src;
};

test('the build ranks each phrase inside its act, in the order of its family', () => {
  const lib = buildLibrary(interleaved(), {});
  const actRanks = Object.fromEntries(lib.phrases.map((p) => [p.id, [p.act, p.actRank]]));
  assert.deepEqual(actRanks, {
    p0004: ['excuse', 1], p0002: ['ask-repeat', 1], p0005: ['excuse', 2], p0001: ['ask-repeat', 2], p0003: ['greet', 1],
  });
  assert.deepEqual(listOrder(lib, 'act', 'excuse'), ['p0004', 'p0005']);
  assert.deepEqual(Object.keys(lib.phrases[1]), ['id', 'en', 'fr', 'family', 'act', 'register', 'rank', 'actRank', 'in', 'source'], 'stable key order');
  assert.deepEqual(libraryErrors(lib), []);
});

test('a dropped phrase closes up the ranks of its act', () => {
  const lib = buildLibrary(interleaved(), { p0004: { verdict: 'drop', note: 'not said' } });
  assert.deepEqual(lib.phrases.filter((p) => p.act === 'excuse').map((p) => [p.id, p.actRank]), [['p0005', 1]]);
  assert.deepEqual(lib.phrases.filter((p) => p.act === 'ask-repeat').map((p) => [p.id, p.actRank]), [['p0002', 1], ['p0001', 2]]);
});

test('the build copies a description when there is one, after the label, and only then', () => {
  const src = tiny();
  src.families[0].description = 'Pour se faire comprendre.';
  src.acts[0].description = 'Demander de redire.';
  src.situations[0].description = 'Autour de la table.';
  const lib = buildLibrary(src, {});
  assert.deepEqual(Object.keys(lib.families[0]), ['id', 'label', 'description']);
  assert.deepEqual(Object.keys(lib.acts[0]), ['id', 'family', 'label', 'description']);
  assert.deepEqual(Object.keys(lib.situations[0]), ['id', 'label', 'description', 'shelf']);
  assert.equal(lib.families[0].description, 'Pour se faire comprendre.');
  const plain = buildLibrary(tiny(), {});
  assert.ok([...plain.families, ...plain.acts, ...plain.situations].every((item) => !('description' in item)));
  src.acts[1].description = ' ';
  assert.throws(() => buildLibrary(src, {}), /act "greet": description/);
});

test('the build is deterministic: same sources, same bytes', () => {
  assert.equal(libraryJson(buildLibrary(tiny(), {})), libraryJson(buildLibrary(tiny(), {})));
  assert.ok(libraryJson(buildLibrary(tiny(), {})).endsWith('}\n'));
});

// ---- Frames (tournures) in the build ----

// The tiny source with two frames: « sounds-like » holds p0003 then p0001, « seems » holds p0002.
const withFrames = () => {
  const src = tiny();
  src.frames = [
    { id: 'sounds-like', en: 'It sounds like …', fr: 'On dirait que…', slots: ['clause', 'noun'], examples: ['p0003', 'p0001'] },
    { id: 'seems', en: 'That seems …', fr: 'Ça a l\'air…', slots: ['adjective'], examples: ['p0002'] },
  ];
  return src;
};

test('the build publishes the frames in the order of the source, and gives each example its frame and its rank in it', () => {
  const lib = buildLibrary(withFrames(), {});
  assert.deepEqual(lib.frames, [
    { id: 'sounds-like', en: 'It sounds like …', fr: 'On dirait que…', slots: ['clause', 'noun'], rank: 1 },
    { id: 'seems', en: 'That seems …', fr: 'Ça a l\'air…', slots: ['adjective'], rank: 2 },
  ]);
  assert.deepEqual(Object.keys(lib.frames[0]), ['id', 'en', 'fr', 'slots', 'rank'], 'stable key order');
  const byId = Object.fromEntries(lib.phrases.map((p) => [p.id, [p.frame, p.frameRank]]));
  assert.deepEqual(byId, { p0002: ['seems', 1], p0001: ['sounds-like', 2], p0003: ['sounds-like', 1] });
  assert.deepEqual(Object.keys(lib.phrases.find((p) => p.id === 'p0002')), ['id', 'en', 'fr', 'family', 'act', 'register', 'rank', 'actRank', 'frame', 'frameRank', 'in', 'source'], 'frame and frameRank come right after actRank');
  assert.deepEqual(listOrder(lib, 'frame', 'sounds-like'), ['p0003', 'p0001']);
  assert.deepEqual(libraryErrors(lib), []);
  assert.equal(libraryJson(buildLibrary(withFrames(), {})), libraryJson(buildLibrary(withFrames(), {})), 'same sources, same bytes');
  assert.match(libraryJson(lib), /"frames": \[\n    \{"id":"sounds-like"/);
});

test('a phrase in no frame has neither frame nor frameRank, and a source with no frames publishes none', () => {
  const lib = buildLibrary(withFrames(), {});
  const src = withFrames();
  src.frames = [src.frames[1]];
  const some = buildLibrary(src, {});
  assert.ok(!('frame' in some.phrases.find((p) => p.id === 'p0001')) && !('frameRank' in some.phrases.find((p) => p.id === 'p0001')));
  assert.equal(lib.phrases.length, some.phrases.length);
  const plain = buildLibrary(tiny(), {});
  assert.ok(!('frames' in plain));
  assert.ok(plain.phrases.every((p) => !('frame' in p) && !('frameRank' in p)));
});

// Decision: data/phrases.json does not move for a source without frames (the real source had none before the content pass of 24/11/2026).
test('a source with no frames, or an empty list of frames, builds the very same bytes', () => {
  const empty = tiny();
  empty.frames = [];
  assert.equal(libraryJson(buildLibrary(empty, {})), libraryJson(buildLibrary(tiny(), {})));
  assert.doesNotMatch(libraryJson(buildLibrary(tiny(), {})), /frame/);
  assert.ok(!('frames' in buildLibrary(empty, {})));
});

test('a dropped example leaves its frame and the ranks of the frame close up', () => {
  const lib = buildLibrary(withFrames(), { p0003: { verdict: 'drop', note: 'not said' } });
  assert.deepEqual(lib.phrases.filter((p) => p.frame === 'sounds-like').map((p) => [p.id, p.frameRank]), [['p0001', 1]]);
  assert.deepEqual(libraryErrors(lib), []);
});

test('a frame whose examples are all dropped is not published, and the frames after it move up', () => {
  const lib = buildLibrary(withFrames(), { p0003: { verdict: 'drop', note: '' }, p0001: { verdict: 'drop', note: '' } });
  assert.deepEqual(lib.frames, [{ id: 'seems', en: 'That seems …', fr: 'Ça a l\'air…', slots: ['adjective'], rank: 1 }]);
  const all = buildLibrary(withFrames(), { p0003: { verdict: 'drop', note: '' }, p0001: { verdict: 'drop', note: '' }, p0002: { verdict: 'drop', note: '' } });
  assert.ok(!('frames' in all), 'no frame left, none published');
  assert.deepEqual(libraryErrors(lib), []);
});

test('the build refuses an example that does not exist, a phrase in two frames, a repeat, and a frame with no example', () => {
  const ghost = withFrames();
  ghost.frames[0].examples.push('p0042');
  assert.throws(() => buildLibrary(ghost, {}), /frame "sounds-like": p0042 is not a written phrase/);
  const two = withFrames();
  two.frames[1].examples = ['p0002', 'p0001'];
  assert.throws(() => buildLibrary(two, {}), /p0001: in two frames \("sounds-like" and "seems"\)/);
  const again = withFrames();
  again.frames[0].examples = ['p0003', 'p0001', 'p0003'];
  assert.throws(() => buildLibrary(again, {}), /frame "sounds-like": p0003 listed twice/);
  const bare = withFrames();
  bare.frames[1].examples = [];
  assert.throws(() => buildLibrary(bare, {}), /frame "seems": no example in the source/);
  const missing = withFrames();
  delete missing.frames[1].examples;
  assert.throws(() => buildLibrary(missing, {}), /frame "seems": no example in the source/);
});

test('the build reports a frame defect found by the library check, such as a missing hole', () => {
  const src = withFrames();
  src.frames[0].en = 'It sounds like';
  assert.throws(() => buildLibrary(src, {}), /frame "sounds-like": en must contain the hole mark/);
});
