// Fluo is served on fluo.day only (decision of 27/11/2026): the old address anglais.vianneybertrand.com is dropped.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = fileURLToPath(new URL('..', import.meta.url));
const OLD = 'anglais.vianneybertrand.com';

function wranglerConfig() {
  const text = readFileSync(join(ROOT, 'wrangler.jsonc'), 'utf8');
  return JSON.parse(text.replace(/^\s*\/\/.*$/gm, ''));
}

test('the real site is served on fluo.day only; previews.fluo.day is for the previews of branches', () => {
  assert.deepEqual(wranglerConfig().routes, [
    { pattern: 'fluo.day', custom_domain: true },
    { pattern: 'previews.fluo.day', custom_domain: true, previews_enabled: true, enabled: false },
  ]);
});

test('the old address appears nowhere in the code, the config or the decision log', () => {
  const files = [
    'wrangler.jsonc', 'worker.js', 'server.js', 'README.md', 'docs/DECISIONS.md',
    ...readdirSync(join(ROOT, 'lib')).map(f => join('lib', f)),
    ...['public', 'web/src'].flatMap(dir => readdirSync(join(ROOT, dir), { recursive: true }).map(f => join(dir, f))),
    'web/index.html',
  ];
  const found = files.filter(f => {
    try { return readFileSync(join(ROOT, f), 'utf8').includes(OLD); } catch { return false; }
  });
  assert.deepEqual(found, []);
});
