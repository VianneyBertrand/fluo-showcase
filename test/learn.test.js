import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { STATUS, emptySheet, setStatus, bandOrder, pagesOf, validatePage, gaps } from '../lib/vocab.js';
import {
  isTest, normalize, sentencesOf, meaningOf, makeStep, buildSteps, startTunnel, currentStep, isCorrect,
  answerStep, nextStep, verdict, canLearn, nextGap,
} from '../lib/learn.js';

const data = (file) => JSON.parse(readFileSync(new URL(`../data/${file}`, import.meta.url)));
const dictionaries = { examples: data('examples.json'), natures: data('natures.json'), translations: data('translations.json'), synonyms: data('synonyms.json') };
const LISTS = { nation: data('words.json'), subtitles: data('subtitles-words.json') };
const NOW = '2026-11-26T10:00:00.000Z';
// One context per list, as the page builds one per tunnel: its other gaps are a handful of real words.
const contextOf = (list, extra = {}) => ({ words: LISTS[list], gapWords: ['chip', 'hunger', 'husband', 'lot', 'odd', 'ought', 'rid'], canSpeak: true, ...dictionaries, ...extra });
const CTX = { nation: contextOf('nation'), subtitles: contextOf('subtitles') };

// The right answer of a step, as the reader would give it.
const rightAnswer = (step) => (step.kind === 'type' || step.kind === 'listen' ? step.accept[0] : step.answer);
const wrongAnswer = (step) => (step.kind === 'type' || step.kind === 'listen' ? 'zzzz' : (step.answer + 1) % step.options.length);

function related(word) {
  const found = new Set();
  const add = (list) => (list ?? []).forEach((w) => found.add(w.toLowerCase()));
  for (const line of dictionaries.natures[word] ?? []) { add(line.syn); add(line.ant); }
  const own = dictionaries.synonyms[word];
  add(own?.syn); add(own?.ant);
  for (const group of own?.other ?? []) { add(group.syn); add(group.ant); }
  return found;
}

// A step with choices is fair: four different answers, one of them right, none of them another right answer.
function assertChoices(step, word, label) {
  assert.equal(step.options.length, 4, label);
  assert.equal(new Set(step.options.map(normalize)).size, 4, `${label}: four different answers`);
  assert.ok(Number.isInteger(step.answer) && step.answer >= 0 && step.answer < 4, label);
  const meaning = meaningOf(word, dictionaries);
  if (step.kind === 'meaning') {
    assert.equal(step.options[step.answer], meaning, label);
    const terms = new Set(meaning.toLowerCase().split(/[;,]/).map((t) => t.trim()));
    step.options.forEach((option, i) => {
      if (i === step.answer) return;
      assert.ok(!option.toLowerCase().split(/[;,]/).some((t) => terms.has(t.trim())), `${label}: « ${option} » shares a French term with the right answer`);
    });
  } else {
    assert.equal(step.options[step.answer], word, label);
    const tied = related(word);
    step.options.forEach((option, i) => {
      if (i !== step.answer) assert.ok(!tied.has(option.toLowerCase()), `${label}: ${option} is a synonym or an antonym of ${word}`);
    });
  }
}

test('every word of both lists: its sentences hold the form they announce, and the cheap steps are well formed', () => {
  for (const [list, words] of Object.entries(LISTS)) {
    for (const { word } of words) {
      const sentences = sentencesOf(word, dictionaries.examples);
      for (const s of sentences) {
        assert.equal(s.en.slice(s.at[0], s.at[1]), s.form, `${word}: ${s.en}`);
        assert.ok(s.form.trim().length > 0, word);
      }
      const meaning = meaningOf(word, dictionaries);
      const read = makeStep('read', word, CTX[list]);
      assert.equal(read === null, !meaning && !sentences.length, `${word}: a reading step whenever there is something to read`);
      if (read) assert.ok(!isTest(read) && read.sentences.length <= 4); // 3 or 4 since 19/12/2026 (2 before)
      for (const round of [1, 2, 3]) {
        const typed = makeStep('type', word, CTX[list], { round });
        assert.equal(typed === null, !meaning && !sentences.length, word);
        if (!typed) continue;
        assert.ok(typed.accept.includes(normalize(word)), `${word}: the word itself is always a right answer`);
        if (typed.sentence) assert.ok(typed.accept.includes(normalize(typed.sentence.form)), `${word}: the form of the sentence is a right answer`);
        else assert.equal(typed.meaning, meaning);
        assert.ok(isCorrect(typed, ` ${word.toUpperCase()} `), `${word}: case and spaces never make an answer wrong`);
      }
      const heard = makeStep('listen', word, CTX[list], { round: 2 });
      assert.equal(heard === null, !meaning, word);
      assert.equal(makeStep('listen', word, { ...CTX[list], canSpeak: false }, { round: 2 }), null, 'no voice, no dictation');
    }
  }
});

// The steps with choices need the whole list to pick wrong answers from: checked on one word in five of each list,
// and on every gap of the context.
test('the steps with choices, across both lists and three rounds: four answers, one right, no second right answer', () => {
  for (const [list, words] of Object.entries(LISTS)) {
    const sample = [...words.filter((_, i) => i % 5 === 0).map((w) => w.word), ...CTX[list].gapWords.filter((w) => words.some((x) => x.word === w))];
    for (const word of sample) {
      for (const round of [1, 2, 3]) {
        const tunnel = startTunnel(word, CTX[list], round);
        const steps = tunnel ? tunnel.steps : buildSteps(word, CTX[list], round);
        assert.deepEqual(steps.map((s) => s.kind), [...new Set(steps.map((s) => s.kind))], `${word}: no kind twice in a round`);
        if (round > 1) assert.ok(!steps.some((s) => s.kind === 'read'), 'only the first round starts by reading');
        for (const step of steps) {
          assert.equal(step.word, word);
          if ('options' in step) assertChoices(step, word, `${list}/${word}/${round}/${step.kind}`);
          if (step.kind === 'pick') assert.ok(step.sentence && step.sentence.form, `${word}: a hole needs a sentence`);
        }
        assert.equal(tunnel === null, !steps.some(isTest), `${word}: a tunnel whenever there is a test`);
        if (tunnel) assert.equal(tunnel.tests, steps.filter(isTest).length);
      }
    }
  }
});

test('the first round of a full card is read, meaning, pick, type; the next ones take the word another way', () => {
  assert.deepEqual(buildSteps('load', CTX.nation, 1).map((s) => s.kind), ['read', 'meaning', 'pick', 'type']);
  assert.deepEqual(buildSteps('load', CTX.nation, 2).map((s) => s.kind), ['reverse', 'listen', 'pick', 'type']);
  assert.deepEqual(buildSteps('load', contextOf('nation', { canSpeak: false }), 2).map((s) => s.kind), ['reverse', 'pick', 'type']);
  // The same word, round and attempt always give the same steps: the screen can be drawn again without the answers moving.
  assert.deepEqual(buildSteps('load', contextOf('nation'), 1), buildSteps('load', CTX.nation, 1));
  // No two steps of the first round show the same sentence, and the second round moves to other sentences.
  const [read, meaning, pick, type] = buildSteps('load', CTX.nation, 1);
  const shown = [...read.sentences, meaning.sentence, pick.sentence, type.sentence].map((s) => s.en);
  assert.equal(new Set(shown).size, 5);
  assert.notEqual(buildSteps('load', CTX.nation, 2).find((s) => s.kind === 'pick').sentence.en, pick.sentence.en);
});

test('the other gaps of the reader come first among the wrong words', () => {
  const pick = buildSteps('load', CTX.nation, 1).find((s) => s.kind === 'pick');
  const wrong = pick.options.filter((_, i) => i !== pick.answer);
  assert.ok(wrong.every((w) => CTX.nation.gapWords.includes(w)), `${wrong} are all gaps`);
  const alone = buildSteps('load', contextOf('nation', { gapWords: [] }), 1).find((s) => s.kind === 'pick');
  assert.equal(alone.options.length, 4, 'without other gaps the list gives the wrong words');
});

// Decision of 26/11/2026: in a sentence, the form it takes there and the word itself are both right.
test('a typed answer: the form of the sentence or the word, whatever the case, the apostrophe or the spaces', () => {
  // Whatever sentences load has (they changed on 19/12/2026): the form in the sentence and the word itself are right.
  for (const attempt of [0, 1, 2]) {
    const step = makeStep('type', 'load', CTX.nation, { attempt });
    const form = step.sentence.form;
    assert.match(form, /^load(s|ed|ing)?$/i, form);
    for (const value of [form, 'load', ` ${form.toUpperCase()} `, 'LOAD']) assert.ok(isCorrect(step, value), value);
    const other = /ing$/i.test(form) ? 'loaded' : 'loading';
    for (const value of ['', other, 'lode', 'loa']) assert.ok(!isCorrect(step, value), `${form}: ${value}`);
  }
  assert.equal(normalize(' O’Clock  now '), "o'clock now");
});

test('a round answered right from end to end: done, passed, flawless, nothing added', () => {
  for (const round of [1, 2]) {
    let tunnel = startTunnel('load', CTX.nation, round);
    const planned = tunnel.steps.length;
    let guard = 0;
    while (!tunnel.done && guard++ < 20) {
      const step = currentStep(tunnel);
      if (isTest(step)) {
        assert.equal(nextStep(tunnel), tunnel, 'a test is answered before going on');
        tunnel = answerStep(tunnel, rightAnswer(step), CTX.nation);
        assert.deepEqual(tunnel.answered.correct, true);
        assert.equal(answerStep(tunnel, wrongAnswer(step), CTX.nation), tunnel, 'a step is answered once');
      }
      tunnel = nextStep(tunnel);
    }
    assert.equal(tunnel.steps.length, planned);
    assert.equal(currentStep(tunnel), null);
    assert.deepEqual(verdict(tunnel), { passed: true, flawless: true, mistakes: 0, tests: tunnel.steps.filter(isTest).length });
  }
});

// Decision of 26/11/2026: a step answered wrong comes back at the end of the round, on another sentence; the round is
// passed once every test has been answered right, and it is flawless only without any wrong answer.
test('a wrong answer sends the step back to the end of the round, one attempt further, and the round is no longer flawless', () => {
  // The kinds of a word's rounds (the phrases have theirs, tested in learn-phrase.test.js).
  for (const kind of ['meaning', 'reverse', 'pick', 'type', 'listen']) {
    const round = kind === 'meaning' ? 1 : 2;
    let tunnel = startTunnel('load', CTX.nation, round);
    const planned = tunnel.steps.length;
    const tests = tunnel.tests;
    let failed = false;
    let guard = 0;
    while (!tunnel.done && guard++ < 30) {
      const step = currentStep(tunnel);
      if (isTest(step)) {
        const wrong = step.kind === kind && !failed;
        tunnel = answerStep(tunnel, wrong ? wrongAnswer(step) : rightAnswer(step), CTX.nation);
        if (wrong) {
          failed = true;
          assert.equal(tunnel.answered.correct, false);
          const again = tunnel.steps[tunnel.steps.length - 1];
          assert.equal(again.kind, kind);
          assert.equal(again.attempt, step.attempt + 1);
          if (step.sentence) assert.notEqual(again.sentence.en, step.sentence.en, `${kind}: another sentence`);
          assert.ok(!verdict(tunnel).passed, 'not passed while a step is waiting');
        }
      }
      tunnel = nextStep(tunnel);
    }
    assert.ok(failed, `${kind} was met`);
    assert.equal(tunnel.steps.length, planned + 1);
    assert.deepEqual(verdict(tunnel), { passed: true, flawless: false, mistakes: 1, tests });
  }
});

test('a word with nothing to be tested on has no tunnel; a word with a sense only is tested on its sense', () => {
  const bare = { ...contextOf('nation'), examples: {}, natures: {}, translations: {}, synonyms: {} };
  assert.equal(startTunnel('load', bare), null);
  assert.deepEqual(buildSteps('load', bare), []);
  const senseOnly = { ...contextOf('nation'), examples: {} };
  assert.deepEqual(buildSteps('load', senseOnly, 1).map((s) => s.kind), ['read', 'meaning', 'type']);
  const typed = buildSteps('load', senseOnly, 1).find((s) => s.kind === 'type');
  assert.equal(typed.sentence, null);
  assert.equal(typed.meaning, meaningOf('load', dictionaries));
  assert.deepEqual(buildSteps('load', senseOnly, 2).map((s) => s.kind), ['reverse', 'listen', 'type']);
});

// Decision of 26/11/2026: the tunnel opens on what the reader marked (a gap, or a word learned since), never on a word
// not seen or known at first sight.
test('a tunnel opens on a gap or a learned word only; the next gap follows the order of the list and wraps', () => {
  const words = LISTS.nation;
  const page = pagesOf(bandOrder(words, 1))[0];
  let sheet = validatePage(emptySheet(), page, page.slice(0, 3), NOW);
  const [a, b, c] = gaps(words, sheet).map((w) => w.word);
  assert.ok(canLearn(sheet, a));
  assert.ok(!canLearn(sheet, page[10]), 'known at first sight');
  assert.ok(!canLearn(sheet, 'zzzz') && !canLearn(emptySheet(), a), 'not seen');
  assert.equal(nextGap(words, sheet, a), b);
  assert.equal(nextGap(words, sheet, b), c);
  assert.equal(nextGap(words, sheet, c), a, 'after the last gap, the first');
  sheet = setStatus(sheet, a, STATUS.LEARNED, NOW);
  assert.ok(canLearn(sheet, a), 'a learned word can be gone over again');
  assert.equal(nextGap(words, sheet, a), b, 'once learned, the word is not its own next gap');
  assert.equal(nextGap(words, sheet, c), b);
  sheet = setStatus(setStatus(sheet, b, STATUS.LEARNED, NOW), c, STATUS.LEARNED, NOW);
  assert.equal(nextGap(words, sheet, a), null);
});
