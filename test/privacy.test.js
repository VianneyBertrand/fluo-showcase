import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { EN } from '../lib/i18n-en.js';
import { SITE_FILES } from '../scripts/site-files.mjs';

const page = readFileSync(new URL('../public/privacy.html', import.meta.url), 'utf8');

test('the privacy page is published, in both languages, and names what is kept and how to delete it', () => {
  assert.equal(SITE_FILES['privacy.html'], 'public/privacy.html');
  for (const needed of ['Delete my account', 'Supprimer mon compte', 'Resend', 'Cloudflare', 'hello@fluo.day', 'fluo_session']) {
    assert.ok(page.includes(needed), `the page names ${needed}`);
  }
  assert.ok(page.indexOf('<section lang="en"') >= 0 && page.indexOf('<section lang="en"') < page.indexOf('<section lang="fr"'), 'English comes first');
  assert.equal(EN['Supprimer mon compte'], 'Delete my account', 'the page uses the label of the app');
  assert.ok(!/\bvous\b|\bvos\b|\bvotre\b/i.test(page), 'French is addressed as tu');
  assert.match(page, /<title>Privacy — Fluo<\/title>/);
  assert.match(page, /href="\/"/);
});

// Final review (I3): what the page promises is what lib/handlers.js purges (see test/handlers.test.js).
test('the privacy page tells that the address and IP of a link request are kept for one hour, in both languages', () => {
  assert.match(page, /address and the IP address of the request are kept for one hour/);
  assert.match(page, /l’adresse et l’adresse IP de la demande sont gardées une heure/);
});
