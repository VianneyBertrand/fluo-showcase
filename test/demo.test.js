import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { BANDS, STATUS, LISTS, bandStats, isValidProgress, statusOf } from '../lib/vocab.js';
import { listPhrases } from '../lib/phrases.js';
import { DEMO_PLAN, demoProgress, isDemo } from '../lib/demo.js';

const read = (path) => JSON.parse(readFileSync(new URL(`../${path}`, import.meta.url)));
const WORDS = { nation: read('data/words.json'), subtitles: read('data/subtitles-words.json') };
const LIBRARY = read('data/phrases.json');

// Decision of 27/11/2026: /?demo opens the app on made-up answers, always the same ones.
test('the demo answers are a valid progress, the same at every visit', () => {
  const demo = demoProgress(WORDS, LIBRARY);
  assert.ok(isValidProgress(demo));
  assert.deepEqual(demoProgress(WORDS, LIBRARY), demo);
});

test('the demo reads what its plan says, band by band, with gaps and a few words learned since', () => {
  const demo = demoProgress(WORDS, LIBRARY);
  for (const list of LISTS) {
    const stats = bandStats(WORDS[list], demo.lists[list]);
    for (const band of BANDS) {
      const plan = DEMO_PLAN[list].find((p) => p.band === band);
      const s = stats[band - 1];
      if (!plan) {
        assert.equal(s.seen, 0, `${list} ${band}k not read`);
        continue;
      }
      assert.equal(s.seen, Math.min(s.total, plan.pages * 100), `${list} ${band}k`);
      assert.equal(s.learned, DEMO_PLAN.learnedPerBand, `${list} ${band}k learned`);
      assert.ok(s.unknown > 0, `${list} ${band}k has gaps`);
      // The share of gaps stays near the plan: the screens look like a real reader's.
      const share = (s.unknown + s.learned) / s.seen;
      assert.ok(Math.abs(share - plan.unknown) < plan.unknown, `${list} ${band}k: ${share}`);
    }
  }
  const phrases = listPhrases(LIBRARY, 'situation', DEMO_PLAN.phrases.situation).slice(0, DEMO_PLAN.phrases.read);
  assert.equal(Object.keys(demo.phrases.words).length, phrases.length);
  assert.equal(phrases.filter((p) => statusOf(demo.phrases, p.id) === STATUS.UNKNOWN).length, DEMO_PLAN.phrases.unknown);
});

test('the demo is asked by ?demo, whatever follows, and only by it', () => {
  assert.equal(isDemo('?demo'), true);
  assert.equal(isDemo('?demo=1'), true);
  assert.equal(isDemo('?x=1&demo'), true);
  assert.equal(isDemo(''), false);
  assert.equal(isDemo('?demonstration'), false);
});
