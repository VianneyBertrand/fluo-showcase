// The level tests (decisions of 19/12/2026): what a placement test checks at B2 and at C1 (data/b2.json, data/c1.json),
// one question at a time, the explanation after each answer. Pure functions: the sets, a run, its result, and the
// overview of what was done. Both levels work the same way; only their questions differ.
//
// The questions are kept by rule (inversion, prepositions…). They are played in mixed sets: set k holds question k of every rule of the level, shuffled, so a
// question never tells which rule it tests. The rule shows only once the question is answered.
//
// A result is kept per set in the progress, under `levels`: { [setId]: { score, total, at, missed } }, the id naming
// the level (b2-set-1, c1-set-1).
// - It is written when the last question of a run is answered and the result is shown.
// - Only the last run of a set is kept: the overview says where the reader stands now, not their best day.
// - missed: the ids of the questions answered wrong in that run. The overview counts them by rule.
// - Two devices merge their results like the answers: the most recent `at` wins (lib/merge.js).
//
// The answers of a set not finished are kept too (decision of 20/12/2026), under `levelRuns`: { [setId]: { answers: { [questionId]: pick }, at } }, saved as the answers are given.
// Reopening the set resumes at its first question not answered. A run counts only while it is newer than the set's
// result: finishing writes a newer result, so the run is over without being deleted (a merge never deletes, and a
// deleted run would come back from another device). Starting the set again writes a newer run.

export const LEVELS = ['b2', 'c1'];

const isCount = (n) => Number.isInteger(n) && n >= 0;

export function isValidResult(result) {
  return Boolean(result)
    && isCount(result.score)
    && isCount(result.total)
    && result.score <= result.total
    && typeof result.at === 'string'
    && Array.isArray(result.missed)
    && result.missed.every((id) => typeof id === 'string');
}

export function isValidResults(results) {
  return Boolean(results) && typeof results === 'object' && !Array.isArray(results) && Object.values(results).every(isValidResult);
}

const isPick = (n) => Number.isInteger(n) && n >= 0 && n < 4;
const isMap = (value) => Boolean(value) && typeof value === 'object' && !Array.isArray(value);

export function isValidRuns(runs) {
  return isMap(runs) && Object.values(runs).every((run) => isMap(run) && typeof run.at === 'string' && isMap(run.answers) && Object.values(run.answers).every(isPick));
}

// For a set on both sides, the most recent entry wins; a tie keeps `incoming`, as for the answers. The same rule
// merges the results and the runs in progress.
export function mergeResults(base = {}, incoming = {}) {
  const merged = { ...base };
  for (const [id, result] of Object.entries(incoming)) {
    if (!merged[id] || result.at >= merged[id].at) merged[id] = result;
  }
  return merged;
}

// The results of `current` that `acknowledged` does not hold with the same date.
export function unsentResults(acknowledged = {}, current = {}) {
  return Object.fromEntries(Object.entries(current).filter(([id, result]) => acknowledged[id]?.at !== result.at));
}

// ---- The sets ----

// A fixed shuffle, the same on every device and every visit (the one lib/vocab.js uses for Nation's bands).
function mulberry32(seed) {
  return function () {
    seed |= 0;
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// As many sets as the shortest rule has questions. Each question of a set carries its rule.
export function setsOf(data) {
  const count = Math.min(...data.rules.map((rule) => rule.questions.length));
  return Array.from({ length: count }, (_, k) => {
    const questions = data.rules.map((rule) => ({ ...rule.questions[k], rule: rule.id }));
    const random = mulberry32((k + 1) * 7919);
    for (let i = questions.length - 1; i > 0; i--) {
      const j = Math.floor(random() * (i + 1));
      [questions[i], questions[j]] = [questions[j], questions[i]];
    }
    return { id: `${data.level}-set-${k + 1}`, level: data.level, number: k + 1, questions };
  });
}

// What a run is played on: a set of a level, by its number.
export const setOf = (data, number) => (data ? setsOf(data).find((set) => set.number === number) ?? null : null);
export const ruleOf = (data, id) => data.rules.find((rule) => rule.id === id) ?? null;

// ---- A run: one pass through an exercise ----

// index: the question open; picks: the option chosen for each question answered so far.
export const startRun = (exercise) => ({ exerciseId: exercise.id, index: 0, picks: [] });

// The run of a set still in progress, or null: answered at least once since its last result, and not finished.
export function runInProgress(set, runs = {}, results = {}) {
  const run = runs[set.id];
  if (!run) return null;
  const result = results[set.id];
  if (result && !(run.at > result.at)) return null;
  const answered = set.questions.filter((q) => q.id in run.answers).length;
  return answered ? { answered, total: set.questions.length, answers: run.answers } : null;
}

// A run picked up where it was left: the answers given in the set's order, up to the first question not answered.
// All answered (the result not shown yet): the last question opens, answered, one touch from the result.
export function resumeRun(set, runs = {}, results = {}) {
  const run = runInProgress(set, runs, results);
  if (!run) return startRun(set);
  const picks = [];
  for (const q of set.questions) {
    if (!(q.id in run.answers)) break;
    picks.push(run.answers[q.id]);
  }
  return { exerciseId: set.id, index: Math.min(picks.length, set.questions.length - 1), picks };
}

// What is kept of a run while it goes on: its answers by question.
export const runAnswers = (run, set) => Object.fromEntries(run.picks.map((pick, i) => [set.questions[i].id, pick]));

export const questionOf = (run, exercise) => exercise.questions[run.index] ?? null;
export const isAnswered = (run) => run.picks.length > run.index;
export const isFinished = (run, exercise) => run.index >= exercise.questions.length;

// An answer counts once: a question already answered keeps its first pick.
export function answerRun(run, exercise, pick) {
  if (isFinished(run, exercise) || isAnswered(run)) return run;
  return { ...run, picks: [...run.picks, pick] };
}

// The next question; past the last one, the run is finished. Never before the open question is answered.
export const nextQuestion = (run) => (isAnswered(run) ? { ...run, index: run.index + 1 } : run);

export function resultOf(run, exercise, at) {
  const missed = exercise.questions.filter((question, i) => run.picks[i] !== question.answer).map((question) => question.id);
  return { score: exercise.questions.length - missed.length, total: exercise.questions.length, at, missed };
}

// ---- The overview ----

// The sets, each with its last result or null; done: sets with a result; mistakes: the questions missed in their last
// run; next: the first set never done, else null.
// rules: by skill, each rule with what the sets done say of it: asked (one question per set done) and right.
export function overview(data, results = {}, runs = {}) {
  const sets = setsOf(data).map((set) => ({ ...set, result: results[set.id] ?? null, inProgress: runInProgress(set, runs, results) }));
  const done = sets.filter((set) => set.result);
  const ruleOfQuestion = new Map(data.rules.flatMap((rule) => rule.questions.map((q) => [q.id, rule.id])));
  const missedBy = {};
  for (const set of done) for (const id of set.result.missed) missedBy[ruleOfQuestion.get(id)] = (missedBy[ruleOfQuestion.get(id)] ?? 0) + 1;
  const rules = data.rules.map((rule) => ({ ...rule, asked: done.length, right: done.length - (missedBy[rule.id] ?? 0) }));
  return {
    sets,
    total: sets.length,
    done: done.length,
    mistakes: done.reduce((sum, set) => sum + set.result.missed.length, 0),
    next: sets.find((set) => !set.result) ?? null,
    skills: data.skills
      .map((skill) => ({ ...skill, rules: rules.filter((rule) => rule.skill === skill.id) }))
      .filter((skill) => skill.rules.length),
  };
}
