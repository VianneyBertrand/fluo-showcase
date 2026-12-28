// The level tests, B2 and C1 (decisions of 19/12/2026): the questions, the mixed sets, a run, its result, and how
// results travel with the answers.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { LEVELS, overview, setsOf, setOf, startRun, resumeRun, runAnswers, runInProgress, answerRun, nextQuestion, isFinished, resultOf, mergeResults, unsentResults, isValidResults, isValidRuns } from '../lib/levels.js';
import { emptyProgress, migrateProgress, isValidProgress } from '../lib/vocab.js';
import { mergeProgress, unsentAnswers } from '../lib/merge.js';
import { parseRoute, formatRoute } from '../lib/route.js';

const levels = Object.fromEntries(LEVELS.map((level) => [level, JSON.parse(readFileSync(new URL(`../data/${level}.json`, import.meta.url), 'utf8'))]));
const c1 = levels.c1;

test('every question has one hole, four different options, an answer among them, a reason in both languages and two examples', () => {
  const ids = new Set();
  for (const [level, data] of Object.entries(levels)) {
    assert.equal(data.level, level);
    for (const rule of data.rules) {
      assert.ok(data.skills.some((skill) => skill.id === rule.skill), `${rule.id}: unknown skill`);
      assert.ok(rule.title.fr && rule.title.en && rule.about, `${rule.id}: title or about missing`);
      assert.equal(rule.questions.length, 8, `${rule.id}: eight questions`);
      for (const q of rule.questions) {
        // Ids are unique across levels: a result names its questions, and the French toggle remembers them by id.
        assert.ok(!ids.has(q.id), `${q.id}: id used twice`);
        ids.add(q.id);
        assert.ok(q.id.startsWith(`${rule.id}-`), `${q.id}: not named after its rule`);
        assert.equal(q.prompt.split('___').length, 2, `${q.id}: one hole exactly`);
        assert.equal(q.options.length, 4, `${q.id}: four options`);
        assert.equal(new Set(q.options).size, 4, `${q.id}: options all different`);
        assert.ok(Number.isInteger(q.answer) && q.answer >= 0 && q.answer < 4, `${q.id}: answer out of range`);
        assert.ok(q.why.en.length > 20 && q.why.fr.length > 20, `${q.id}: the reason is missing in a language`);
        // Everyday sentences built the same way, under the explanation.
        assert.equal(q.examples.length, 2, `${q.id}: two examples`);
        assert.ok(q.examples.every((e) => e.length > 10 && !e.includes('___') && e !== q.prompt), `${q.id}: an example is empty or is the question`);
      }
    }
  }
});

// A set never tells which rule it tests: set k holds
// question k of every rule of its level, in a fixed shuffled order.
test('each set mixes one question of every rule of its level, and every question is in exactly one set', () => {
  for (const data of Object.values(levels)) {
    const sets = setsOf(data);
    assert.equal(sets.length, 8);
    for (const set of sets) {
      assert.ok(set.id.startsWith(`${data.level}-set-`), `${set.id}: the id names the level`);
      assert.deepEqual(set.questions.map((q) => q.rule).sort(), data.rules.map((r) => r.id).sort(), `${set.id}: one question per rule`);
      assert.notDeepEqual(set.questions.map((q) => q.rule), data.rules.map((r) => r.id), `${set.id}: not in the order of the rules`);
    }
    const all = sets.flatMap((set) => set.questions.map((q) => q.id));
    assert.equal(new Set(all).size, data.rules.reduce((n, r) => n + r.questions.length, 0));
    assert.deepEqual(setsOf(data).map((s) => s.questions.map((q) => q.id)), sets.map((s) => s.questions.map((q) => q.id)), 'the same order every time');
  }
});

// Within a set, each place holds the right answer twice: always picking the same letter scores 2 out of 8.
test('the right answers are spread evenly over A, B, C and D in every set', () => {
  for (const data of Object.values(levels)) {
    for (const set of setsOf(data)) {
      assert.deepEqual([0, 1, 2, 3].map((place) => set.questions.filter((q) => q.answer === place).length), [2, 2, 2, 2], `${set.id}: answers unevenly placed`);
    }
    for (const rule of data.rules) assert.ok(new Set(rule.questions.map((q) => q.answer)).size >= 3, `${rule.id}: answers too predictable`);
  }
});

// Plays a whole run, choosing `picks[i]` for question i.
function play(set, picks) {
  let run = startRun(set);
  for (const pick of picks) run = nextQuestion(answerRun(run, set, pick));
  return run;
}

test('a run scores the right picks and lists the questions missed', () => {
  const set = setOf(c1, 1);
  const picks = set.questions.map((q, i) => (i < 2 ? (q.answer + 1) % 4 : q.answer));
  const run = play(set, picks);
  assert.ok(isFinished(run, set));
  const result = resultOf(run, set, '2026-12-19T10:00:00.000Z');
  assert.deepEqual(result, { score: 6, total: 8, at: '2026-12-19T10:00:00.000Z', missed: set.questions.slice(0, 2).map((q) => q.id) });
  assert.ok(isValidResults({ 'c1-set-1': result }));
});

test('a question keeps its first answer, and the run waits for it before going on', () => {
  const set = setOf(levels.b2, 2);
  let run = startRun(set);
  assert.equal(nextQuestion(run).index, 0, 'no next question before an answer');
  run = answerRun(run, set, 3);
  run = answerRun(run, set, set.questions[0].answer);
  assert.deepEqual(run.picks, [3]);
});

test('the overview of a level counts its sets done, their mistakes, and what they say of each rule', () => {
  const empty = overview(c1, {});
  assert.equal(empty.done, 0);
  assert.equal(empty.next.id, 'c1-set-1');
  assert.deepEqual(empty.skills.map((s) => s.id), ['grammar', 'vocabulary']);
  assert.ok(empty.skills.flatMap((s) => s.rules).every((r) => r.asked === 0));
  const results = {
    'c1-set-1': { score: 6, total: 8, at: '2026-12-19T10:00:00.000Z', missed: ['inversion-1', 'linking-1'] },
    'c1-set-2': { score: 7, total: 8, at: '2026-12-19T11:00:00.000Z', missed: ['inversion-2'] },
    'b2-set-1': { score: 8, total: 8, at: '2026-12-19T12:00:00.000Z', missed: [] },
  };
  const view = overview(c1, results);
  assert.equal(view.done, 2, 'a B2 result is not a C1 one');
  assert.equal(view.mistakes, 3);
  assert.equal(view.next.id, 'c1-set-3', 'the next one is the first never done');
  const rule = (id) => view.skills.flatMap((s) => s.rules).find((r) => r.id === id);
  assert.deepEqual([rule('inversion').right, rule('inversion').asked], [0, 2]);
  assert.deepEqual([rule('linking').right, rule('linking').asked], [1, 2]);
  assert.deepEqual([rule('modals').right, rule('modals').asked], [2, 2]);
  assert.equal(overview(levels.b2, results).done, 1);
});

test('only the last run of a set is kept, and two devices keep the most recent one', () => {
  const older = { score: 8, total: 8, at: '2026-12-19T09:00:00.000Z', missed: [] };
  const newer = { score: 5, total: 8, at: '2026-12-19T11:00:00.000Z', missed: ['a', 'b', 'c'] };
  assert.deepEqual(mergeResults({ 'b2-set-1': older }, { 'b2-set-1': newer })['b2-set-1'], newer);
  assert.deepEqual(mergeResults({ 'b2-set-1': newer }, { 'b2-set-1': older })['b2-set-1'], newer, 'an older run never comes back');
  assert.deepEqual(unsentResults({ 'b2-set-1': older }, { 'b2-set-1': newer }), { 'b2-set-1': newer });
});

test('results travel with the answers: valid, merged, and kept when a tab from before the tests saves', () => {
  const result = { score: 7, total: 8, at: '2026-12-19T10:00:00.000Z', missed: ['linking-4'] };
  const stored = { ...emptyProgress(), levels: { 'c1-set-1': result } };
  assert.ok(isValidProgress(stored));
  assert.ok(!isValidProgress({ ...stored, levels: { 'c1-set-1': { score: 9, total: 8, at: 'x', missed: [] } } }), 'a score above the total is refused');
  // A tab still running the page from before the tests sends no `levels`: the results stored stay.
  const { levels: _, ...oldTab } = emptyProgress();
  assert.ok(isValidProgress(oldTab));
  assert.deepEqual(mergeProgress(stored, oldTab).levels, { 'c1-set-1': result });
  // Answers stored before the tests read with no result.
  assert.deepEqual(migrateProgress({ version: 2, lists: emptyProgress().lists, phrases: { words: {} } }).levels, {});
  assert.deepEqual(unsentAnswers(null, stored).levels, { 'c1-set-1': result });
});

test('#/test opens the level last seen, #/test/<level> a level, #/test/<level>/<n> one of its sets', () => {
  assert.deepEqual(parseRoute('#/test'), { view: 'levels' });
  assert.deepEqual(parseRoute('#/test/b2'), { view: 'levels', level: 'b2' });
  assert.deepEqual(parseRoute('#/test/c1/3'), { view: 'level-set', level: 'c1', set: 3 });
  assert.deepEqual(parseRoute('#/test/c2'), { view: 'levels' });
  assert.deepEqual(parseRoute('#/test/b2/zero'), { view: 'levels', level: 'b2' });
  assert.equal(formatRoute({ view: 'levels' }), '#/test');
  assert.equal(formatRoute({ view: 'levels', level: 'c1' }), '#/test/c1');
  assert.equal(formatRoute({ view: 'level-set', level: 'b2', set: 4 }), '#/test/b2/4');
});

// Decision of 20/12/2026 : the answers of a set not finished are kept,
// and reopening it resumes at its first question not answered.
test('a set left halfway reopens where it was left, and a finished one starts again', () => {
  const set = setOf(levels.b2, 1);
  let run = startRun(set);
  for (const q of set.questions.slice(0, 3)) run = nextQuestion(answerRun(run, set, q.answer));
  const runs = { [set.id]: { answers: runAnswers(run, set), at: '2026-12-20T10:00:00.000Z' } };
  assert.ok(isValidRuns(runs));
  const resumed = resumeRun(set, runs, {});
  assert.equal(resumed.index, 3, 'the fourth question opens');
  assert.deepEqual(resumed.picks, set.questions.slice(0, 3).map((q) => q.answer));
  assert.deepEqual(runInProgress(set, runs, {}), { answered: 3, total: 8, answers: runs[set.id].answers });
  const row = overview(levels.b2, {}, runs).sets[0];
  assert.equal(row.inProgress.answered, 3);
  // Finished later: the result is newer, so the run is over, without being deleted.
  const results = { [set.id]: { score: 8, total: 8, at: '2026-12-20T10:05:00.000Z', missed: [] } };
  assert.equal(runInProgress(set, runs, results), null);
  assert.equal(resumeRun(set, runs, results).index, 0, 'a finished set starts again');
  // Started again after the result: in progress again.
  const again = { [set.id]: { answers: { [set.questions[0].id]: 1 }, at: '2026-12-20T11:00:00.000Z' } };
  assert.equal(runInProgress(set, again, results).answered, 1);
});

test('all answered but the result not shown: the last question opens, answered, one touch from the result', () => {
  const set = setOf(levels.c1, 3);
  const answers = Object.fromEntries(set.questions.map((q) => [q.id, q.answer]));
  const run = resumeRun(set, { [set.id]: { answers, at: '2026-12-20T10:00:00.000Z' } }, {});
  assert.equal(run.index, 7);
  assert.equal(run.picks.length, 8);
});

test('runs in progress travel with the answers: valid, merged by date, kept when a tab from before saves', () => {
  const runs = { 'b2-set-1': { answers: { 'past-1': 2 }, at: '2026-12-20T10:00:00.000Z' } };
  const stored = { ...emptyProgress(), levelRuns: runs };
  assert.ok(isValidProgress(stored));
  assert.ok(!isValidProgress({ ...stored, levelRuns: { 'b2-set-1': { answers: { 'past-1': 7 }, at: 'x' } } }), 'a pick out of range is refused');
  const { levelRuns: _, ...oldTab } = emptyProgress();
  assert.deepEqual(mergeProgress(stored, oldTab).levelRuns, runs);
  const newer = { 'b2-set-1': { answers: { 'past-1': 2, 'questions-1': 0 }, at: '2026-12-20T10:01:00.000Z' } };
  assert.deepEqual(mergeProgress(stored, { ...stored, levelRuns: newer }).levelRuns, newer);
  assert.deepEqual(unsentAnswers(null, stored).levelRuns, runs);
  assert.deepEqual(migrateProgress({ version: 2, lists: emptyProgress().lists, phrases: { words: {} } }).levelRuns, {});
});
