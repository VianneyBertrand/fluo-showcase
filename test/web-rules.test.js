// The interface (web/): a value is named once (decision of 27/12/2026). The linter covers the classes (.oxlintrc.json); this covers what it does not read.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { webSources } from '../scripts/web-files.mjs';

const read = (path) => readFileSync(new URL(`../${path}`, import.meta.url), 'utf8');
const TOKENS = 'theme.css';

test('one style sheet: the tokens of web/src/theme.css', () => {
  const sheets = readdirSync(new URL('../web/src/', import.meta.url), { recursive: true }).filter((name) => /\.(css|scss|sass|less)$/.test(name));
  assert.deepEqual(sheets, [TOKENS]);
});

test('no colour is written by hand in a component', () => {
  for (const file of webSources()) {
    const found = read(file).match(/#(?:[\da-f]{8}|[\da-f]{6}|[\da-f]{3,4})\b|\b(?:rgb|hsl|oklch|oklab|lab|lch)a?\(/gi);
    assert.equal(found, null, `${file}: ${found?.[0]} belongs to ${TOKENS}`);
  }
});
