import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { apiRoutes } from '../lib/handlers.js';
import { readCookie, sessionCookie, clearedSessionCookie, SESSION_COOKIE } from '../lib/auth.js';
import { accountsRepo } from '../lib/accounts.js';
import { d1FromSqlite, applyMigrations } from '../lib/d1-sqlite.js';
import { emptyProgress, emptySheet, withSheet, withPhraseSheet, setStatus, validatePage, pagesOf, bandOrder, STATUS } from '../lib/vocab.js';
import { fileStorage } from '../lib/storage.js';
import { r2Storage, accountKey } from '../lib/r2-storage.js';
import { mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { SITE_FILES } from '../scripts/site-files.mjs';

const words = JSON.parse(readFileSync(new URL('../data/words.json', import.meta.url)));
const T0 = '2026-11-27T10:00:00.000Z';
const NO_MAILER = Symbol('no mailer');

// A whole API over an in-memory database, one in-memory storage per account, a mailer that keeps its mails and a clock to set.
async function setup({ mailer } = {}) {
  const db = d1FromSqlite();
  await applyMigrations(db);
  const accounts = accountsRepo(db);
  const stores = new Map();
  const mails = [];
  let clock = T0;
  const storageFor = (id) => {
    if (!stores.has(id)) stores.set(id, { saved: null });
    const store = stores.get(id);
    return {
      read: async () => store.saved,
      write: async (p) => { store.saved = structuredClone(p); },
      remove: async () => { store.saved = null; },
    };
  };
  const sender = mailer === NO_MAILER ? undefined : (mailer ?? { send: async (m) => { mails.push(m); return { ok: true }; } });
  const routes = apiRoutes({
    accounts, storageFor, mailer: sender,
    now: () => clock,
    loginUrl: (req, token) => `${new URL(req.url).origin}/#/connexion/${token}`,
  });
  const call = (method, path, req) => routes[path][method](req);
  return {
    db, accounts, mails, routes, call, storageFor, stores,
    setNow: (iso) => { clock = iso; },
    saved: (id) => stores.get(id)?.saved ?? null,
  };
}

const request = (path, { method = 'GET', body, cookie, headers = {}, origin = 'https://fluo.example' } = {}) =>
  new Request(`${origin}${path}`, {
    method,
    headers: { 'Content-Type': 'application/json', ...(cookie ? { cookie } : {}), ...headers },
    body: body === undefined ? undefined : JSON.stringify(body),
  });

const askLink = (api, email, extra = {}) => api.call('POST', '/api/auth/link', request('/api/auth/link', { method: 'POST', body: { email, lang: 'en' }, ...extra }));
const tokenOf = (mail) => mail.text.match(/#\/connexion\/([\w-]+)/)[1];

// Logs in through the real routes: asks for a link, reads the token in the mail, opens the session. Returns the cookie.
async function logIn(api, email, extra = {}) {
  const before = api.mails.length;
  assert.equal((await askLink(api, email, extra)).status, 202);
  const mail = api.mails[before];
  const res = await api.call('POST', '/api/auth/session', request('/api/auth/session', { method: 'POST', body: { token: tokenOf(mail) }, ...extra }));
  assert.equal(res.status, 204);
  return res.headers.get('set-cookie').split(';')[0];
}

const get = (api, path, cookie) => api.call('GET', path, request(path, { cookie }));
// A save carries the id of the account the tab started as (X-Fluo-Account). By default the test is that tab: it asks
// who the cookie is. `accountId` null sends no header; any other value sends that id.
async function put(api, body, cookie, accountId) {
  let id = accountId;
  if (id === undefined && cookie) {
    const me = await get(api, '/api/me', cookie);
    if (me.ok) id = (await me.json()).id;
  }
  return api.call('PUT', '/api/progress', request('/api/progress', { method: 'PUT', body, cookie, headers: id ? { 'X-Fluo-Account': id } : {} }));
}
const del = (api, cookie, extra = {}) => api.call('DELETE', '/api/account', request('/api/account', { method: 'DELETE', cookie, ...extra }));

const sample = () =>
  withSheet(emptyProgress(), 'nation', validatePage(emptySheet(), pagesOf(bandOrder(words, 1))[0], ['stare'], '2026-10-21T10:00:00.000Z'));
const withWord = (progress, list, word, at) => withSheet(progress, list, setStatus(progress.lists[list], word, STATUS.UNKNOWN, at));

test('asking for a link sends a mail and answers the same whether the address has an account or not', async () => {
  const api = await setup();
  await api.accounts.findOrCreate('known@example.com', T0);
  const known = await askLink(api, 'known@example.com');
  const unknown = await askLink(api, 'new@example.com');
  assert.equal(known.status, 202);
  assert.equal(unknown.status, 202);
  assert.equal(await known.text(), await unknown.text());
  assert.deepEqual(api.mails.map((m) => m.to), ['known@example.com', 'new@example.com']);
  assert.ok(api.mails[0].text.includes('https://fluo.example/#/connexion/'));
});

test('the language of the mail follows the request, and anything but fr or en gets english', async () => {
  const api = await setup();
  for (const lang of ['fr', 'de', undefined]) {
    await api.call('POST', '/api/auth/link', request('/api/auth/link', { method: 'POST', body: { email: 'a@example.com', lang } }));
  }
  assert.equal(api.mails[0].subject, 'Ton lien de connexion à Fluo');
  assert.equal(api.mails[1].subject, 'Your Fluo sign-in link');
  assert.equal(api.mails[2].subject, 'Your Fluo sign-in link');
});

test('the link in the mail opens a session; a second use is refused', async () => {
  const api = await setup();
  await askLink(api, 'Me@Example.com ');
  const token = tokenOf(api.mails[0]);
  assert.equal(api.mails[0].to, 'me@example.com', 'the address is normalized');
  const first = await api.call('POST', '/api/auth/session', request('/api/auth/session', { method: 'POST', body: { token } }));
  assert.equal(first.status, 204);
  const cookie = first.headers.get('set-cookie').split(';')[0];
  const me = await (await get(api, '/api/me', cookie)).json();
  assert.deepEqual(me, { id: (await api.accounts.findOrCreate('me@example.com', T0)).id, email: 'me@example.com' });
  const second = await api.call('POST', '/api/auth/session', request('/api/auth/session', { method: 'POST', body: { token } }));
  assert.equal(second.status, 401);
  assert.equal(second.headers.get('set-cookie'), null);
  const nonsense = await api.call('POST', '/api/auth/session', request('/api/auth/session', { method: 'POST', body: { token: 42 } }));
  assert.equal(nonsense.status, 401);
});

test('a link older than 15 minutes is refused', async () => {
  const api = await setup();
  await askLink(api, 'me@example.com');
  api.setNow('2026-11-27T10:15:01.000Z');
  const res = await api.call('POST', '/api/auth/session', request('/api/auth/session', { method: 'POST', body: { token: tokenOf(api.mails[0]) } }));
  assert.equal(res.status, 401);
});

test('a bad address is refused before anything is sent', async () => {
  const api = await setup();
  for (const email of ['', 'nope', 'a@b', 'a b@c.d', null, 12]) {
    assert.equal((await askLink(api, email)).status, 400, String(email));
  }
  const unreadable = await api.call('POST', '/api/auth/link', new Request('https://fluo.example/api/auth/link', { method: 'POST', body: 'not json', headers: { 'Content-Type': 'application/json' } }));
  assert.equal(unreadable.status, 400);
  assert.equal(api.mails.length, 0);
  // Refused requests count for nothing: three valid ones still go through afterwards.
  for (let i = 0; i < 3; i++) assert.equal((await askLink(api, 'a@example.com')).status, 202);
});

test('more than 3 links per address in an hour are refused; the 4th mail is not sent', async () => {
  const api = await setup();
  for (let i = 0; i < 3; i++) assert.equal((await askLink(api, 'a@example.com')).status, 202);
  const fourth = await askLink(api, 'A@example.com');
  assert.equal(fourth.status, 429);
  assert.ok((await fourth.json()).error);
  assert.equal(api.mails.length, 3);
  assert.equal((await askLink(api, 'b@example.com')).status, 202, 'another address is not affected');
  api.setNow('2026-11-27T11:00:01.000Z');
  assert.equal((await askLink(api, 'a@example.com')).status, 202, 'an hour later it works again');
});

test('more than 10 links per IP in an hour are refused', async () => {
  const api = await setup();
  const headers = { 'CF-Connecting-IP': '203.0.113.7' };
  for (let i = 0; i < 10; i++) assert.equal((await askLink(api, `u${i}@example.com`, { headers })).status, 202);
  assert.equal((await askLink(api, 'u10@example.com', { headers })).status, 429);
  assert.equal(api.mails.length, 10);
  assert.equal((await askLink(api, 'u10@example.com', { headers: { 'CF-Connecting-IP': '203.0.113.8' } })).status, 202, 'another IP is not affected');
});

test('without CF-Connecting-IP there is no limit per IP', async () => {
  const api = await setup();
  for (let i = 0; i < 12; i++) assert.equal((await askLink(api, `u${i}@example.com`)).status, 202);
  assert.equal(api.mails.length, 12);
});

test('without a mailer, asking for a link says so and never pretends it was sent', async () => {
  const api = await setup({ mailer: NO_MAILER });
  const res = await askLink(api, 'a@example.com');
  assert.equal(res.status, 500);
  assert.deepEqual(await res.json(), { error: 'Envoi des mails non configuré sur le serveur (RESEND_API_KEY).' });
});

test('a mail that cannot be sent is a 502, and the reason is logged without the key', async () => {
  const mailer = { send: async () => ({ ok: false, status: 422 }) };
  const api = await setup({ mailer });
  const logged = [];
  const original = console.error;
  console.error = (...args) => logged.push(args.join(' '));
  try {
    assert.equal((await askLink(api, 'a@example.com')).status, 502);
  } finally {
    console.error = original;
  }
  assert.equal(logged.length, 1);
  assert.ok(logged[0].includes('422'));
});

test('the session cookie is http-only, same-site lax, secure over https, for a year', async () => {
  const api = await setup();
  await askLink(api, 'a@example.com');
  const token = tokenOf(api.mails[0]);
  const https = await api.call('POST', '/api/auth/session', request('/api/auth/session', { method: 'POST', body: { token } }));
  const header = https.headers.get('set-cookie');
  for (const flag of ['fluo_session=', 'HttpOnly', 'Secure', 'SameSite=Lax', 'Path=/', 'Max-Age=31536000']) assert.ok(header.includes(flag), flag);
  assert.ok(!header.includes(token), 'the cookie is a session value, never the link token');

  await askLink(api, 'a@example.com', { origin: 'http://localhost:8787' });
  const local = await api.call('POST', '/api/auth/session', request('/api/auth/session', {
    method: 'POST', body: { token: tokenOf(api.mails[1]) }, origin: 'http://localhost:8787',
  }));
  assert.ok(!local.headers.get('set-cookie').includes('Secure'), 'no Secure flag over plain http');

  assert.equal(SESSION_COOKIE, 'fluo_session');
  assert.ok(sessionCookie('x', { secure: true }).includes('Secure'));
  assert.ok(clearedSessionCookie({ secure: true }).includes('Max-Age=0'));
  assert.equal(readCookie('a=1; fluo_session=abc=; b=2', SESSION_COOKIE), 'abc=');
  assert.equal(readCookie('a=1', SESSION_COOKIE), null);
});

test('without a session every account route answers 401 and touches nothing', async () => {
  const api = await setup();
  const cookieA = await logIn(api, 'a@example.com');
  const idA = (await api.accounts.findOrCreate('a@example.com', T0)).id;
  assert.equal((await put(api, sample(), cookieA)).status, 204);
  const forged = `${SESSION_COOKIE}=${'0'.repeat(43)}`;
  for (const cookie of [undefined, '', forged, 'other=1']) {
    assert.equal((await get(api, '/api/me', cookie)).status, 401);
    assert.equal((await get(api, '/api/progress', cookie)).status, 401);
    assert.equal((await put(api, emptyProgress(), cookie)).status, 401);
    assert.equal((await api.call('DELETE', '/api/account', request('/api/account', { method: 'DELETE', cookie }))).status, 401);
  }
  assert.deepEqual(api.saved(idA), sample(), 'a refused call must not touch any stored answers');
  assert.equal((await get(api, '/api/me', cookieA)).status, 200, 'and the account is still there');
});

test("an account never reads nor writes another account's answers", async () => {
  const api = await setup();
  const cookieA = await logIn(api, 'a@example.com');
  const cookieB = await logIn(api, 'b@example.com');
  const idA = (await api.accounts.findOrCreate('a@example.com', T0)).id;
  const idB = (await api.accounts.findOrCreate('b@example.com', T0)).id;
  const progressA = withWord(emptyProgress(), 'nation', 'apple', '2026-11-01T10:00:00.000Z');
  const progressB = withWord(emptyProgress(), 'subtitles', 'boat', '2026-11-02T10:00:00.000Z');

  assert.equal((await put(api, progressA, cookieA)).status, 204);
  assert.deepEqual(api.saved(idB), null, "A's write lands nowhere in B");
  assert.equal((await put(api, progressB, cookieB)).status, 204);
  assert.deepEqual(api.saved(idA), progressA, "B's write lands nowhere in A");
  assert.deepEqual(api.saved(idB), progressB);

  assert.deepEqual(await (await get(api, '/api/progress', cookieA)).json(), progressA);
  assert.deepEqual(await (await get(api, '/api/progress', cookieB)).json(), progressB);
  assert.deepEqual(await (await get(api, '/api/me', cookieA)).json(), { id: idA, email: 'a@example.com' });
  assert.deepEqual(await (await get(api, '/api/me', cookieB)).json(), { id: idB, email: 'b@example.com' });

  // A deletes: only A goes away.
  assert.equal((await api.call('DELETE', '/api/account', request('/api/account', { method: 'DELETE', cookie: cookieA }))).status, 204);
  assert.equal(api.saved(idA), null);
  assert.deepEqual(api.saved(idB), progressB);
  assert.equal((await get(api, '/api/me', cookieB)).status, 200);
  assert.deepEqual(await (await get(api, '/api/progress', cookieB)).json(), progressB);
});

test('logged in, answers written are the answers read back; a new account starts empty', async () => {
  const api = await setup();
  const cookie = await logIn(api, 'a@example.com');
  assert.deepEqual(await (await get(api, '/api/progress', cookie)).json(), emptyProgress());
  assert.equal((await put(api, sample(), cookie)).status, 204);
  assert.deepEqual(await (await get(api, '/api/progress', cookie)).json(), sample());
});

test('two devices saving one after the other lose nothing', async () => {
  const api = await setup();
  const cookie = await logIn(api, 'a@example.com');
  const id = (await api.accounts.findOrCreate('a@example.com', T0)).id;
  const t1 = '2026-11-20T10:00:00.000Z', t2 = '2026-11-21T10:00:00.000Z', t3 = '2026-11-22T10:00:00.000Z';
  const device1 = withWord(emptyProgress(), 'nation', 'stare', t2);
  const device2 = withWord(withWord(emptyProgress(), 'nation', 'stare', t1), 'nation', 'door', t3);
  assert.equal((await put(api, device1, cookie)).status, 204);
  assert.equal((await put(api, device2, cookie)).status, 204);
  assert.equal(api.saved(id).lists.nation.words.stare.at, t2, 'the most recent answer for stare is kept');
  assert.equal(api.saved(id).lists.nation.words.door.at, t3, 'the word only device 2 knew is added');
});

test('a malformed progress is refused and the stored answers are untouched', async () => {
  const api = await setup();
  const cookie = await logIn(api, 'a@example.com');
  const id = (await api.accounts.findOrCreate('a@example.com', T0)).id;
  assert.equal((await put(api, sample(), cookie)).status, 204);
  const bad = { version: 1, words: { cat: { status: 'maybe', at: 'x' } } };
  assert.equal((await put(api, bad, cookie)).status, 400);
  const unreadable = await api.call('PUT', '/api/progress', new Request('https://fluo.example/api/progress', { method: 'PUT', body: '{', headers: { cookie, 'Content-Type': 'application/json', 'X-Fluo-Account': id } }));
  assert.equal(unreadable.status, 400);
  assert.deepEqual(api.saved(id), sample());
});

// A tab still running the page from before the phrases sends { version: 2, lists } with no phrase sheet. Refusing
// it would lose every word answered in that tab; writing it as it is would erase the phrase answers. The server
// writes its words and keeps the phrase sheet already stored.
test('a tab from before the phrases saves its words and the stored phrase answers are kept', async () => {
  const api = await setup();
  const cookie = await logIn(api, 'a@example.com');
  const id = (await api.accounts.findOrCreate('a@example.com', T0)).id;
  const stored = withPhraseSheet(sample(), setStatus(emptySheet(), 'p0001', STATUS.UNKNOWN, '2026-11-24T10:00:00.000Z'));
  assert.equal((await put(api, stored, cookie)).status, 204);
  const { phrases, ...stale } = withSheet(stored, 'subtitles', setStatus(emptySheet(), 'dog', STATUS.UNKNOWN, '2026-11-24T11:00:00.000Z'));
  assert.equal((await put(api, stale, cookie)).status, 204);
  assert.deepEqual(api.saved(id).lists.subtitles, stale.lists.subtitles, 'the words of the stale tab are saved');
  assert.deepEqual(api.saved(id).phrases, stored.phrases, 'the phrase answers already stored are intact');
  assert.equal(api.saved(id).version, 2);
});

test('a tab from before the phrases, with nothing stored yet, saves its words with an empty phrase sheet', async () => {
  const api = await setup();
  const cookie = await logIn(api, 'a@example.com');
  const id = (await api.accounts.findOrCreate('a@example.com', T0)).id;
  const { phrases, ...stale } = sample();
  assert.equal((await put(api, stale, cookie)).status, 204);
  assert.deepEqual(api.saved(id), sample());
});

test('a malformed phrase sheet, or a missing word list, is still refused', async () => {
  const api = await setup();
  const cookie = await logIn(api, 'a@example.com');
  const id = (await api.accounts.findOrCreate('a@example.com', T0)).id;
  await put(api, sample(), cookie);
  for (const phrases of [null, {}, { words: { p0001: { status: 'maybe', at: 'x' } } }]) {
    assert.equal((await put(api, { ...sample(), phrases }, cookie)).status, 400, JSON.stringify(phrases));
  }
  const { phrases, ...stale } = sample();
  for (const body of [{ ...sample(), lists: { nation: emptySheet() } }, { ...stale, lists: { nation: emptySheet() } }]) {
    assert.equal((await put(api, body, cookie)).status, 400);
  }
  assert.deepEqual(api.saved(id), sample());
});

test('answers stored in version 1 are served as version 2, with nothing lost', async () => {
  const api = await setup();
  const cookie = await logIn(api, 'a@example.com');
  const id = (await api.accounts.findOrCreate('a@example.com', T0)).id;
  await api.storageFor(id).write({ version: 1, words: sample().lists.nation.words });
  assert.deepEqual(await (await get(api, '/api/progress', cookie)).json(), sample());
});

test('logging out ends this session only', async () => {
  const api = await setup();
  const phone = await logIn(api, 'a@example.com');
  const laptop = await logIn(api, 'a@example.com');
  assert.notEqual(phone, laptop);
  const out = await api.call('POST', '/api/auth/logout', request('/api/auth/logout', { method: 'POST', cookie: phone }));
  assert.equal(out.status, 204);
  assert.ok(out.headers.get('set-cookie').includes('Max-Age=0'));
  assert.equal((await get(api, '/api/me', phone)).status, 401);
  assert.equal((await get(api, '/api/me', laptop)).status, 200);
  const again = await api.call('POST', '/api/auth/logout', request('/api/auth/logout', { method: 'POST' }));
  assert.equal(again.status, 204, 'logging out without a session is harmless');
});

test('deleting the account erases its answers and its sessions; its cookie then gets 401', async () => {
  const api = await setup();
  const phone = await logIn(api, 'a@example.com');
  const laptop = await logIn(api, 'a@example.com');
  const id = (await api.accounts.findOrCreate('a@example.com', T0)).id;
  await put(api, sample(), phone);
  const res = await api.call('DELETE', '/api/account', request('/api/account', { method: 'DELETE', cookie: phone }));
  assert.equal(res.status, 204);
  assert.ok(res.headers.get('set-cookie').includes('Max-Age=0'));
  assert.equal(api.saved(id), null, 'the answers are erased');
  for (const cookie of [phone, laptop]) {
    assert.equal((await get(api, '/api/me', cookie)).status, 401);
    assert.equal((await get(api, '/api/progress', cookie)).status, 401);
    assert.equal((await put(api, sample(), cookie)).status, 401);
  }
  assert.equal(api.saved(id), null, 'nothing was written back after the deletion');
});

test('each storage can remove an account\'s answers, and removing nothing is harmless', async () => {
  const file = fileStorage(join(mkdtempSync(join(tmpdir(), 'fluo-')), 'users', 'abc', 'progress.json'));
  await file.remove();
  await file.write(sample());
  assert.deepEqual(await file.read(), sample());
  await file.remove();
  assert.equal(await file.read(), null);

  const objects = new Map();
  const bucket = {
    get: async (k) => (objects.has(k) ? { json: async () => JSON.parse(objects.get(k)) } : null),
    put: async (k, v) => { objects.set(k, v); },
    delete: async (k) => { objects.delete(k); },
  };
  const r2 = r2Storage(bucket, accountKey('abc'));
  assert.equal(await r2.read(), null);
  await r2.write(sample());
  assert.deepEqual([...objects.keys()], ['users/abc/progress.json']);
  await r2.remove();
  assert.equal(await r2.read(), null);
});

test('the published site never contains the answers file', () => {
  assert.ok(!Object.values(SITE_FILES).some((source) => source.includes('progress')));
});

// Decision of 15/11/2026: an open page reloads itself when the site online changed; the build writes a version
// that changes with any served file and only then.
test('the site version changes when any served file changes, and only then', async () => {
  const { siteVersion } = await import('../scripts/site-files.mjs');
  const files = Object.fromEntries(Object.keys(SITE_FILES).map((published, i) => [published, Buffer.from(`content ${i}`)]));
  const base = siteVersion(files);
  assert.equal(siteVersion({ ...files }), base, 'same files, same version');
  assert.equal(siteVersion(Object.fromEntries(Object.entries(files).reverse())), base, 'the order of the files does not matter');
  const seen = new Set([base]);
  for (const published of Object.keys(files)) {
    const changed = siteVersion({ ...files, [published]: Buffer.from('changed') });
    assert.ok(!seen.has(changed), `${published} changed: a new version`);
    seen.add(changed);
  }
  // Moving content from one file to the next is a change too.
  const [a, b] = Object.keys(files);
  assert.notEqual(siteVersion({ ...files, [a]: Buffer.from('xy'), [b]: Buffer.from('z') }), siteVersion({ ...files, [a]: Buffer.from('x'), [b]: Buffer.from('yz') }));
});

// ---- Final review of the accounts branch ----

const idOf = async (api, email) => (await api.accounts.findOrCreate(email, T0)).id;

// C1a: a tab started as account A sends A's id with every save; under another session nothing is written.
test("a save made for account A under B's session writes nothing, and the tab is told (409)", async () => {
  const api = await setup();
  const cookieA = await logIn(api, 'a@example.com');
  const cookieB = await logIn(api, 'b@example.com');
  const idA = await idOf(api, 'a@example.com');
  const idB = await idOf(api, 'b@example.com');
  const progressA = withWord(emptyProgress(), 'nation', 'apple', '2026-11-01T10:00:00.000Z');
  const res = await put(api, progressA, cookieB, idA);
  assert.equal(res.status, 409);
  assert.equal(api.saved(idB), null, "A's answers did not reach B");
  assert.equal(api.saved(idA), null);
  assert.equal((await put(api, progressA, cookieB, idB)).status, 204, "B's own id is accepted");
  assert.equal((await put(api, progressA, cookieA, idA)).status, 204);
});

test("deleting account A under B's session deletes nothing (409); a tab that does not say its account still can", async () => {
  const api = await setup();
  await logIn(api, 'a@example.com');
  const cookieB = await logIn(api, 'b@example.com');
  const idA = await idOf(api, 'a@example.com');
  const idB = await idOf(api, 'b@example.com');
  assert.equal((await put(api, sample(), cookieB, idB)).status, 204);
  assert.equal((await del(api, cookieB, { headers: { 'X-Fluo-Account': idA } })).status, 409);
  assert.equal(await api.accounts.exists(idB), true);
  assert.notEqual(api.saved(idB), null, "B's answers are still there");
  assert.equal((await del(api, cookieB)).status, 204, 'a request that names no account');
});

test('a save without the account header is refused (409) and writes nothing', async () => {
  const api = await setup();
  const cookie = await logIn(api, 'a@example.com');
  const id = await idOf(api, 'a@example.com');
  assert.equal((await put(api, sample(), cookie, null)).status, 409);
  assert.equal(api.saved(id), null);
});

test('without a session the answer stays 401 even when the header is wrong', async () => {
  const api = await setup();
  assert.equal((await put(api, sample(), undefined, 'whoever')).status, 401);
});

// I1: a save that lands while the account is being deleted must not leave an object behind.
test('a PUT racing a DELETE leaves no stored answers', async () => {
  const api = await setup();
  const cookie = await logIn(api, 'a@example.com');
  const id = await idOf(api, 'a@example.com');
  const real = api.storageFor;
  // Slow write: the account is deleted while the write is in flight.
  const storage = real(id);
  const raced = apiRoutes({
    accounts: api.accounts,
    storageFor: () => ({ ...storage, write: async (p) => { assert.equal((await del(api, cookie)).status, 204); await storage.write(p); } }),
    mailer: undefined, now: () => T0, loginUrl: () => '',
  });
  const res = await raced['/api/progress'].PUT(request('/api/progress', { method: 'PUT', body: sample(), cookie, headers: { 'X-Fluo-Account': id } }));
  assert.equal(res.status, 204);
  assert.equal(api.saved(id), null, 'the answers written after the deletion were removed');
});

test('deleting an account erases the database rows before the stored answers', async () => {
  const api = await setup();
  const cookie = await logIn(api, 'a@example.com');
  const id = await idOf(api, 'a@example.com');
  await put(api, sample(), cookie);
  const order = [];
  const raced = apiRoutes({
    accounts: { ...api.accounts, deleteAccount: async (x) => { order.push('rows'); return api.accounts.deleteAccount(x); } },
    storageFor: () => ({ ...api.storageFor(id), remove: async () => { order.push('answers'); } }),
    now: () => T0, loginUrl: () => '',
  });
  assert.equal((await raced['/api/account'].DELETE(request('/api/account', { method: 'DELETE', cookie }))).status, 204);
  assert.deepEqual(order, ['rows', 'answers']);
});

// I2: nothing that changes state is accepted from another site or as a plain form post.
test('a state-changing request that is not JSON is refused (403) and nothing is sent', async () => {
  const api = await setup();
  const cookie = await logIn(api, 'a@example.com');
  const id = await idOf(api, 'a@example.com');
  const before = api.mails.length;
  const form = (path, method, extra = {}) => new Request(`https://fluo.example${path}`, { method, headers: { 'Content-Type': 'text/plain', cookie, 'X-Fluo-Account': id, ...extra }, body: '{"email":"x@example.com"}' });
  assert.equal((await api.call('POST', '/api/auth/link', form('/api/auth/link', 'POST'))).status, 403);
  assert.equal((await api.call('POST', '/api/auth/session', form('/api/auth/session', 'POST'))).status, 403);
  assert.equal((await api.call('PUT', '/api/progress', form('/api/progress', 'PUT'))).status, 403);
  assert.equal((await api.call('DELETE', '/api/account', form('/api/account', 'DELETE'))).status, 403);
  assert.equal((await api.call('POST', '/api/auth/logout', form('/api/auth/logout', 'POST'))).status, 403);
  const noType = new Request('https://fluo.example/api/auth/link', { method: 'POST', body: '{"email":"x@example.com"}' });
  assert.equal((await api.call('POST', '/api/auth/link', noType)).status, 403);
  assert.equal(api.mails.length, before, 'no mail was sent');
  assert.equal((await get(api, '/api/me', cookie)).status, 200, 'the account is still there');
});

test('a state-changing request from another origin is refused (403); same origin and no Origin are fine', async () => {
  const api = await setup();
  const cookie = await logIn(api, 'a@example.com');
  const id = await idOf(api, 'a@example.com');
  const before = api.mails.length;
  const foreign = await askLink(api, 'x@example.com', { headers: { Origin: 'https://evil.example' } });
  assert.equal(foreign.status, 403);
  assert.equal(api.mails.length, before);
  assert.equal((await put(api, sample(), cookie, id).then((r) => r.status)), 204);
  const foreignPut = await api.call('PUT', '/api/progress', request('/api/progress', { method: 'PUT', body: emptyProgress(), cookie, headers: { Origin: 'https://evil.example', 'X-Fluo-Account': id } }));
  assert.equal(foreignPut.status, 403);
  assert.deepEqual(api.saved(id), sample(), 'the foreign request wrote nothing');
  assert.equal((await del(api, cookie, { headers: { Origin: 'https://evil.example' } })).status, 403);
  assert.equal((await get(api, '/api/me', cookie)).status, 200);
  assert.equal((await askLink(api, 'x@example.com', { headers: { Origin: 'https://fluo.example' } })).status, 202, 'same origin');
  assert.equal((await askLink(api, 'y@example.com', { headers: { 'Content-Type': 'application/json; charset=utf-8' } })).status, 202, 'a charset is fine');
});

test('a link is sent at most 90 times per UTC day, whoever asks', async () => {
  const api = await setup();
  for (let i = 0; i < 90; i++) assert.equal((await askLink(api, `u${i}@example.com`)).status, 202, `link ${i + 1}`);
  const over = await askLink(api, 'one-more@example.com');
  assert.equal(over.status, 429);
  assert.equal((await over.json()).error, 'Trop de demandes. Réessaie dans une heure.');
  assert.equal(api.mails.length, 90);
  api.setNow('2026-11-28T00:00:01.000Z');
  assert.equal((await askLink(api, 'one-more@example.com')).status, 202, 'the next UTC day it works again');
});

// I3: what the privacy page promises.
test('asking for a link erases the send log older than an hour and the links expired for over a day', async () => {
  const api = await setup();
  const rows = async (table) => (await api.db.prepare(`SELECT COUNT(*) AS n FROM ${table}`).bind().first()).n;
  await askLink(api, 'a@example.com', { headers: { 'CF-Connecting-IP': '203.0.113.7' } });
  assert.deepEqual([await rows('sends'), await rows('login_links')].map((n) => n > 0), [true, true]);
  api.setNow('2026-11-27T11:00:01.000Z');
  await askLink(api, 'b@example.com');
  const old = await api.accounts.countSends('email', 'a@example.com', '2000-01-01T00:00:00.000Z');
  assert.equal(old, 0, 'the address of the first request is gone after an hour');
  assert.equal(await api.accounts.countSends('ip', '203.0.113.7', '2000-01-01T00:00:00.000Z'), 0, 'and so is its IP address');
  assert.equal(await api.accounts.countSends('email', 'b@example.com', '2000-01-01T00:00:00.000Z'), 1);
  assert.equal(await rows('login_links'), 2, 'a link expired for less than a day is still there');
  api.setNow('2026-11-28T11:20:00.000Z');
  await askLink(api, 'c@example.com');
  assert.equal(await rows('login_links'), 1, 'links expired for over a day are erased, used or not');
});

// I4 is in test/store.test.js. M3-M6:
test('opening a session replaces the session of the cookie it was opened over', async () => {
  const api = await setup();
  const first = await logIn(api, 'a@example.com');
  assert.equal((await get(api, '/api/me', first)).status, 200);
  const second = await logIn(api, 'b@example.com', { headers: { cookie: first } });
  assert.notEqual(first, second);
  assert.equal((await get(api, '/api/me', first)).status, 401, 'the old session is gone');
  assert.equal((await get(api, '/api/me', second)).status, 200);
});

test('/api/me without a valid session also clears the cookie', async () => {
  const api = await setup();
  const res = await get(api, '/api/me', `${SESSION_COOKIE}=${'0'.repeat(43)}`);
  assert.equal(res.status, 401);
  assert.ok(res.headers.get('set-cookie').includes('Max-Age=0'));
});

test('a save over 2 MB is refused (413) and writes nothing', async () => {
  const api = await setup();
  const cookie = await logIn(api, 'a@example.com');
  const id = await idOf(api, 'a@example.com');
  const huge = { ...emptyProgress(), padding: 'x'.repeat(2 * 1024 * 1024 + 1) };
  const res = await put(api, huge, cookie, id);
  assert.equal(res.status, 413);
  assert.equal(api.saved(id), null);
  assert.equal((await put(api, sample(), cookie, id)).status, 204, 'a normal save still works');
});
