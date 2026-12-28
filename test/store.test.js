import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { demoProgress } from '../lib/demo.js';
import { emptyProgress, isValidProgress } from '../lib/vocab.js';
import { progressStore, handOverVisitorAnswers, keepAsVisitorAnswers, prepareToLeave, clearVisitorAnswers, whoAmI, announceSessionChange, isSessionChange, DEMO_KEY, VISITOR_KEY, SESSION_CHANGED_KEY } from '../lib/store.js';
import { mergeProgress, unsentAnswers } from '../lib/merge.js';
import { withSheet, setStatus, STATUS } from '../lib/vocab.js';

const read = (path) => JSON.parse(readFileSync(new URL(`../${path}`, import.meta.url)));
const WORDS = { nation: read('data/words.json'), subtitles: read('data/subtitles-words.json') };
const LIBRARY = read('data/phrases.json');
const made = demoProgress(WORDS, LIBRARY);

const memoryStorage = () => {
  const items = new Map();
  return { getItem: (k) => items.get(k) ?? null, setItem: (k, v) => items.set(k, String(v)), removeItem: (k) => items.delete(k), items };
};
const noServer = () => {
  throw new Error('the store called the server');
};
const answer = (status, body) => ({ ok: status >= 200 && status < 300, status, json: async () => body });
const changed = { ...made, lists: { ...made.lists, nation: { words: {} } } };

// The demo never reaches the server: a visitor can neither read nor change the owner's answers.
test('the demo store never calls the server, and keeps the visitor\'s answers in their browser', async () => {
  const storage = memoryStorage();
  const store = progressStore({ mode: 'demo', fetch: noServer, storage, makeDemo: () => made });
  assert.equal(store.mode, 'demo');
  assert.equal(store.demo, true);
  const first = await store.load();
  assert.equal(first.status, 'ok');
  assert.equal(first.progress, made);
  assert.deepEqual(await store.save(changed), { ok: true });
  assert.deepEqual(JSON.parse(storage.getItem(DEMO_KEY)), changed);
  assert.deepEqual((await store.load()).progress, changed, 'the visitor finds their answers again');
  storage.setItem(DEMO_KEY, '{"version":2,"lists":"broken"}');
  assert.equal((await store.load()).progress, made, 'broken answers give the demo back');
  store.reset();
  assert.equal(storage.getItem(DEMO_KEY), null);
});

test('the visitor store never calls the server and keeps the answers in this browser', async () => {
  const storage = memoryStorage();
  const store = progressStore({ mode: 'visitor', fetch: noServer, storage });
  assert.equal(store.mode, 'visitor');
  assert.equal(store.demo, false);
  assert.deepEqual(await store.save(changed), { ok: true });
  assert.deepEqual(JSON.parse(storage.getItem(VISITOR_KEY)), changed);
  assert.deepEqual(await store.load(), { status: 'ok', progress: changed });
  storage.setItem(VISITOR_KEY, '{"version":2,"lists":"broken"}');
  assert.deepEqual((await store.load()).progress, emptyProgress(), 'broken answers give a blank start');
  store.reset();
  assert.equal(storage.getItem(VISITOR_KEY), null);
});

test('a visitor starts with no answers', async () => {
  const store = progressStore({ mode: 'visitor', fetch: noServer, storage: memoryStorage() });
  assert.deepEqual(await store.load(), { status: 'ok', progress: emptyProgress() });
});

test('the demo and the visitor never share their answers', async () => {
  const storage = memoryStorage();
  const demo = progressStore({ mode: 'demo', fetch: noServer, storage, makeDemo: () => made });
  const visitor = progressStore({ mode: 'visitor', fetch: noServer, storage });
  await demo.save(changed);
  assert.equal(storage.getItem(VISITOR_KEY), null, 'the demo wrote nothing in the visitor\'s key');
  assert.deepEqual((await visitor.load()).progress, emptyProgress());
  await visitor.save(made);
  assert.deepEqual(JSON.parse(storage.getItem(DEMO_KEY)), changed, 'the visitor changed nothing in the demo\'s key');
});

test('the account store says signed-out on 401', async () => {
  const calls = [];
  const make = (status) => progressStore({
    mode: 'account', accountId: 'acc1',
    storage: { getItem: noServer, setItem: noServer, removeItem: noServer },
    fetch: async (url, options = {}) => {
      calls.push([url, options.method ?? 'GET']);
      return answer(status, status === 200 ? made : { error: 'down' });
    },
  });
  assert.equal(make(200).mode, 'account');
  assert.equal(make(200).demo, false);
  assert.deepEqual(await make(200).load(), { status: 'ok', progress: made });
  assert.deepEqual(await make(401).load(), { status: 'signed-out' });
  assert.deepEqual(await make(500).load(), { status: 'error', message: 'down' });
  assert.deepEqual(await make(200).save(made), { ok: true });
  assert.deepEqual(await make(401).save(made), { ok: false, status: 401 });
  assert.deepEqual(calls.at(-1), ['/api/progress', 'PUT']);
  const offline = progressStore({ mode: 'account', accountId: 'acc1', fetch: async () => { throw new Error('offline'); }, storage: null });
  assert.deepEqual(await offline.load(), { status: 'error', message: '' });
  assert.deepEqual(await offline.save(made), { ok: false, status: 0 });
});

test('the account store never writes the account\'s answers in the browser', async () => {
  const storage = memoryStorage();
  const store = progressStore({ mode: 'account', accountId: 'acc1', storage, fetch: async () => answer(200, made) });
  await store.load();
  await store.save(changed);
  store.reset();
  assert.equal(storage.items.size, 0);
});

test('handing over the visitor answers clears them only once the server took them', async () => {
  const setup = () => {
    const storage = memoryStorage();
    storage.setItem(VISITOR_KEY, JSON.stringify(changed));
    return storage;
  };
  const sent = [];
  const storage = setup();
  const result = await handOverVisitorAnswers({
    storage, accountId: 'acc1',
    fetch: async (url, options) => {
      sent.push([url, options.method, JSON.parse(options.body), options.headers['X-Fluo-Account']]);
      return answer(204);
    },
  });
  assert.equal(result, 'sent');
  assert.deepEqual(sent, [['/api/progress', 'PUT', changed, 'acc1']]);
  assert.equal(storage.getItem(VISITOR_KEY), null);

  const failing = setup();
  assert.equal(await handOverVisitorAnswers({ storage: failing, fetch: async () => answer(500) }), 'failed');
  assert.deepEqual(JSON.parse(failing.getItem(VISITOR_KEY)), changed, 'a 500 keeps the answers');
  const offline = setup();
  assert.equal(await handOverVisitorAnswers({ storage: offline, fetch: async () => { throw new Error('offline'); } }), 'failed');
  assert.deepEqual(JSON.parse(offline.getItem(VISITOR_KEY)), changed, 'a lost network keeps the answers');

  assert.equal(await handOverVisitorAnswers({ storage: memoryStorage(), fetch: noServer }), 'none');
  const broken = memoryStorage();
  broken.setItem(VISITOR_KEY, '{"version":2,"lists":"broken"}');
  assert.equal(await handOverVisitorAnswers({ storage: broken, fetch: noServer }), 'none', 'invalid answers are not sent');
  const garbage = memoryStorage();
  garbage.setItem(VISITOR_KEY, 'not json');
  assert.equal(await handOverVisitorAnswers({ storage: garbage, fetch: noServer }), 'none');
});

// I4: a server that does not answer is not "signed out": the app must not open as a visitor over an account.
test('whoAmI tells signed in, signed out (401) and unreachable (network error or server failure) apart', async () => {
  assert.deepEqual(await whoAmI(async (url) => { assert.equal(url, '/api/me'); return answer(200, { id: 'acc1', email: 'a@b.fr' }); }), { status: 'in', id: 'acc1', email: 'a@b.fr' });
  assert.deepEqual(await whoAmI(async () => answer(401, {})), { status: 'out' });
  assert.deepEqual(await whoAmI(async () => { throw new Error('offline'); }), { status: 'unreachable' });
  for (const status of [500, 502, 503, 404]) assert.deepEqual(await whoAmI(async () => answer(status, {})), { status: 'unreachable' }, String(status));
  assert.deepEqual(await whoAmI(async () => ({ ok: true, status: 200, json: async () => { throw new Error('not json'); } })), { status: 'unreachable' });
  assert.deepEqual(await whoAmI(async () => answer(200, { email: 'a@b.fr' })), { status: 'unreachable' }, 'an answer without an id is not an account');
});

// Decision of 27/11/2026 (accounts): a save refused because the session is gone loses nothing; the answers go back
// to this browser, next to what was already waiting there, and the next login hands them over.
test('answers an expired session could not save are kept in the browser, merged with the ones already there', () => {
  const at = (n) => `2026-11-27T10:00:0${n}.000Z`;
  const sheet = (word, status, n) => ({ words: { [word]: { status, at: at(n) } } });
  const progress = (nation, phrases = { words: {} }) => ({ ...emptyProgress(), lists: { ...emptyProgress().lists, nation }, phrases });
  const storage = memoryStorage();
  keepAsVisitorAnswers({ storage, progress: progress(sheet('time', 'unknown', 1)) });
  assert.deepEqual(JSON.parse(storage.getItem(VISITOR_KEY)), progress(sheet('time', 'unknown', 1)));
  keepAsVisitorAnswers({ storage, progress: progress(sheet('year', 'known', 2), sheet('p-1', 'known', 2)) });
  const kept = JSON.parse(storage.getItem(VISITOR_KEY));
  assert.deepEqual(Object.keys(kept.lists.nation.words).sort(), ['time', 'year'], 'nothing waiting there is erased');
  assert.deepEqual(Object.keys(kept.phrases.words), ['p-1']);
  keepAsVisitorAnswers({ storage, progress: progress(sheet('time', 'learned', 3)) });
  assert.equal(JSON.parse(storage.getItem(VISITOR_KEY)).lists.nation.words.time.status, 'learned', 'a newer answer replaces an older one');
});

// Decision of 27/11/2026 (accounts): after signing out or deleting, the next person on the device starts from zero.
// Final review (M1): the visitor answers are cleared only once the server ended the session, never before.
test('before leaving, the visitor answers are sent to the account (signing out) or left alone (deleting); clearing is a separate step', async () => {
  const waiting = () => {
    const storage = memoryStorage();
    storage.setItem(VISITOR_KEY, JSON.stringify(emptyProgress()));
    return storage;
  };
  const deleted = waiting();
  assert.equal(await prepareToLeave({ storage: deleted, fetch: noServer, accountId: 'acc1', deleting: true }), 'deleted');
  assert.ok(deleted.getItem(VISITOR_KEY), 'nothing is cleared before the server answered');
  clearVisitorAnswers(deleted);
  assert.equal(deleted.getItem(VISITOR_KEY), null);

  const sent = waiting();
  const calls = [];
  assert.equal(await prepareToLeave({ storage: sent, fetch: async (url, init) => { calls.push([url, init.method, init.headers['X-Fluo-Account']]); return answer(204); }, accountId: 'acc1', deleting: false }), 'sent');
  assert.deepEqual(calls, [['/api/progress', 'PUT', 'acc1']]);
  assert.equal(sent.getItem(VISITOR_KEY), null, 'the server took them');

  const failed = waiting();
  assert.equal(await prepareToLeave({ storage: failed, fetch: async () => answer(500), accountId: 'acc1', deleting: false }), 'failed');
  assert.ok(failed.getItem(VISITOR_KEY), 'a failed hand-over keeps them until the sign-out itself succeeded');

  assert.equal(await prepareToLeave({ storage: memoryStorage(), fetch: noServer, accountId: 'acc1', deleting: false }), 'none');
});

// ---- C1: an account tab never writes to another account, nor dumps the whole account in the visitor key ----

const stamp = (n) => `2026-11-2${n}T10:00:00.000Z`;
const answered = (progress, list, word, n) => withSheet(progress, list, setStatus(progress.lists[list], word, STATUS.UNKNOWN, stamp(n)));

test('unsentAnswers: only the answers that are new or whose date differs from the acknowledged ones', () => {
  let ack = answered(emptyProgress(), 'nation', 'time', 1);
  ack = answered(ack, 'subtitles', 'door', 1);
  ack = withPhraseSheetOf(ack, 'p1', 1);
  assert.deepEqual(unsentAnswers(ack, ack), emptyProgress(), 'nothing changed, nothing unsent');
  let current = answered(ack, 'nation', 'year', 2);
  current = answered(current, 'subtitles', 'door', 3);
  current = withPhraseSheetOf(current, 'p2', 2);
  const unsent = unsentAnswers(ack, current);
  assert.deepEqual(Object.keys(unsent.lists.nation.words), ['year']);
  assert.deepEqual(Object.keys(unsent.lists.subtitles.words), ['door']);
  assert.equal(unsent.lists.subtitles.words.door.at, stamp(3));
  assert.deepEqual(Object.keys(unsent.phrases.words), ['p2']);
  assert.ok(isValidProgress(unsent));
  assert.deepEqual(unsentAnswers(null, current), current, 'with nothing acknowledged everything is unsent');
});
function withPhraseSheetOf(progress, id, n) {
  return { ...progress, phrases: setStatus(progress.phrases, id, STATUS.UNKNOWN, stamp(n)) };
}

// A fake server with two accounts, A and B, and one session cookie in the browser.
function fakeServer({ session }) {
  const server = { session, stored: { A: emptyProgress(), B: emptyProgress() }, puts: [], deleted: false };
  server.fetch = async (url, init = {}) => {
    const method = init.method ?? 'GET';
    if (server.session === null) return answer(401, {});
    if (url === '/api/progress' && method === 'GET') return answer(200, server.stored[server.session]);
    if (url === '/api/progress' && method === 'PUT') {
      server.puts.push({ as: server.session, header: init.headers['X-Fluo-Account'] });
      if (init.headers['X-Fluo-Account'] !== server.session) return answer(409, {});
      server.stored[server.session] = mergeProgress(server.stored[server.session], JSON.parse(init.body));
      return answer(204);
    }
    return answer(404, {});
  };
  return server;
}

test("leaving account A in any way puts nothing of A in the visitor key beyond its unsent answers, and nothing reaches B", async () => {
  const sealed = answered(emptyProgress(), 'nation', 'time', 1); // acknowledged by the server
  const unsent = answered(sealed, 'nation', 'year', 2); // typed in the tab, not saved yet
  const visitorLeftover = answered(emptyProgress(), 'subtitles', 'door', 3);
  const scenarios = {
    'expiry (401)': async ({ storage, store, server }) => {
      server.session = null;
      assert.deepEqual(await store.save(unsent), { ok: false, status: 401 });
      return { hasVisitor: true };
    },
    'another account signing in (409)': async ({ storage, store, server }) => {
      server.session = 'B';
      assert.deepEqual(await store.save(unsent), { ok: false, status: 409 });
      return { untouched: true };
    },
    'sign-out (server ended the session)': async ({ storage, server }) => {
      assert.equal(await prepareToLeave({ storage, fetch: server.fetch, accountId: 'A', deleting: false }), 'sent');
      clearVisitorAnswers(storage);
      return { hasVisitor: false };
    },
    'deletion': async ({ storage, server }) => {
      assert.equal(await prepareToLeave({ storage, fetch: server.fetch, accountId: 'A', deleting: true }), 'deleted');
      clearVisitorAnswers(storage);
      return { hasVisitor: false };
    },
  };
  for (const [name, leave] of Object.entries(scenarios)) {
    const storage = memoryStorage();
    storage.setItem(VISITOR_KEY, JSON.stringify(visitorLeftover));
    const server = fakeServer({ session: 'A' });
    server.stored.A = sealed;
    const store = progressStore({ mode: 'account', accountId: 'A', fetch: server.fetch, storage });
    assert.deepEqual((await store.load()).progress, sealed, name);
    const outcome = await leave({ storage, store, server });
    const kept = JSON.parse(storage.getItem(VISITOR_KEY));
    if (outcome.untouched) {
      assert.deepEqual(kept, visitorLeftover, `${name}: the visitor key is exactly what it was`);
    } else if (outcome.hasVisitor) {
      const words = Object.keys(kept.lists.nation.words);
      assert.deepEqual(words, ['year'], `${name}: only the unsent answer of A`);
      assert.deepEqual(Object.keys(kept.lists.subtitles.words), ['door'], `${name}: the visitor's own answer stays`);
    } else {
      assert.equal(kept, null, `${name}: the visitor key holds nothing of A`);
    }
    assert.deepEqual(server.stored.B, emptyProgress(), `${name}: nothing reached B`);
  }
});

test('a save from the account tab carries its account id, and a refusal by another account (409) keeps nothing', async () => {
  const storage = memoryStorage();
  const server = fakeServer({ session: 'A' });
  const store = progressStore({ mode: 'account', accountId: 'A', fetch: server.fetch, storage });
  await store.load();
  const progress = answered(emptyProgress(), 'nation', 'time', 1);
  assert.deepEqual(await store.save(progress), { ok: true });
  assert.deepEqual(server.puts, [{ as: 'A', header: 'A' }]);
  server.session = 'B';
  assert.deepEqual(await store.save(answered(progress, 'nation', 'year', 2)), { ok: false, status: 409 });
  assert.equal(storage.items.size, 0, 'a 409 writes nothing in the browser');
  assert.deepEqual(server.stored.B, emptyProgress());
});

test('what the server acknowledged is not unsent: after a successful save a 401 keeps only newer answers', async () => {
  const storage = memoryStorage();
  const server = fakeServer({ session: 'A' });
  const store = progressStore({ mode: 'account', accountId: 'A', fetch: server.fetch, storage });
  await store.load();
  const first = answered(emptyProgress(), 'nation', 'time', 1);
  await store.save(first);
  server.session = null;
  const second = answered(first, 'nation', 'year', 2);
  await store.save(second);
  assert.deepEqual(Object.keys(JSON.parse(storage.getItem(VISITOR_KEY)).lists.nation.words), ['year']);
});

test('a sign-in, sign-out or deletion is announced to the other tabs through one key', () => {
  const storage = memoryStorage();
  announceSessionChange(storage, 123);
  assert.equal(storage.getItem(SESSION_CHANGED_KEY), '123');
  announceSessionChange(storage, 124);
  assert.equal(storage.getItem(SESSION_CHANGED_KEY), '124', 'each announcement changes the value, so each fires the event');
  assert.equal(isSessionChange({ key: SESSION_CHANGED_KEY }), true);
  assert.equal(isSessionChange({ key: VISITOR_KEY }), false);
  assert.doesNotThrow(() => announceSessionChange({ setItem() { throw new Error('blocked'); } }, 1));
});
