// The site calls no one but itself, as the privacy page promises (27/12/2026): the fonts are served by Fluo, and the browser
// refuses anything else.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { SITE_FILES } from '../scripts/site-files.mjs';
import { SITE_HEADERS, headersFile } from '../scripts/site-headers.mjs';

const read = (path) => readFileSync(new URL(`../${path}`, import.meta.url), 'utf8');

test('no page loads a file from another site, and the fonts it names are published', () => {
  for (const file of ['web/index.html', 'public/privacy.html', 'web/src/theme.css', 'public/fonts.css']) {
    assert.doesNotMatch(read(file), /(?:<link[^>]*href=|<script[^>]*src=|url\(|@import )["']?(?:https?:)?\/\//, `${file} loads nothing from outside`);
  }
  const fonts = [...read('public/fonts.css').matchAll(/url\(\/(.+?)\)/g)].map(([, path]) => path);
  assert.equal(fonts.length, 6);
  for (const path of fonts) assert.ok(SITE_FILES[path], `${path} is in SITE_FILES`);
});

test('every page is sent with the security headers, and no other site is allowed in', () => {
  const policy = SITE_HEADERS['Content-Security-Policy'];
  assert.doesNotMatch(policy, /https?:|\*/, 'no other site');
  assert.match(policy, /script-src 'self'(?:;|$)/, 'no inline script');
  assert.match(policy, /frame-ancestors 'none'/);
  const everywhere = headersFile().split('\n\n')[0];
  assert.ok(everywhere.startsWith('/*\n'));
  for (const [name, value] of Object.entries(SITE_HEADERS)) assert.ok(everywhere.includes(`  ${name}: ${value}`), name);
});

test('a font missing for a minute never stays missing: no lasting cache on a whole folder', () => {
  assert.doesNotMatch(headersFile(), /immutable/);
  assert.doesNotMatch(headersFile(), /\/fonts\/\*/);
});

test('only the previews of branches are hidden from search engines', () => {
  assert.match(headersFile(), /https:\/\/:branch\.previews\.fluo\.day\/\*\n {2}X-Robots-Tag: noindex/);
  assert.equal(headersFile().match(/noindex/g).length, 1);
  assert.doesNotMatch(read('web/index.html'), /noindex/, 'the page itself hides from no one');
});

test('only Storybook, and only on the previews of branches, may run a script written in its page', () => {
  const rules = headersFile().split('\n\n').filter((rule) => rule.includes("script-src 'self' 'unsafe-inline'"));
  assert.equal(rules.length, 1);
  assert.ok(rules[0].startsWith('https://:branch.previews.fluo.day/storybook/*\n'));
  assert.doesNotMatch(rules[0], /https?:.*https?:/, 'no other site');
});
