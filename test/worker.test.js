import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { routeRequest } from '../worker.js';
import { r2Storage, PROGRESS_KEY } from '../lib/r2-storage.js';
import { d1FromSqlite, applyMigrations } from '../lib/d1-sqlite.js';
import { emptyProgress } from '../lib/vocab.js';

// An R2 bucket kept in memory: same get/put shape as the Workers binding.
function memoryBucket() {
  const objects = new Map();
  return {
    objects,
    async get(key) {
      if (!objects.has(key)) return null;
      const text = objects.get(key);
      return { text: async () => text, json: async () => JSON.parse(text) };
    },
    async put(key, value) {
      objects.set(key, value);
    },
    async delete(key) {
      objects.delete(key);
    },
  };
}

async function env(secrets = { RESEND_API_KEY: 're_test', MAIL_FROM: 'Fluo <hello@fluo.day>' }) {
  const assets = [];
  const DB = d1FromSqlite();
  await applyMigrations(DB);
  return {
    ...secrets,
    DB,
    PROGRESS: memoryBucket(),
    ASSETS: { fetch: async (request) => { assets.push(new URL(request.url).pathname); return new Response('page'); } },
    assets,
  };
}

const request = (path, { method = 'GET', body, cookie } = {}) =>
  new Request(`https://fluo.example${path}`, {
    method,
    headers: { 'Content-Type': 'application/json', ...(cookie ? { cookie } : {}) },
    body: body === undefined ? undefined : JSON.stringify(body),
  });

// Replaces the global fetch (the Resend call) for one test and gives it back; `sent` keeps the mails.
async function withFakeResend(run) {
  const real = globalThis.fetch;
  const sent = [];
  globalThis.fetch = async (url, init) => { sent.push({ url, body: JSON.parse(init.body) }); return { ok: true, status: 200 }; };
  try {
    await run(sent);
  } finally {
    globalThis.fetch = real;
  }
}

test('R2 storage reads null before any answer, then what was written', async () => {
  const bucket = memoryBucket();
  const storage = r2Storage(bucket, PROGRESS_KEY);
  assert.equal(await storage.read(), null);
  await storage.write(emptyProgress());
  assert.deepEqual(await storage.read(), emptyProgress());
  assert.deepEqual([...bucket.objects.keys()], [PROGRESS_KEY]);
});

test('online, a link asked, opened and used gives a session whose answers land in R2 under users/<id>/progress.json', async () => {
  const e = await env();
  await withFakeResend(async (sent) => {
    assert.equal((await routeRequest(request('/api/progress'), e)).status, 401);
    const asked = await routeRequest(request('/api/auth/link', { method: 'POST', body: { email: 'Ada@Example.com ' } }), e);
    assert.equal(asked.status, 202);
    assert.equal(sent.length, 1);
    assert.equal(sent[0].url, 'https://api.resend.com/emails');
    assert.equal(sent[0].body.from, 'Fluo <hello@fluo.day>');
    assert.equal(sent[0].body.to, 'ada@example.com');
    const token = sent[0].body.text.match(/https:\/\/fluo\.example\/#\/connexion\/([\w-]+)/)?.[1];
    assert.ok(token, 'the mail holds the login link on the request origin');

    const opened = await routeRequest(request('/api/auth/session', { method: 'POST', body: { token } }), e);
    assert.equal(opened.status, 204);
    const cookie = opened.headers.get('set-cookie').split(';')[0];
    const me = await (await routeRequest(request('/api/me', { cookie }), e)).json();
    assert.deepEqual(Object.keys(me).sort(), ['email', 'id']);
    assert.equal(me.email, 'ada@example.com');

    const put = request('/api/progress', { method: 'PUT', body: emptyProgress(), cookie });
    put.headers.set('X-Fluo-Account', me.id);
    assert.equal((await routeRequest(put, e)).status, 204);
    const keys = [...e.PROGRESS.objects.keys()];
    assert.equal(keys.length, 1);
    assert.match(keys[0], /^users\/[^/]+\/progress\.json$/);
    assert.deepEqual(JSON.parse(e.PROGRESS.objects.get(keys[0])), emptyProgress());
    assert.deepEqual(await (await routeRequest(request('/api/progress', { cookie }), e)).json(), emptyProgress());

    // The same link works once only.
    assert.equal((await routeRequest(request('/api/auth/session', { method: 'POST', body: { token } }), e)).status, 401);
  });
});

test('online, without RESEND_API_KEY no link is ever claimed sent', async () => {
  const e = await env({});
  await withFakeResend(async (sent) => {
    const asked = await routeRequest(request('/api/auth/link', { method: 'POST', body: { email: 'ada@example.com' } }), e);
    assert.equal(asked.status, 500);
    assert.equal(sent.length, 0);
  });
});

test('an API path with the wrong method is refused; everything else is a site file', async () => {
  const e = await env();
  assert.equal((await routeRequest(request('/api/progress', { method: 'DELETE' }), e)).status, 405);
  assert.equal(await (await routeRequest(request('/data/words.json'), e)).text(), 'page');
  assert.deepEqual(e.assets, ['/data/words.json']);
});

test('the preview of a branch opens as a visitor and never touches a database, a bucket or a mail', async () => {
  const pages = [];
  // No DB, no PROGRESS: reading either would throw.
  const preview = { PREVIEW: '1', ASSETS: { fetch: async (r) => { pages.push(new URL(r.url).pathname); return new Response('page'); } } };
  await withFakeResend(async (sent) => {
    assert.equal((await routeRequest(request('/api/me', { cookie: 'fluo_session=x' }), preview)).status, 401);
    assert.equal((await routeRequest(request('/api/progress', { cookie: 'fluo_session=x' }), preview)).status, 503);
    assert.equal((await routeRequest(request('/api/auth/link', { method: 'POST', body: { email: 'ada@example.com' } }), preview)).status, 503);
    assert.equal(sent.length, 0);
  });
  await routeRequest(request('/fonts.css'), preview);
  assert.deepEqual(pages, ['/fonts.css']);
});

test('online, a missing database is an error, never "signed out"', async () => {
  const { DB, ...broken } = await env();
  await assert.rejects(async () => routeRequest(request('/api/me', { cookie: 'fluo_session=x' }), broken));
});

test('previews are given no database, no bucket and no secret name: only the flag that says so', () => {
  const config = JSON.parse(readFileSync(new URL('../wrangler.jsonc', import.meta.url), 'utf8').replace(/^\s*\/\/.*$/gm, ''));
  assert.deepEqual(config.previews, { vars: { PREVIEW: '1' } });
  assert.equal(config.vars.PREVIEW, undefined, 'fluo.day itself is never a preview');
  assert.equal(config.workers_dev, false);
  assert.equal(config.preview_urls, false, 'a Version URL would run on the real database');
});

test('wrangler.jsonc binds D1 as DB with migrations, R2 as PROGRESS, and sets MAIL_FROM', () => {
  const config = JSON.parse(readFileSync(new URL('../wrangler.jsonc', import.meta.url), 'utf8').replace(/^\s*\/\/.*$/gm, ''));
  assert.equal(config.main, 'worker.js');
  assert.equal(config.assets.directory, './dist');
  assert.equal(config.assets.binding, 'ASSETS');
  assert.deepEqual(config.assets.run_worker_first, ['/api/*']);
  assert.deepEqual(config.r2_buckets.map((b) => b.binding), ['PROGRESS']);
  assert.deepEqual(config.d1_databases.map((d) => [d.binding, d.database_name, d.migrations_dir]), [['DB', 'fluo-accounts', 'migrations']]);
  assert.equal(config.vars.MAIL_FROM, 'Fluo <hello@fluo.day>');
});
