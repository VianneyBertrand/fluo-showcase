import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { parseRoute, formatRoute } from '../lib/route.js';
import {
  BANDS, LISTS, STATUS, emptySheet, bandOrder, pagesOf, validatePage, bandStats, nextPageIndex, toggleWord,
  resumeBand, pageSteps, pageTally,
} from '../lib/vocab.js';

const words = JSON.parse(readFileSync(new URL('../data/words.json', import.meta.url)));
const NOW = '2026-11-15T10:00:00.000Z';

test('every screen has an address that leads back to it: home, gaps, lesson, and each band of each list', () => {
  const routes = [{ view: 'home' }, { view: 'words' }, { view: 'gaps' }, { view: 'sounds' }];
  for (const list of LISTS) for (const band of BANDS) routes.push({ view: 'exercise', list, band });
  for (const route of routes) assert.deepEqual(parseRoute(formatRoute(route)), route);
  assert.equal(new Set(routes.map(formatRoute)).size, routes.length, 'two screens never share an address');
});

// Decision of 27/11/2026: the two tabs of the Lacunes screen have their own address.
test('each tab of the Lacunes screen has an address that leads back to it', () => {
  assert.equal(formatRoute({ view: 'gaps' }), '#/lacunes');
  assert.equal(formatRoute({ view: 'gaps', tab: 'learned' }), '#/lacunes/appris');
  assert.deepEqual(parseRoute('#/lacunes'), { view: 'gaps' });
  assert.deepEqual(parseRoute('#/lacunes/appris'), { view: 'gaps', tab: 'learned' });
  for (const hash of ['#/lacunes/appris/x', '#/lacunes/apprises', '#/lacunes/revoir']) assert.deepEqual(parseRoute(hash), { view: 'home' }, hash);
});

test('an empty or unreadable address opens home; an anchor of the lesson changes no screen', () => {
  for (const hash of ['', '#', '#/', '#/exercice', '#/exercice/nation', '#/exercice/nation/11', '#/exercice/nation/0',
    '#/exercice/latin/1', '#/exercice/nation/4x', '#/exercice/nation/4/2', '#/lacunes/x', '#/ailleurs', undefined]) {
    assert.deepEqual(parseRoute(hash), { view: 'home' }, String(hash));
  }
  assert.equal(parseRoute('#son-ae'), null);
});

// Decision of 26/11/2026: learning a word has its own address, so Back leaves the tunnel and a reload stays on the word.
test('the tunnel of every word of both lists has an address that leads back to it', () => {
  for (const list of LISTS) {
    const all = JSON.parse(readFileSync(new URL(`../data/${list === 'nation' ? 'words' : 'subtitles-words'}.json`, import.meta.url)));
    for (const { word } of all) {
      const route = { view: 'learn', list, word };
      assert.deepEqual(parseRoute(formatRoute(route)), route, word);
    }
  }
  assert.equal(formatRoute({ view: 'learn', list: 'nation', word: "o'clock" }), "#/apprendre/nation/o'clock");
  for (const hash of ['#/apprendre', '#/apprendre/nation', '#/apprendre/latin/load', '#/apprendre/nation/load/x', '#/apprendre/nation/%E0%A4%A', '#/apprendre/nation/%20']) {
    assert.deepEqual(parseRoute(hash), { view: 'home' }, hash);
  }
});

// Decision of 26/11/2026: a phrase is learned in the same tunnel, at an address of its own.
test('the tunnel of every phrase has an address that leads back to it; an unreadable one opens home', () => {
  const library = JSON.parse(readFileSync(new URL('../data/phrases.json', import.meta.url)));
  for (const { id } of library.phrases) {
    assert.deepEqual(parseRoute(formatRoute({ view: 'learn', phrase: id })), { view: 'learn', phrase: id }, id);
  }
  assert.equal(formatRoute({ view: 'learn', phrase: 'p0131' }), '#/apprendre/phrase/p0131');
  for (const hash of ['#/apprendre/phrase', '#/apprendre/phrase/', '#/apprendre/phrase/P 1', '#/apprendre/phrase/p1/x']) {
    assert.deepEqual(parseRoute(hash), { view: 'home' }, hash);
  }
});

// Decision of 26/11/2026: home is the dashboard; the bands of the word lists moved to their own screen, Mots.
test('the bands of the word lists have their own address, and the exercise goes back to it', () => {
  assert.deepEqual(parseRoute('#/mots'), { view: 'words' });
  assert.equal(formatRoute({ view: 'words' }), '#/mots');
  assert.deepEqual(parseRoute('#/mots/x'), { view: 'home' });
});

test('the page steps of a band: one per page, one open, validated pages done, at every step of a sweep', () => {
  for (const band of BANDS) {
    const pages = pagesOf(bandOrder(words, band));
    let sheet = emptySheet();
    for (let validated = 0; validated <= pages.length; validated++) {
      const open = nextPageIndex(sheet, pages);
      const steps = pageSteps(sheet, pages, open);
      assert.equal(steps.length, pages.length);
      assert.deepEqual(steps.filter((s) => s.open).map((s) => s.index), [open]);
      assert.deepEqual(steps.map((s) => s.done), pages.map((_, i) => i < validated));
      if (validated < pages.length) sheet = validatePage(sheet, pages[validated], [], NOW);
    }
  }
});

test('the score of a page: the clicks before validation, the answers after, always adding up to the page', () => {
  const page = pagesOf(bandOrder(words, 4))[0];
  const clicked = new Set(page.slice(0, 3));
  assert.deepEqual(pageTally(emptySheet(), page, clicked), { done: false, unknown: 3, known: page.length - 3 });
  let sheet = validatePage(emptySheet(), page, [...clicked], NOW);
  assert.deepEqual(pageTally(sheet, page, new Set()), { done: true, unknown: 3, known: page.length - 3 });
  sheet = toggleWord(sheet, page[0], NOW); // known after all
  assert.deepEqual(pageTally(sheet, page, new Set()), { done: true, unknown: 2, known: page.length - 2 });
  assert.equal(STATUS.UNKNOWN, 'unknown');
});

test('the sweep resumes at the first band with words left to see, at the first band once all are seen', () => {
  let sheet = emptySheet();
  assert.equal(resumeBand(bandStats(words, sheet)), 1);
  for (const band of BANDS) {
    for (const page of pagesOf(bandOrder(words, band))) sheet = validatePage(sheet, page, [], NOW);
    assert.equal(resumeBand(bandStats(words, sheet)), band === 10 ? 1 : band + 1);
  }
});

test('the phrase library, a family page and the lists have their own addresses', () => {
  assert.deepEqual(parseRoute('#/phrases'), { view: 'phrases' });
  assert.deepEqual(parseRoute('#/phrases/situation/user-test'), { view: 'phrase-list', kind: 'situation', id: 'user-test' });
  assert.deepEqual(parseRoute('#/phrases/intention/apologize'), { view: 'phrase-list', kind: 'act', id: 'apologize' });
  assert.deepEqual(parseRoute('#/phrases/fonction/repair'), { view: 'phrase-family', id: 'repair' });
  const routes = [
    { view: 'phrases' }, { view: 'phrase-family', id: 'repair' },
    { view: 'phrase-list', kind: 'act', id: 'ask-repeat' }, { view: 'phrase-list', kind: 'situation', id: 'user-test' },
  ];
  for (const route of routes) assert.deepEqual(parseRoute(formatRoute(route)), route);
  assert.equal(new Set(routes.map(formatRoute)).size, routes.length, 'two screens never share an address');
  assert.equal(formatRoute({ view: 'phrase-family', id: 'repair' }), '#/phrases/fonction/repair');
  assert.equal(formatRoute({ view: 'phrase-list', kind: 'act', id: 'ask-repeat' }), '#/phrases/intention/ask-repeat');
});

// Decision: a family is no longer a list. Its address opens its page of intentions, and nothing builds the old route.
test('the old family list no longer exists: its address is the family page, and no address is made for it', () => {
  assert.deepEqual(parseRoute('#/phrases/fonction/repair'), { view: 'phrase-family', id: 'repair' });
  for (const hash of ['#/phrases/fonction/repair', '#/phrases/intention/x', '#/phrases/situation/x']) {
    assert.notDeepEqual(parseRoute(hash), { view: 'phrase-list', kind: 'family', id: 'x' });
    assert.ok(parseRoute(hash).kind !== 'family', hash);
  }
  assert.throws(() => formatRoute({ view: 'phrase-list', kind: 'family', id: 'repair' }), /family/);
});

test('a phrase address we cannot read opens the library', () => {
  for (const hash of [
    '#/phrases/autre/x', '#/phrases/situation', '#/phrases/situation/a/b', '#/phrases/situation/A B', '#/phrases/fonction/',
    '#/phrases/fonction', '#/phrases/fonction/a/b', '#/phrases/intention', '#/phrases/intention/', '#/phrases/intention/A B', '#/phrases/intention/a/b',
  ]) {
    assert.deepEqual(parseRoute(hash), { view: 'phrases' }, hash);
  }
});

// Decision of 24/11/2026: the frames (tournures) have an index and one list each. The two addresses differ by one
// letter (`tournures`, `tournure/<id>`) and must never be mistaken for each other.
test('the index of frames and each frame have their own addresses', () => {
  assert.deepEqual(parseRoute('#/phrases/tournures'), { view: 'phrase-frames' });
  assert.deepEqual(parseRoute('#/phrases/tournure/sounds-like'), { view: 'phrase-list', kind: 'frame', id: 'sounds-like' });
  assert.equal(formatRoute({ view: 'phrase-frames' }), '#/phrases/tournures');
  assert.equal(formatRoute({ view: 'phrase-list', kind: 'frame', id: 'sounds-like' }), '#/phrases/tournure/sounds-like');
  const routes = [{ view: 'phrase-frames' }, { view: 'phrase-list', kind: 'frame', id: 'sounds-like' }, { view: 'phrases' }, { view: 'phrase-list', kind: 'act', id: 'sounds-like' }];
  for (const route of routes) assert.deepEqual(parseRoute(formatRoute(route)), route);
  assert.equal(new Set(routes.map(formatRoute)).size, routes.length, 'two screens never share an address');
});

test('tournures and tournure are two different addresses: the index takes no id, a frame needs one', () => {
  for (const hash of ['#/phrases/tournures/sounds-like', '#/phrases/tournure', '#/phrases/tournure/', '#/phrases/tournure/a/b', '#/phrases/tournure/A B', '#/phrases/tournures/']) {
    assert.deepEqual(parseRoute(hash), { view: 'phrases' }, hash);
  }
});

// Decision of 27/11/2026 (accounts): the login screen and the screen of the emailed link have their own addresses.
test('the login screen and the screen of the emailed link have their own addresses', () => {
  assert.deepEqual(parseRoute('#/connexion'), { view: 'login' });
  assert.deepEqual(parseRoute('#/connexion/abc_DEF-123'), { view: 'login-link', token: 'abc_DEF-123' });
  assert.equal(formatRoute({ view: 'login' }), '#/connexion');
  assert.equal(formatRoute({ view: 'login-link', token: 'abc_DEF-123' }), '#/connexion/abc_DEF-123');
  for (const route of [{ view: 'login' }, { view: 'login-link', token: 'x-Y_9' }]) assert.deepEqual(parseRoute(formatRoute(route)), route);
});

test('a login link with an unreadable token, or more segments, opens home', () => {
  for (const hash of ['#/connexion/', '#/connexion/a b', '#/connexion/a%20b', '#/connexion/a.b', '#/connexion/abc/def', '#/connexion//']) {
    assert.deepEqual(parseRoute(hash), { view: 'home' }, hash);
  }
});
