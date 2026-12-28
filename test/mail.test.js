import { test } from 'node:test';
import assert from 'node:assert/strict';
import { loginMail, resendMailer, consoleMailer } from '../lib/mail.js';

const URL_ = 'https://fluo.day/auth?token=abc_DEF-123&x=1';

test('the login mail is in the language of the interface', () => {
  const en = loginMail({ lang: 'en', url: URL_ });
  assert.equal(en.subject, 'Your Fluo sign-in link');
  assert.ok(en.text.includes(URL_));
  assert.ok(en.text.includes('sign in') && !/log in/i.test(en.text), 'the same word as the interface button');
  assert.ok(en.text.includes('15 minutes'));
  assert.ok(en.text.includes("If you didn't ask for it, you can ignore this email."));
  assert.ok(en.html.includes('15 minutes'));

  const fr = loginMail({ lang: 'fr', url: URL_ });
  assert.equal(fr.subject, 'Ton lien de connexion à Fluo');
  assert.ok(fr.text.includes(URL_));
  assert.ok(fr.text.includes('15 minutes'));
  assert.ok(fr.text.includes("Si tu n'as rien demandé, ignore ce mail."));
  assert.ok(fr.html.includes('15 minutes'));
});

test('the login mail html carries the url as an escaped link', () => {
  const { html, text } = loginMail({ lang: 'en', url: URL_ });
  assert.ok(html.includes('href="https://fluo.day/auth?token=abc_DEF-123&amp;x=1"'));
  assert.ok(text.includes('\n\n'));
  assert.equal((html.match(/<p>/g) || []).length, 3);
  const evil = loginMail({ lang: 'en', url: 'https://x/"><script>' });
  assert.ok(!evil.html.includes('<script>'));
});

test('Resend is called with the key, the sender and the message', async () => {
  const calls = [];
  const fetch = async (url, init) => { calls.push({ url, init }); return { ok: true, status: 200 }; };
  const mailer = resendMailer({ apiKey: 're_key', from: 'Fluo <hello@fluo.day>', fetch });
  const out = await mailer.send({ to: 'me@example.com', subject: 'S', text: 'T', html: '<p>T</p>' });
  assert.deepEqual(out, { ok: true });
  assert.equal(calls.length, 1);
  assert.equal(calls[0].url, 'https://api.resend.com/emails');
  assert.equal(calls[0].init.method, 'POST');
  assert.equal(calls[0].init.headers.Authorization, 'Bearer re_key');
  assert.equal(calls[0].init.headers['Content-Type'], 'application/json');
  assert.deepEqual(JSON.parse(calls[0].init.body), {
    from: 'Fluo <hello@fluo.day>', to: 'me@example.com', subject: 'S', text: 'T', html: '<p>T</p>',
  });

  for (const status of [400, 422, 500]) {
    const bad = resendMailer({ apiKey: 'k', from: 'f', fetch: async () => ({ ok: false, status }) });
    assert.deepEqual(await bad.send({ to: 'a@b.c', subject: 's', text: 't', html: 'h' }), { ok: false, status });
  }
  const throwing = resendMailer({ apiKey: 'k', from: 'f', fetch: async () => { throw new Error('network'); } });
  assert.deepEqual(await throwing.send({ to: 'a@b.c', subject: 's', text: 't', html: 'h' }), { ok: false, error: 'network' });
});

test('locally the link is printed, nothing is sent', async () => {
  const lines = [];
  const mailer = consoleMailer((...args) => lines.push(args.join(' ')));
  const out = await mailer.send({ to: 'me@example.com', subject: 'S', text: `Link: ${URL_}`, html: '<p>x</p>' });
  assert.deepEqual(out, { ok: true });
  const printed = lines.join('\n');
  assert.ok(printed.includes('me@example.com'));
  assert.ok(printed.includes(URL_));
});

test('a failed send says why: the HTTP status or the error message, never the key', async () => {
  const bad = resendMailer({ apiKey: 're_secret', from: 'f', fetch: async () => ({ ok: false, status: 422 }) });
  assert.deepEqual(await bad.send({ to: 'a@b.c', subject: 's', text: 't', html: 'h' }), { ok: false, status: 422 });
  const throwing = resendMailer({ apiKey: 're_secret', from: 'f', fetch: async () => { throw new Error('network down'); } });
  assert.deepEqual(await throwing.send({ to: 'a@b.c', subject: 's', text: 't', html: 'h' }), { ok: false, error: 'network down' });
});
