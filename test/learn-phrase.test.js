import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { STATUS, emptySheet, setStatus } from '../lib/vocab.js';
import { phraseGaps } from '../lib/phrases.js';
import { isTest, normalize, bare, isCorrect, answerStep, nextStep, currentStep, verdict } from '../lib/learn.js';
import { tilesOf, keyWordOf, makePhraseStep, buildPhraseSteps, startPhraseTunnel, phraseContext, canLearnPhrase, nextPhraseGap } from '../lib/learn-phrase.js';
import { LIB } from './fixtures/phrases.js';

const library = JSON.parse(readFileSync(new URL('../data/phrases.json', import.meta.url)));
const byId = new Map(library.phrases.map((p) => [p.id, p]));
const gapIds = library.phrases.filter((_, i) => i % 97 === 0).map((p) => p.id);
const CTX = phraseContext({ library, gapIds, canSpeak: true });
const NOW = '2026-11-26T10:00:00.000Z';
const rightAnswer = (step) => ('options' in step ? step.answer : step.tiles ? step.phrase.en : step.accept[0]);
const wrongAnswer = (step) => ('options' in step ? (step.answer + 1) % step.options.length : 'zzzz');

// Decision of 26/11/2026: the wrong answers are phrases of other families only, so that none of them can also be right.
test('every phrase of the library, three rounds: well-formed steps, four fair choices, tiles that rebuild the phrase', () => {
  for (const phrase of library.phrases) {
    for (const round of [1, 2, 3]) {
      const steps = buildPhraseSteps(phrase.id, CTX, round);
      const kinds = steps.map((s) => s.kind);
      assert.deepEqual(kinds, [...new Set(kinds)], `${phrase.id}: no kind twice in a round`);
      assert.equal(kinds.includes('read'), round === 1, `${phrase.id}: only the first round starts by reading`);
      assert.ok(steps.filter(isTest).length >= 3, `${phrase.id}, round ${round}: at least three tests`);
      for (const step of steps) {
        const label = `${phrase.id}/${round}/${step.kind}`;
        assert.equal(step.of, 'phrase');
        assert.equal(step.subject, phrase.id);
        if ('options' in step) {
          assert.equal(step.options.length, 4, label);
          if (step.kind === 'intention') {
            const act = library.acts.find((a) => a.id === phrase.act);
            assert.equal(step.options[step.answer], act.label, label);
            for (const option of step.options) {
              if (option !== act.label) assert.ok(library.acts.some((a) => a.label === option && a.family !== phrase.family), `${label}: « ${option} » is an intention of another family`);
            }
            continue;
          }
          const right = step.kind === 'meaning' ? phrase.fr : phrase.en;
          assert.equal(step.options[step.answer], right, label);
          assert.equal(new Set(step.options.map(normalize)).size, 4, `${label}: four different answers`);
          for (const option of step.options) {
            if (option === right) continue;
            // Some French is shared by two phrases (« C'est qui ? »): the option comes from one of another family.
            const sources = library.phrases.filter((p) => (step.kind === 'meaning' ? p.fr : p.en) === option);
            assert.ok(sources.length, `${label}: « ${option} » is a phrase of the library`);
            assert.ok(sources.some((p) => p.family !== phrase.family), `${label}: « ${option} » is of the same family`);
          }
        }
        if (step.tiles) {
          assert.ok(step.tiles.length >= 3, label);
          assert.deepEqual([...step.tiles].sort(), [...tilesOf(phrase.en)].sort(), `${label}: the tiles are the words of the phrase`);
          assert.ok(isCorrect(step, tilesOf(phrase.en).join(' ')), `${label}: the tiles in order are right`);
          assert.ok(isCorrect(step, phrase.en), label);
          if (new Set(step.tiles).size > 1) assert.notEqual(step.tiles.join(' '), tilesOf(phrase.en).join(' '), `${label}: never already in order`);
        }
        if (step.kind === 'hole') {
          assert.equal(phrase.en.slice(step.hole.at[0], step.hole.at[1]), step.hole.form, label);
          assert.ok(isCorrect(step, ` ${step.hole.form.toUpperCase()} `), label);
        }
      }
      const tunnel = startPhraseTunnel(phrase.id, CTX, round);
      assert.ok(tunnel, `${phrase.id}: every phrase has a tunnel`);
    }
  }
});

test('the tiles leave out the end mark and the capital of the first word, and keep « I »', () => {
  assert.deepEqual(tilesOf('Could you say that again?'), ['could', 'you', 'say', 'that', 'again']);
  assert.deepEqual(tilesOf("I'm on mute."), ["I'm", 'on', 'mute']);
  assert.deepEqual(tilesOf('I see it differently.'), ['I', 'see', 'it', 'differently']);
  assert.deepEqual(tilesOf('OK, got it!'), ['OK,', 'got', 'it']);
  assert.deepEqual(tilesOf('It works.'), ['it', 'works']);
  // Put back in order, a phrase is compared on its words: the punctuation and the capitals never make it wrong.
  assert.equal(bare('Okay, got it.'), bare('okay got it'));
});

test('the key word of a hole: the longest word that carries meaning; none for a single word or small words only', () => {
  assert.equal(keyWordOf('Could you say that again?').text, 'again');
  assert.equal(keyWordOf("I didn't catch that.").text, "didn't");
  assert.equal(keyWordOf('Let me share my screen.').text, 'screen');
  assert.equal(keyWordOf('Who?'), null);
  assert.equal(keyWordOf('Is it you?'), null);
});

test('round one of a long phrase is read, meaning, intention, order; a short one is read, meaning, intention, reverse', () => {
  const long = library.phrases.find((p) => tilesOf(p.en).length >= 5);
  assert.deepEqual(buildPhraseSteps(long.id, CTX, 1).map((s) => s.kind), ['read', 'meaning', 'intention', 'order']);
  assert.deepEqual(buildPhraseSteps(long.id, CTX, 2).map((s) => s.kind), ['reverse', 'listen', 'hole', 'intention']);
  const short = library.phrases.find((p) => p.en === 'Who?');
  assert.deepEqual(buildPhraseSteps(short.id, CTX, 1).map((s) => s.kind), ['read', 'meaning', 'intention', 'reverse']);
  const heard = makePhraseStep('listen', short.id, CTX, { round: 2 });
  assert.ok('options' in heard && !heard.tiles, 'too short to be put in order: heard, then picked among four');
  assert.equal(makePhraseStep('listen', long.id, phraseContext({ library, canSpeak: false }), { round: 2 }), null, 'no voice, no dictation');
  // The intention is asked from the phrase: its act among three acts of other families.
  const intention = makePhraseStep('intention', 'p0131', CTX);
  assert.equal(intention.options[intention.answer], 'Poser une question');
  assert.notDeepEqual(makePhraseStep('intention', 'p0131', CTX, { round: 2 }).options, intention.options, 'another round, other intentions');
  // The reading step says where the phrase serves.
  const read = makePhraseStep('read', 'p0131', CTX);
  assert.equal(read.act, 'Poser une question');
  assert.deepEqual(read.serves, ['Réunion', 'Test utilisateur']);
});

// Decision of 26/11/2026: a question never stands alone among statements (nor a statement among questions): the
// final « ? » would give the answer away.
test('the four choices end alike: all questions or all statements, in English and in French, for every phrase', () => {
  const asks = (text) => /\?\s*$/.test(text);
  for (const phrase of library.phrases) {
    for (const round of [1, 2]) {
      for (const step of buildPhraseSteps(phrase.id, CTX, round).filter((s) => 'options' in s && s.kind !== 'intention')) {
        const right = asks(step.options[step.answer]);
        assert.ok(step.options.every((o) => asks(o) === right), `${phrase.id}/${round}/${step.kind}: ${step.options.join(' / ')}`);
      }
    }
  }
});

test('the other phrase gaps of the reader come first among the wrong answers', () => {
  const phrase = library.phrases.find((p) => tilesOf(p.en).length === 4 && p.family === 'social');
  const others = library.phrases.filter((p) => p.family !== 'social' && Math.abs(tilesOf(p.en).length - 4) <= 1).slice(0, 3).map((p) => p.id);
  const ctx = phraseContext({ library, gapIds: others, canSpeak: true });
  const step = makePhraseStep('reverse', phrase.id, ctx);
  const wrong = step.options.filter((_, i) => i !== step.answer);
  assert.deepEqual(new Set(wrong), new Set(others.map((id) => byId.get(id).en)));
});

test('a wrong answer on a phrase comes back at the end of the round, and the round is passed once it is answered right', () => {
  const long = library.phrases.find((p) => tilesOf(p.en).length >= 5);
  for (const kind of ['meaning', 'intention', 'order', 'reverse', 'listen', 'hole']) {
    const round = ['meaning', 'order'].includes(kind) ? 1 : 2;
    let tunnel = startPhraseTunnel(long.id, CTX, round);
    let failed = false;
    let guard = 0;
    while (!tunnel.done && guard++ < 20) {
      const step = currentStep(tunnel);
      if (isTest(step)) {
        const wrong = step.kind === kind && !failed;
        tunnel = answerStep(tunnel, wrong ? wrongAnswer(step) : rightAnswer(step), CTX);
        if (wrong) {
          failed = true;
          assert.equal(tunnel.answered.correct, false, kind);
          assert.equal(tunnel.steps[tunnel.steps.length - 1].kind, kind);
          assert.equal(tunnel.steps[tunnel.steps.length - 1].of, 'phrase', `${kind}: built again as a phrase step`);
        } else assert.equal(tunnel.answered.correct, true, `${kind}: ${step.kind} answered right`);
      }
      tunnel = nextStep(tunnel);
    }
    assert.ok(failed, `${kind} was met`);
    assert.deepEqual(verdict(tunnel), { passed: true, flawless: false, mistakes: 1, tests: tunnel.tests });
  }
});

// Decision of 26/11/2026: the tunnel opens on a phrase the reader marked; the next one follows the order of Lacunes.
test('a phrase tunnel opens on a gap or a learned phrase; the next gap follows the order of the Lacunes screen and wraps', () => {
  let sheet = ['p1', 'p3', 'p4'].reduce((s, id) => setStatus(s, id, STATUS.UNKNOWN, NOW), setStatus(emptySheet(), 'p2', STATUS.KNOWN, NOW));
  const order = phraseGaps(LIB, sheet).map((p) => p.id);
  assert.deepEqual(order, ['p1', 'p3', 'p4']);
  assert.ok(canLearnPhrase(sheet, 'p1'));
  assert.ok(!canLearnPhrase(sheet, 'p2') && !canLearnPhrase(sheet, 'p5'), 'known, or not seen');
  assert.equal(nextPhraseGap(LIB, sheet, 'p1'), 'p3');
  assert.equal(nextPhraseGap(LIB, sheet, 'p4'), 'p1', 'after the last, the first');
  sheet = setStatus(sheet, 'p3', STATUS.LEARNED, NOW);
  assert.ok(canLearnPhrase(sheet, 'p3'));
  assert.equal(nextPhraseGap(LIB, sheet, 'p3'), 'p4');
  sheet = setStatus(setStatus(sheet, 'p1', STATUS.LEARNED, NOW), 'p4', STATUS.LEARNED, NOW);
  assert.equal(nextPhraseGap(LIB, sheet, 'p1'), null);
  assert.equal(startPhraseTunnel('nope', CTX), null);
});
