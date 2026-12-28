import { test } from 'node:test';
import { mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import assert from 'node:assert/strict';
import { d1FromSqlite, applyMigrations } from '../lib/d1-sqlite.js';
import { accountsRepo, normalizeEmail, isEmail } from '../lib/accounts.js';
import { newToken, hashToken } from '../lib/tokens.js';

const T0 = Date.parse('2026-11-01T10:00:00.000Z');
const at = (ms) => new Date(T0 + ms).toISOString();
const MIN = 60 * 1000;
const DAY = 24 * 60 * MIN;

async function setup() {
  const db = d1FromSqlite();
  await applyMigrations(db);
  return { db, repo: accountsRepo(db) };
}

const rows = async (db, table) => (await db.prepare(`SELECT * FROM ${table}`).all()).results;

test('tokens are random base64url and hash to a stable SHA-256 hex', async () => {
  const a = newToken();
  assert.match(a, /^[A-Za-z0-9_-]{43}$/);
  assert.notEqual(a, newToken());
  const h = await hashToken('abc');
  assert.equal(h, 'ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad');
});

test('the first link of an unknown address creates the account; the next finds it', async () => {
  const { repo } = await setup();
  const first = await repo.findOrCreate('me@example.com', at(0));
  assert.equal(first.created, true);
  assert.equal(first.email, 'me@example.com');
  assert.equal(first.id.length, 16);
  const next = await repo.findOrCreate('me@example.com', at(MIN));
  assert.equal(next.created, false);
  assert.equal(next.id, first.id);
});

test('an address with spaces or capitals finds the same account', () => {
  assert.equal(normalizeEmail(' Me@Example.com '), 'me@example.com');
  assert.equal(isEmail(''), false);
  assert.equal(isEmail('a'), false);
  assert.equal(isEmail('a@'), false);
  assert.equal(isEmail('@b.c'), false);
  assert.equal(isEmail('a@b.co'), true);
});

test('a link works once', async () => {
  const { repo } = await setup();
  const token = await repo.createLink('me@example.com', at(0));
  assert.equal(await repo.useLink(token, at(MIN)), 'me@example.com');
  assert.equal(await repo.useLink(token, at(2 * MIN)), null);
});

test('a link expires after 15 minutes', async () => {
  const { repo } = await setup();
  const ok = await repo.createLink('me@example.com', at(0));
  const late = await repo.createLink('me@example.com', at(0));
  assert.equal(await repo.useLink(ok, at(14 * MIN + 59 * 1000)), 'me@example.com');
  assert.equal(await repo.useLink(late, at(15 * MIN + 1000)), null);
  const exact = await repo.createLink('me@example.com', at(0));
  assert.equal(await repo.useLink(exact, at(15 * MIN)), null);
});

test('an unknown link creates nothing', async () => {
  const { db, repo } = await setup();
  assert.equal(await repo.useLink('nope', at(0)), null);
  assert.equal((await rows(db, 'accounts')).length, 0);
});

test('two links asked in a row are both valid', async () => {
  const { repo } = await setup();
  const a = await repo.createLink('me@example.com', at(0));
  const b = await repo.createLink('me@example.com', at(1000));
  assert.notEqual(a, b);
  assert.equal(await repo.useLink(a, at(2000)), 'me@example.com');
  assert.equal(await repo.useLink(b, at(3000)), 'me@example.com');
});

test('only the hash of a link and of a session is stored', async () => {
  const { db, repo } = await setup();
  const { id } = await repo.findOrCreate('me@example.com', at(0));
  const link = await repo.createLink('me@example.com', at(0));
  const session = await repo.createSession(id, at(0));
  for (const [table, token] of [['login_links', link], ['sessions', session]]) {
    const stored = await rows(db, table);
    assert.equal(stored.length, 1);
    for (const value of Object.values(stored[0])) assert.ok(!String(value).includes(token));
    assert.equal(stored[0].hash, await hashToken(token));
  }
});

test('a session finds its account; a deleted session or account finds nothing', async () => {
  const { repo } = await setup();
  const { id } = await repo.findOrCreate('me@example.com', at(0));
  const s1 = await repo.createSession(id, at(0));
  assert.deepEqual(await repo.accountForSession(s1, at(MIN)), { id, email: 'me@example.com' });
  assert.equal(await repo.accountForSession('nope', at(MIN)), null);
  await repo.deleteSession(s1);
  assert.equal(await repo.accountForSession(s1, at(2 * MIN)), null);
  const s2 = await repo.createSession(id, at(0));
  await repo.deleteAccount(id);
  assert.equal(await repo.accountForSession(s2, at(3 * MIN)), null);
});

test('deleting an account erases its sessions but keeps its signup, without e-mail', async () => {
  const { db, repo } = await setup();
  const { id } = await repo.findOrCreate('me@example.com', at(0));
  await repo.createSession(id, at(0));
  await repo.deleteAccount(id);
  assert.equal((await rows(db, 'accounts')).length, 0);
  assert.equal((await rows(db, 'sessions')).length, 0);
  const signups = await rows(db, 'signups');
  assert.equal(signups.length, 1);
  assert.equal(signups[0].account_id, id);
  assert.ok(!Object.keys(signups[0]).includes('email'));
  assert.ok(!JSON.stringify(signups).includes('me@example.com'));
});

test('a visit 7 days or more after creation marks the signup as returned; earlier it does not', async () => {
  const { db, repo } = await setup();
  const { id } = await repo.findOrCreate('me@example.com', at(0));
  const session = await repo.createSession(id, at(0));
  await repo.accountForSession(session, at(7 * DAY - 1000));
  assert.equal((await rows(db, 'signups'))[0].returned_at, null);
  await repo.accountForSession(session, at(7 * DAY));
  assert.equal((await rows(db, 'signups'))[0].returned_at, at(7 * DAY));
  await repo.accountForSession(session, at(9 * DAY));
  assert.equal((await rows(db, 'signups'))[0].returned_at, at(7 * DAY));
  assert.equal((await rows(db, 'accounts'))[0].last_seen_at, at(9 * DAY));
});

test('sends are counted per kind and key since a time', async () => {
  const { repo } = await setup();
  await repo.logSend('email', 'a@b.co', at(0));
  await repo.logSend('email', 'a@b.co', at(30 * MIN));
  await repo.logSend('email', 'c@d.co', at(30 * MIN));
  await repo.logSend('ip', 'a@b.co', at(30 * MIN));
  assert.equal(await repo.countSends('email', 'a@b.co', at(0)), 2);
  assert.equal(await repo.countSends('email', 'a@b.co', at(MIN)), 1);
  assert.equal(await repo.countSends('email', 'c@d.co', at(0)), 1);
  assert.equal(await repo.countSends('ip', 'a@b.co', at(0)), 1);
  assert.equal(await repo.countSends('ip', 'zzz', at(0)), 0);
});

test('deleting an account also erases its pending links and its e-mail send log', async () => {
  const { db, repo } = await setup();
  const { id } = await repo.findOrCreate('me@example.com', at(0));
  const link = await repo.createLink('me@example.com', at(0));
  await repo.logSend('email', 'me@example.com', at(0));
  await repo.deleteAccount(id);
  assert.equal(await repo.useLink(link, at(MIN)), null);
  assert.equal((await rows(db, 'accounts')).length, 0);
  assert.equal((await rows(db, 'sends')).length, 0);
});

test('a session expires after 365 days and is deleted', async () => {
  const { db, repo } = await setup();
  const { id } = await repo.findOrCreate('me@example.com', at(0));
  const session = await repo.createSession(id, at(0));
  assert.deepEqual(await repo.accountForSession(session, at(364 * DAY)), { id, email: 'me@example.com' });
  assert.equal(await repo.accountForSession(session, at(365 * DAY + 1000)), null);
  assert.equal((await rows(db, 'sessions')).length, 0);
});

test('two concurrent first links for one address create one account', async () => {
  const { db, repo } = await setup();
  const [a, b] = await Promise.all([repo.findOrCreate('me@example.com', at(0)), repo.findOrCreate('me@example.com', at(0))]);
  assert.equal(a.id, b.id);
  assert.equal([a, b].filter((x) => x.created).length, 1);
  assert.equal((await rows(db, 'accounts')).length, 1);
  assert.equal((await rows(db, 'signups')).length, 1);
});

test('applyMigrations is harmless twice, and applies a file added later on the next call', async () => {
  const dir = mkdtempSync(join(tmpdir(), 'migrations-'));
  writeFileSync(join(dir, '0001_a.sql'), 'CREATE TABLE a (id INTEGER);');
  const db = d1FromSqlite();
  await applyMigrations(db, dir);
  await applyMigrations(db, dir); // would fail on CREATE TABLE a if it ran again
  writeFileSync(join(dir, '0002_b.sql'), 'CREATE TABLE b (id INTEGER);');
  await applyMigrations(db, dir);
  const { results } = await db.prepare('SELECT name FROM _migrations ORDER BY name').all();
  assert.deepEqual(results.map((r) => r.name), ['0001_a.sql', '0002_b.sql']);
  await db.prepare('INSERT INTO b (id) VALUES (1)').run();
});
