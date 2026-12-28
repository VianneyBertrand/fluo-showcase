import test from 'node:test';
import assert from 'node:assert/strict';
import { emptySheet, setStatus, statusOf, validatePage, isPageDone, selectionFor, pagesOf, STATUS } from '../lib/vocab.js';
import {
  KINDS, SLOT_TYPES, listPhrases, listOrder, rankIn, whoIn, frIn, libraryLists, familyActs, listInfo, phraseGaps, listsOfPhrase, libraryErrors, openList,
  frameLists, framesSummary, frameInfo, framesOrder,
} from '../lib/phrases.js';
import { LIB, phrase } from './fixtures/phrases.js';

const NOW = '2026-11-24T10:00:00.000Z';
const clone = () => structuredClone(LIB);

test('one phrase, one answer: marked in one list, it is marked in every list it serves', () => {
  const sheet = validatePage(emptySheet(), listOrder(LIB, 'situation', 'meeting'), ['p2'], NOW);
  assert.equal(statusOf(sheet, 'p2'), STATUS.UNKNOWN);
  const lists = listsOfPhrase(LIB, phrase('p2'));
  assert.equal(lists.length, 4); // its act, its frame, then its two situations
  for (const { kind, id } of lists) assert.ok(listOrder(LIB, kind, id).includes('p2'), `${kind}:${id}`);
  assert.equal(libraryLists(LIB, sheet).find((l) => l.id === 'user-test').unknown, 1);
});

test('a phrase keeps its own rank in each list', () => {
  assert.equal(rankIn(phrase('p2'), 'situation', 'meeting'), 2);
  assert.equal(rankIn(phrase('p2'), 'situation', 'user-test'), 1);
  assert.equal(rankIn(phrase('p2'), 'family', 'react'), 2);
  assert.equal(rankIn(phrase('p2'), 'family', 'ask'), null);
  assert.equal(rankIn(phrase('p5'), 'family', 'react'), 3);
  assert.equal(rankIn(phrase('p5'), 'act', 'agree'), 2, 'p5 is third of its family but second of its act');
  assert.equal(rankIn(phrase('p5'), 'act', 'disagree'), null);
  assert.deepEqual(listOrder(LIB, 'situation', 'meeting'), ['p1', 'p2', 'p3']);
  assert.deepEqual(listOrder(LIB, 'situation', 'user-test'), ['p2']);
  assert.deepEqual(listOrder(LIB, 'family', 'react'), ['p1', 'p2', 'p5']);
  assert.deepEqual(listPhrases(LIB, 'family', 'ask').map((p) => p.id), ['p3', 'p4']);
});

// Decision: an act is a list of its own, sorted by the rank of the phrase in the act (actRank), not by its family rank.
test('an act is a list: its phrases come in the order of actRank', () => {
  assert.deepEqual(listOrder(LIB, 'act', 'agree'), ['p1', 'p5']);
  assert.deepEqual(listOrder(LIB, 'act', 'disagree'), ['p2']);
  assert.deepEqual(listOrder(LIB, 'act', 'clarify'), ['p3', 'p4']);
  assert.deepEqual(listOrder(LIB, 'act', 'wrap-up'), []);
  const swapped = clone();
  swapped.phrases.find((p) => p.id === 'p1').actRank = 2;
  swapped.phrases.find((p) => p.id === 'p5').actRank = 1;
  assert.deepEqual(listOrder(swapped, 'act', 'agree'), ['p5', 'p1'], 'sorted by actRank, not by the order of the file or the family rank');
  assert.deepEqual(listPhrases(LIB, 'act', 'nope'), []);
});

test('who speaks is read per situation, only when the file says it, and never for a family', () => {
  assert.equal(whoIn(phrase('p2'), 'situation', 'user-test'), 'hear');
  assert.equal(whoIn(phrase('p2'), 'situation', 'meeting'), null); // in the situation, no `who`: no label
  assert.equal(whoIn(phrase('p1'), 'situation', 'meeting'), null);
  assert.equal(whoIn(phrase('p2'), 'situation', 'nope'), null);
  assert.equal(whoIn(phrase('p2'), 'family', 'react'), null);
  assert.equal(whoIn(phrase('p2'), 'act', 'disagree'), null, 'no speaker label in an act either');
  assert.deepEqual(KINDS, ['situation', 'family', 'act', 'frame']);
  assert.equal(whoIn(phrase('p2'), 'frame', 'sounds-like'), null, 'no speaker label in a frame either');
});

test("a situation can carry its own translation; everywhere else the default shows", () => {
  const p3 = phrase('p3');
  assert.equal(frIn(p3, 'situation', 'meeting'), 'Tu peux répéter ?');
  assert.equal(frIn(p3, 'family', 'ask'), 'Pouvez-vous répéter ?');
  assert.equal(frIn(p3, 'act', 'clarify'), 'Pouvez-vous répéter ?', 'the default in an act');
  assert.equal(frIn(p3, 'situation', 'user-test'), 'Pouvez-vous répéter ?'); // not in that situation
  assert.equal(frIn(p3, 'situation', 'nope'), 'Pouvez-vous répéter ?');
  assert.equal(frIn(p3, 'nope', 'meeting'), 'Pouvez-vous répéter ?');
  assert.equal(frIn(phrase('p2'), 'situation', 'user-test'), 'Je le vois autrement.'); // in the situation, no override
});

test('validating a page leaves the phrases of other pages untouched', () => {
  const sheet = validatePage(emptySheet(), listOrder(LIB, 'situation', 'meeting'), ['p2'], NOW);
  assert.equal(statusOf(sheet, 'p1'), STATUS.KNOWN);
  assert.equal(statusOf(sheet, 'p5'), null);
  assert.equal(statusOf(sheet, 'p4'), null);
});

test('an answer to a phrase no longer in the library counts nowhere and stays stored', () => {
  const sheet = setStatus(emptySheet(), 'gone', STATUS.UNKNOWN, NOW);
  assert.equal(phraseGaps(LIB, sheet).length, 0);
  assert.ok(libraryLists(LIB, sheet).every((l) => l.seen === 0));
  assert.equal(statusOf(sheet, 'gone'), STATUS.UNKNOWN);
});

test('a phrase added to a validated page reopens it, and validating again keeps the gaps already there', () => {
  const before = ['p1', 'p2'];
  let sheet = validatePage(emptySheet(), before, ['p2'], NOW);
  const after = [...before, 'p3'];
  assert.equal(isPageDone(sheet, after), false);
  sheet = validatePage(sheet, after, [...selectionFor(sheet, after)], NOW);
  assert.equal(statusOf(sheet, 'p2'), STATUS.UNKNOWN);
  assert.equal(statusOf(sheet, 'p3'), STATUS.KNOWN);
});

test('the page functions of the word sheet work on a phrase list', () => {
  const pages = pagesOf(listOrder(LIB, 'family', 'react'), 2);
  assert.deepEqual(pages, [['p1', 'p2'], ['p5']]);
});

test('only lists that hold phrases are shown, situations first', () => {
  const sheet = validatePage(emptySheet(), ['p1', 'p2', 'p3'], ['p3'], NOW);
  const lists = libraryLists(LIB, sheet);
  assert.deepEqual(lists.map((l) => `${l.kind}:${l.id}`), ['situation:meeting', 'situation:user-test', 'family:react', 'family:ask']);
  assert.ok(!lists.some((l) => l.id === 'close'));
  assert.deepEqual(lists[0], {
    kind: 'situation', id: 'meeting', label: 'In a meeting', description: "Ce qui se dit autour d'une table de travail.", total: 3, seen: 3, unknown: 1, learned: 0, page: 1, pages: 1,
  });
  assert.ok(!('description' in lists[1]), 'a list with no description has no description key');
  const react = lists.find((l) => l.id === 'react');
  assert.deepEqual([react.total, react.seen, react.unknown], [3, 2, 0]);
  assert.equal(react.description, "Dire ce que tu penses de ce qui vient d'être dit.");
  assert.ok(lists.every((l) => l.kind !== 'act'), 'acts are not rows of the library: a family opens on them');
});

test('a family row says how many intentions it holds, empty ones left out', () => {
  const lists = libraryLists(LIB, emptySheet());
  assert.equal(lists.find((l) => l.id === 'react').acts, 2);
  assert.equal(lists.find((l) => l.id === 'ask').acts, 1);
  assert.ok(!('acts' in lists.find((l) => l.id === 'meeting')), 'a situation has no acts');
  const lib = clone();
  lib.phrases = lib.phrases.filter((p) => p.act !== 'disagree');
  assert.equal(libraryLists(lib, emptySheet()).find((l) => l.id === 'react').acts, 1);
});

test('the intentions of a family: the ones with phrases, in the order of the acts, each with its counts', () => {
  const sheet = validatePage(emptySheet(), ['p1', 'p5'], ['p5'], NOW);
  assert.deepEqual(familyActs(LIB, sheet, 'react'), [
    { kind: 'act', id: 'agree', label: 'Agree', description: "Dire que tu es d'accord.", total: 2, seen: 2, unknown: 1, learned: 0, page: 1, pages: 1 },
    { kind: 'act', id: 'disagree', label: 'Disagree', added: true, total: 1, seen: 0, unknown: 0, learned: 0, page: 1, pages: 1 },
  ]);
  assert.deepEqual(familyActs(LIB, emptySheet(), 'ask').map((a) => [a.id, a.total]), [['clarify', 2]]);
  assert.deepEqual(familyActs(LIB, emptySheet(), 'close'), [], 'a family whose acts hold no phrase');
  assert.deepEqual(familyActs(LIB, emptySheet(), 'nope'), []);
  assert.deepEqual(familyActs({ families: [], acts: [], situations: [], phrases: [] }, emptySheet(), 'react'), []);
});

test('the heading of a list: its label, its description, and where its back link goes', () => {
  assert.deepEqual(listInfo(LIB, 'act', 'agree'), {
    label: 'Agree', description: "Dire que tu es d'accord.", back: { route: { view: 'phrase-family', id: 'react' }, label: 'React' },
  });
  assert.deepEqual(listInfo(LIB, 'act', 'clarify').back, { route: { view: 'phrase-family', id: 'ask' }, label: 'Ask' });
  assert.deepEqual(listInfo(LIB, 'situation', 'user-test'), { label: 'In a user test', back: { route: { view: 'phrases' }, label: 'Phrases' } });
  assert.equal(listInfo(LIB, 'situation', 'meeting').description, "Ce qui se dit autour d'une table de travail.");
  assert.equal(listInfo(LIB, 'act', 'nope'), null);
  assert.equal(listInfo(LIB, 'family', 'react'), null, 'a family is no list');
});

test('gaps come by family order, then by rank in the family', () => {
  let sheet = setStatus(emptySheet(), 'p4', STATUS.UNKNOWN, NOW);
  sheet = setStatus(sheet, 'p5', STATUS.UNKNOWN, NOW);
  sheet = setStatus(sheet, 'p3', STATUS.UNKNOWN, NOW);
  sheet = setStatus(sheet, 'p2', STATUS.UNKNOWN, NOW);
  sheet = setStatus(sheet, 'p1', STATUS.LEARNED, NOW);
  assert.deepEqual(phraseGaps(LIB, sheet).map((p) => p.id), ['p2', 'p5', 'p3', 'p4']);
  assert.deepEqual(phraseGaps(LIB, sheet, STATUS.LEARNED).map((p) => p.id), ['p1']);
});

// Decision: the gaps screen links to the precise intention, not to the family.
test('lists of a phrase: its act first, then its frame, then its situations, never its family', () => {
  assert.deepEqual(listsOfPhrase(LIB, phrase('p2')), [
    { kind: 'act', id: 'disagree', label: 'Disagree' },
    { kind: 'frame', id: 'sounds-like', label: 'It sounds like …' },
    { kind: 'situation', id: 'meeting', label: 'In a meeting' },
    { kind: 'situation', id: 'user-test', label: 'In a user test' },
  ]);
  assert.deepEqual(listsOfPhrase(LIB, phrase('p4')), [{ kind: 'act', id: 'clarify', label: 'Clarify' }, { kind: 'frame', id: 'seems', label: 'That seems …' }]);
  assert.deepEqual(listsOfPhrase(LIB, phrase('p3')), [{ kind: 'act', id: 'clarify', label: 'Clarify' }, { kind: 'situation', id: 'meeting', label: 'In a meeting' }], 'a phrase in no frame lists none');
});

test('an unknown list is empty rather than an error', () => {
  assert.deepEqual(listPhrases(LIB, 'situation', 'nope'), []);
  assert.deepEqual(listOrder(LIB, 'family', 'nope'), []);
  assert.deepEqual(listPhrases(LIB, 'shelf', 'meeting'), []);
});

// Decision of 24/11/2026: final punctuation is part of what is said ("Yes." answers, "Yes!" cries out, "Right?" asks), each
// with its own French. Two phrases are one only when the words are the same ignoring case, whitespace and the typing of
// a mark (… or ..., curly or straight quotes).
test('the same words said as a statement, a question or an exclamation are different phrases', () => {
  const dupLine = /p2: same English text as p1/;
  const errorsFor = (a, b) => {
    const l = structuredClone(LIB);
    l.phrases[0].en = a;
    l.phrases[1].en = b;
    return libraryErrors(l).filter((e) => /same English text/.test(e));
  };
  const same = [['No.', 'no.'], ['No.', 'No. '], ['No way.', 'No   way.'], ['Well…', 'Well...'], ["I don't know.", 'I don’t know.'], ['Say “hi”.', 'Say "hi".']];
  for (const [a, b] of same) {
    const found = errorsFor(a, b);
    assert.equal(found.length, 1, `${JSON.stringify(a)} and ${JSON.stringify(b)} are one phrase`);
    assert.match(found[0], dupLine);
    assert.ok(found[0].includes('p1'), 'names both ids');
  }
  const different = [['Yes.', 'Yes!'], ['Right.', 'Right?'], ['Okay!', 'Okay?'], ['Hello', 'Hello.']];
  for (const [a, b] of different) {
    assert.deepEqual(errorsFor(a, b), [], `${JSON.stringify(a)} and ${JSON.stringify(b)} are two phrases`);
  }
});

test('libraryErrors says nothing of a coherent library', () => {
  assert.deepEqual(libraryErrors(LIB), []);
});

// Each defect, applied to a fresh copy of the library, gives the line that names its own rule.
const DEFECTS = {
  'duplicate id': [(l) => { l.phrases[1].id = 'p1'; }, /p1: duplicate id/],
  'duplicate English text, ignoring case': [(l) => { l.phrases[1].en = 'THAT WORKS FOR ME.'; }, /p2: same English text as p1/],
  'empty fr': [(l) => { l.phrases[0].fr = '  '; }, /p1: empty fr/],
  'missing source': [(l) => { delete l.phrases[0].source; }, /p1: missing source/],
  'family outside the closed list': [(l) => { l.phrases[0].family = 'nope'; }, /p1: family "nope"/],
  'act outside the closed list': [(l) => { l.phrases[0].act = 'nope'; }, /p1: act "nope" is not in/],
  'act of another family': [(l) => { l.phrases[0].act = 'clarify'; }, /p1: act "clarify" belongs to family "ask"/],
  'unknown situation': [(l) => { l.phrases[0].in[0].situation = 'nope'; }, /p1: unknown situation "nope"/],
  'situation listed twice': [(l) => { l.phrases[0].in.push({ situation: 'meeting', rank: 1 }); }, /p1: situation "meeting" listed twice/],
  'who other than say/hear': [(l) => { l.phrases[1].in[1].who = 'shout'; }, /p2: who "shout"/],
  'register other than informal/formal': [(l) => { l.phrases[2].register = 'rude'; }, /p3: register "rude"/],
  'rank gap in a list': [(l) => { l.phrases[2].in[0].rank = 5; }, /situation "meeting": ranks are not 1 to 3/],
  'rank duplicate in a list': [(l) => { l.phrases[0].rank = 2; }, /family "react": ranks are not 1 to 3/],
  'actRank gap in an act': [(l) => { l.phrases[4].actRank = 3; }, /act "agree": ranks are not 1 to 2/],
  'actRank duplicate in an act': [(l) => { l.phrases[4].actRank = 1; }, /act "agree": ranks are not 1 to 2/],
  'actRank missing': [(l) => { delete l.phrases[3].actRank; }, /act "clarify": ranks are not 1 to 2/],
  'empty description of a family': [(l) => { l.families[0].description = '  '; }, /family "react": description/],
  'description of an act that is not a string': [(l) => { l.acts[0].description = 4; }, /act "agree": description/],
  'description of a situation with trailing whitespace': [(l) => { l.situations[0].description = 'Une réunion. '; }, /situation "meeting": description/],
  'blank fr in a situation': [(l) => { l.phrases[2].in[0].fr = '  '; }, /p3: empty fr in situation "meeting"/],
  'fr in a situation that is not a string': [(l) => { l.phrases[2].in[0].fr = 4; }, /p3: empty fr in situation "meeting"/],
  'fr in a situation identical to the default': [(l) => { l.phrases[2].in[0].fr = 'Pouvez-vous répéter ?'; }, /p3: fr in situation "meeting" is the same as the default/],
  'missing in': [(l) => { delete l.phrases[0].in; }, /p1: "in" is missing/],
  'in is not a list': [(l) => { l.phrases[0].in = 'meeting'; }, /p1: "in" is missing or is not a list/],
  'missing en': [(l) => { delete l.phrases[0].en; }, /p1: missing or empty en/],
  'empty en': [(l) => { l.phrases[0].en = '   '; }, /p1: missing or empty en/],
  'en that is not a string': [(l) => { l.phrases[0].en = 42; }, /p1: missing or empty en/],
  'en with leading whitespace': [(l) => { l.phrases[0].en = ' That works for me.'; }, /p1: en has leading or trailing whitespace/],
  'en with trailing whitespace': [(l) => { l.phrases[0].en = 'That works for me. '; }, /p1: en has leading or trailing whitespace/],
  'fr with leading whitespace': [(l) => { l.phrases[0].fr = ' Ça me va.'; }, /p1: fr has leading or trailing whitespace/],
  'fr with trailing whitespace': [(l) => { l.phrases[0].fr = 'Ça me va.\n'; }, /p1: fr has leading or trailing whitespace/],
  'duplicate frame id': [(l) => { l.frames.push({ id: 'seems', en: 'Again …', fr: 'Encore', slots: ['noun'], rank: 3 }); }, /frame "seems": duplicate id/],
  'frame en with no hole mark': [(l) => { l.frames[0].en = 'It sounds like'; }, /frame "sounds-like": en must contain the hole mark … exactly once/],
  'frame en with the hole written as three dots': [(l) => { l.frames[0].en = 'It sounds like ...'; }, /frame "sounds-like": en must contain the hole mark … exactly once/],
  'frame id with a capital and a space': [(l) => { l.frames[0].id = 'Sounds Like'; l.phrases.forEach((p) => { if (p.frame === 'sounds-like') p.frame = 'Sounds Like'; }); }, /frame "Sounds Like": id must be lowercase letters, digits and hyphens only/],
  'act id with an underscore': [(l) => { const a = l.acts[0]; const old = a.id; a.id = 'bad_id'; l.phrases.forEach((p) => { if (p.act === old) p.act = 'bad_id'; }); }, /act "bad_id": id must be lowercase/],
  'frame en with two hole marks': [(l) => { l.frames[0].en = 'It … like …'; }, /frame "sounds-like": en must contain the hole mark … exactly once/],
  'frame en that is empty': [(l) => { l.frames[0].en = ' '; }, /frame "sounds-like": en is missing, empty or not trimmed/],
  'frame en with trailing whitespace': [(l) => { l.frames[0].en = 'It sounds like … '; }, /frame "sounds-like": en is missing, empty or not trimmed/],
  'frame fr that is empty': [(l) => { l.frames[0].fr = ''; }, /frame "sounds-like": fr is missing, empty or not trimmed/],
  'frame fr with leading whitespace': [(l) => { l.frames[0].fr = ' On dirait que…'; }, /frame "sounds-like": fr is missing, empty or not trimmed/],
  'frame with no slots': [(l) => { l.frames[0].slots = []; }, /frame "sounds-like": slots must be a non-empty list/],
  'frame slots that are not a list': [(l) => { l.frames[0].slots = 'noun'; }, /frame "sounds-like": slots must be a non-empty list/],
  'frame slot outside the closed list': [(l) => { l.frames[0].slots = ['noun', 'adverb']; }, /frame "sounds-like": slot "adverb" is not one of/],
  'frame slot listed twice': [(l) => { l.frames[0].slots = ['noun', 'noun']; }, /frame "sounds-like": slot "noun" listed twice/],
  'frame rank gap': [(l) => { l.frames[1].rank = 3; }, /frame "seems": rank 3 is not a place from 1 to 2 held once/],
  'frame rank duplicate': [(l) => { l.frames[1].rank = 1; }, /frame "seems": rank 1 is not a place from 1 to 2 held once/],
  'phrase in a frame that does not exist': [(l) => { l.phrases[0].frame = 'nope'; }, /p1: frame "nope" is not in the list of frames/],
  'frameRank gap in a frame': [(l) => { l.phrases[0].frameRank = 4; }, /frame "sounds-like": ranks are not 1 to 3/],
  'frameRank duplicate in a frame': [(l) => { l.phrases[0].frameRank = 1; }, /frame "sounds-like": ranks are not 1 to 3/],
  'frameRank missing': [(l) => { delete l.phrases[3].frameRank; }, /frame "seems": ranks are not 1 to 1/],
  'published frame with no phrase': [(l) => { l.phrases[3].frame = 'sounds-like'; l.phrases[3].frameRank = 4; }, /frame "seems": no phrase/],
  'duplicate family id': [(l) => { l.families.push({ id: 'react', label: 'Again' }); }, /family "react": duplicate id/],
  'duplicate act id': [(l) => { l.acts.push({ id: 'agree', family: 'react', label: 'Again' }); }, /act "agree": duplicate id/],
  'duplicate situation id': [(l) => { l.situations.push({ id: 'meeting', label: 'Again', shelf: 'work' }); }, /situation "meeting": duplicate id/],
};
for (const [name, [apply, expected]] of Object.entries(DEFECTS)) {
  test(`libraryErrors names a defect: ${name}`, () => {
    const library = clone();
    apply(library);
    const errors = libraryErrors(library);
    assert.ok(errors.some((line) => expected.test(line)), `no line matches ${expected}: ${errors.join(' | ')}`);
  });
}

test('a description is optional for now: a library with none is coherent', () => {
  const lib = clone();
  for (const item of [...lib.families, ...lib.acts, ...lib.situations]) delete item.description;
  assert.deepEqual(libraryErrors(lib), []);
});

test('a phrase with no situation (in: []) is legal', () => {
  assert.deepEqual(libraryErrors(LIB).filter((l) => l.startsWith('p4')), []);
});

test('a phrase already a gap through another list opens marked in this one', () => {
  const sheet = validatePage(emptySheet(), listOrder(LIB, 'situation', 'meeting'), ['p2'], NOW);
  // The family page (p1, p2, p5) is only partly answered: p5 is still to see.
  const opened = openList(LIB, sheet, 'family', 'react');
  assert.equal(isPageDone(sheet, opened.pages[opened.pageIndex]), false);
  assert.ok(opened.selected.has('p2'));
  const again = validatePage(sheet, opened.pages[opened.pageIndex], [...opened.selected], NOW);
  assert.equal(statusOf(again, 'p2'), STATUS.UNKNOWN);
  // A page fully answered through another list opens marked too.
  assert.ok(openList(LIB, sheet, 'situation', 'user-test').selected.has('p2'));
});

test('an act opens like any list, marked by answers given elsewhere', () => {
  const sheet = validatePage(emptySheet(), listOrder(LIB, 'situation', 'meeting'), ['p5', 'p1'], NOW);
  const opened = openList(LIB, sheet, 'act', 'agree');
  assert.deepEqual(opened.order, ['p1', 'p5']);
  assert.deepEqual(opened.pages, [['p1', 'p5']]);
  assert.ok(opened.selected.has('p1'));
  assert.equal(openList(LIB, emptySheet(), 'act', 'wrap-up'), null, 'an act with no phrase');
  assert.equal(openList(LIB, emptySheet(), 'act', 'nope'), null);
});

test('an unknown or empty list does not open', () => {
  assert.equal(openList(LIB, emptySheet(), 'situation', 'nope'), null);
  assert.equal(openList(LIB, emptySheet(), 'family', 'nope'), null);
  assert.equal(openList(LIB, emptySheet(), 'family', 'close'), null);
  const lib = clone();
  lib.situations.push({ id: 'empty', label: 'Empty', shelf: 'work' });
  assert.equal(openList(lib, emptySheet(), 'situation', 'empty'), null);
});

test('a list opens on its first page with an unanswered phrase', () => {
  const lib = clone();
  const order = listOrder(lib, 'situation', 'meeting');
  assert.deepEqual(openList(lib, emptySheet(), 'situation', 'meeting').pages, pagesOf(order));
  assert.equal(openList(lib, emptySheet(), 'situation', 'meeting').pageIndex, 0);
  const sheet = validatePage(emptySheet(), order, [], NOW);
  assert.equal(openList(lib, sheet, 'situation', 'meeting').pageIndex, pagesOf(order).length - 1);
  assert.deepEqual(openList(lib, emptySheet(), 'situation', 'meeting').order, order);
});

// The page falls back to this library when data/phrases.json cannot be fetched (web/src/data/load.ts): nothing may throw.
test('an empty library gives no list, no gap, and opens no list', () => {
  const empty = { families: [], acts: [], situations: [], phrases: [] };
  const sheet = setStatus(emptySheet(), 'p0001', STATUS.UNKNOWN, NOW);
  assert.deepEqual(libraryLists(empty, sheet), []);
  assert.deepEqual(phraseGaps(empty, sheet), []);
  assert.deepEqual(phraseGaps(empty, sheet, STATUS.LEARNED), []);
  assert.equal(openList(empty, sheet, 'situation', 'meeting'), null);
  assert.deepEqual(libraryErrors(empty), []);
});

// ---- Frames (tournures): a third sorting of the same phrases ----

// Decision of 24/11/2026: a frame is a list whose rows are ordinary phrases, sorted by their rank in the frame.
test('a frame is a list: its phrases come in the order of frameRank, whatever the file or the other ranks say', () => {
  assert.deepEqual(listOrder(LIB, 'frame', 'sounds-like'), ['p2', 'p1', 'p5']);
  assert.deepEqual(listOrder(LIB, 'frame', 'seems'), ['p4']);
  assert.equal(rankIn(phrase('p1'), 'frame', 'sounds-like'), 2);
  assert.equal(rankIn(phrase('p3'), 'frame', 'sounds-like'), null, 'p3 is in no frame');
  assert.equal(rankIn(phrase('p1'), 'frame', 'seems'), null, 'a phrase belongs to one frame at most');
  assert.deepEqual(listPhrases(LIB, 'frame', 'nope'), []);
  assert.equal(frIn(phrase('p1'), 'frame', 'sounds-like'), 'Ça me va.', 'the default French in a frame');
});

test('a frame opens like any list, marked by answers given elsewhere', () => {
  const sheet = validatePage(emptySheet(), listOrder(LIB, 'situation', 'meeting'), ['p2'], NOW);
  const opened = openList(LIB, sheet, 'frame', 'sounds-like');
  assert.deepEqual(opened.order, ['p2', 'p1', 'p5']);
  assert.ok(opened.selected.has('p2'), 'a phrase already a gap through the meeting opens marked in its frame');
  assert.equal(isPageDone(sheet, opened.pages[opened.pageIndex]), false, 'p5 is still to see');
  assert.equal(openList(LIB, emptySheet(), 'frame', 'nope'), null);
});

test('the heading of a frame: its English as label, back to the index of frames', () => {
  assert.deepEqual(listInfo(LIB, 'frame', 'sounds-like'), { label: 'It sounds like …', back: { route: { view: 'phrase-frames' }, label: 'Par tournure' } });
  assert.equal(listInfo(LIB, 'frame', 'nope'), null);
  assert.deepEqual(frameInfo(LIB, 'sounds-like'), { id: 'sounds-like', en: 'It sounds like …', fr: 'On dirait que…', slots: ['clause', 'noun'] });
  assert.equal(frameInfo(LIB, 'nope'), null);
});

test('the frames of the library: in rank order, each with its counts, empty ones left out', () => {
  const sheet = validatePage(emptySheet(), ['p2', 'p1', 'p5'], ['p5'], NOW);
  assert.deepEqual(frameLists(LIB, sheet), [
    { kind: 'frame', id: 'sounds-like', en: 'It sounds like …', fr: 'On dirait que…', slots: ['clause', 'noun'], total: 3, seen: 3, unknown: 1, learned: 0, page: 1, pages: 1 },
    { kind: 'frame', id: 'seems', en: 'That seems …', fr: 'Ça a l\'air…', slots: ['adjective'], total: 1, seen: 0, unknown: 0, learned: 0, page: 1, pages: 1 },
  ]);
  const swapped = clone();
  swapped.frames[0].rank = 2;
  swapped.frames[1].rank = 1;
  assert.deepEqual(frameLists(swapped, emptySheet()).map((f) => f.id), ['seems', 'sounds-like'], 'sorted by rank, not by the order of the file');
  const emptied = clone();
  emptied.phrases = emptied.phrases.filter((p) => p.frame !== 'seems');
  assert.deepEqual(frameLists(emptied, emptySheet()).map((f) => f.id), ['sounds-like']);
});

test('the summary of the frames: how many, how many distinct examples, how many seen and marked', () => {
  assert.deepEqual(framesSummary(LIB, emptySheet()), { frames: 2, total: 4, seen: 0, unknown: 0, learned: 0 });
  const sheet = validatePage(emptySheet(), ['p2', 'p1', 'p5'], ['p5', 'p2'], NOW);
  assert.deepEqual(framesSummary(LIB, sheet), { frames: 2, total: 4, seen: 3, unknown: 2, learned: 0 });
  assert.deepEqual(framesSummary(LIB, setStatus(emptySheet(), 'gone', STATUS.UNKNOWN, NOW)), { frames: 2, total: 4, seen: 0, unknown: 0, learned: 0 }, 'answers for ids not in the library never count');
});

// The page falls back to a library with no `frames` (old data, the empty fallback): everything works as with none.
test('a library without frames behaves as one with an empty list of frames', () => {
  const old = clone();
  delete old.frames;
  for (const p of old.phrases) { delete p.frame; delete p.frameRank; }
  assert.deepEqual(frameLists(old, emptySheet()), []);
  assert.deepEqual(framesSummary(old, emptySheet()), { frames: 0, total: 0, seen: 0, unknown: 0, learned: 0 });
  assert.deepEqual(listOrder(old, 'frame', 'sounds-like'), []);
  assert.equal(openList(old, emptySheet(), 'frame', 'sounds-like'), null);
  assert.equal(listInfo(old, 'frame', 'sounds-like'), null);
  assert.equal(frameInfo(old, 'sounds-like'), null);
  assert.deepEqual(listsOfPhrase(old, old.phrases[1]).map((l) => l.kind), ['act', 'situation', 'situation']);
  assert.deepEqual(libraryErrors(old), []);
  const none = { families: [], acts: [], situations: [], phrases: [] };
  assert.deepEqual(frameLists(none, emptySheet()), []);
  assert.deepEqual(framesSummary(none, emptySheet()), { frames: 0, total: 0, seen: 0, unknown: 0, learned: 0 });
  assert.deepEqual(libraryErrors(none), []);
});

test('the slots of a frame come from a closed list of six', () => {
  assert.deepEqual(SLOT_TYPES, ['noun', 'infinitive', 'gerund', 'participle', 'adjective', 'clause']);
  for (const slot of SLOT_TYPES) {
    const lib = clone();
    lib.frames[0].slots = [slot];
    assert.deepEqual(libraryErrors(lib), [], slot);
  }
});

test('a frame leaves the answers where they are: nothing about a frame is ever stored', () => {
  const sheet = validatePage(emptySheet(), ['p2', 'p1', 'p5'], ['p1'], NOW);
  assert.deepEqual(Object.keys(sheet.words).sort(), ['p1', 'p2', 'p5'], 'only phrase ids');
  assert.equal(statusOf(sheet, 'p1'), STATUS.UNKNOWN);
  assert.equal(phraseGaps(LIB, sheet).map((p) => p.id).includes('p1'), true);
});

// Decision of 27/11/2026: a row of a screen of lists says what the Mots screen says of a band.
test('a row counts the phrases learned since apart from the gaps, and a family has no page of its own', () => {
  let sheet = validatePage(emptySheet(), ['p1', 'p2', 'p3'], ['p1', 'p2'], NOW);
  sheet = setStatus(sheet, 'p2', STATUS.LEARNED, NOW);
  const lists = libraryLists(LIB, sheet);
  const meeting = lists.find((l) => l.id === 'meeting');
  assert.deepEqual([meeting.total, meeting.seen, meeting.unknown, meeting.learned], [3, 3, 1, 1]);
  const react = lists.find((l) => l.id === 'react');
  assert.deepEqual([react.total, react.seen, react.unknown, react.learned], [3, 2, 1, 1]);
  assert.ok(!('page' in react) && !('pages' in react), 'a family is a page of intentions, not a list you sweep');
  assert.equal(framesSummary(LIB, sheet).learned, 1);
  assert.equal(frameLists(LIB, sheet)[0].learned, 1);
  assert.equal(familyActs(LIB, sheet, 'react').find((a) => a.id === 'disagree').learned, 1);
});

test('a list you sweep says the page where its reading goes on: the first with a phrase left, the last once all are read', () => {
  const big = clone();
  // 250 phrases in the meeting: three pages.
  for (let i = 0; i < 247; i++) big.phrases.push({ id: `x${i}`, en: `Line ${i}.`, fr: 'Ligne.', family: 'react', act: 'agree', rank: 10 + i, actRank: 10 + i, in: [{ situation: 'meeting', rank: 4 + i }], source: 'test' });
  const pages = pagesOf(listOrder(big, 'situation', 'meeting'));
  const row = (sheet) => libraryLists(big, sheet).find((l) => l.id === 'meeting');
  assert.deepEqual([row(emptySheet()).page, row(emptySheet()).pages], [1, 3]);
  // A phrase read through another list does not move the page: the first page still has phrases left.
  assert.equal(row(setStatus(emptySheet(), 'p2', STATUS.KNOWN, NOW)).page, 1);
  let sheet = validatePage(emptySheet(), pages[0], [], NOW);
  assert.equal(row(sheet).page, 2);
  sheet = validatePage(sheet, pages[2], [], NOW);
  assert.equal(row(sheet).page, 2, 'the first page with a phrase left, not the page after the last one read');
  sheet = validatePage(sheet, pages[1], [], NOW);
  assert.equal(row(sheet).page, 3);
  for (const list of libraryLists(big, sheet)) {
    if (list.kind === 'family') continue;
    assert.equal(list.page, openList(big, sheet, list.kind, list.id).pageIndex + 1, 'the row and the list it opens agree');
  }
});

test('the examples of all the frames come once each, frame after frame by rank, each frame in its own order', () => {
  assert.deepEqual(framesOrder(LIB), ['p2', 'p1', 'p5', 'p4']);
  const swapped = clone();
  swapped.frames[0].rank = 2;
  swapped.frames[1].rank = 1;
  assert.deepEqual(framesOrder(swapped), ['p4', 'p2', 'p1', 'p5']);
  assert.equal(framesOrder(LIB).length, framesSummary(LIB, emptySheet()).total);
  const old = clone();
  delete old.frames;
  assert.deepEqual(framesOrder(old), []);
});
