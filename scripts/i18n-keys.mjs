// Every French text of the interface that needs an English one (lib/i18n.js): read from the sources, not listed by
// hand. Used by test/i18n.test.js; run it to print what lib/i18n-en.js still lacks: node scripts/i18n-keys.mjs
import { readFileSync, readdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { webSources } from './web-files.mjs';
import { MILESTONES, SOURCES } from '../lib/milestones.js';

const root = new URL('../', import.meta.url);
const read = (path) => readFileSync(new URL(path, root), 'utf8');

// The files whose texts are shown. lib/ipa.js (the pronunciation lesson) is not translated yet.
export const SOURCES_FILES = [...readdirSync(new URL('lib/', root)).filter((f) => f.endsWith('.js') && !['ipa.js', 'i18n-en.js'].includes(f)).map((f) => `lib/${f}`), ...webSources()];

const STRING = String.raw`(['"])((?:\\.|(?!\1).)*)\1`;
// A literal as JavaScript reads it (escapes such as   included).
const value = (quote, body) => Function(`return ${quote}${body}${quote}`)();

export function textsOf(source) {
  const found = new Set();
  const add = (quote, body) => found.add(value(quote, body));
  // t('…'), tx('…'), t(x ? '…' : '…')
  for (const m of source.matchAll(new RegExp(String.raw`\btx?\(\s*` + STRING, 'g'))) add(m[1], m[2]);
  for (const m of source.matchAll(new RegExp(String.raw`\bt\([^'"()]*\?\s*` + STRING + String.raw`\s*:\s*` + STRING.replace('\\1', '\\3'), 'g'))) {
    add(m[1], m[2]);
    add(m[3], m[4]);
  }
  // plural(n, 'one', 'many')
  for (const m of source.matchAll(new RegExp(String.raw`\bplural\([^,]+,\s*` + STRING + String.raw`(?:\s*,\s*` + STRING.replace('\\1', '\\3') + ')?', 'g'))) {
    add(m[1], m[2]);
    if (m[3]) add(m[3], m[4]);
    else found.add(`${value(m[1], m[2])}s`);
  }
  return found;
}

// Texts kept in data and translated where they are shown: the milestones, the names of the sources, the natures
// of a word and the names of its forms.
export function dataTexts() {
  const found = new Set();
  for (const m of Object.values(MILESTONES)) {
    found.add(m.tag);
    found.add(m.text);
  }
  for (const s of Object.values(SOURCES)) found.add(s.label);
  const natures = JSON.parse(read('data/natures.json'));
  for (const lines of Object.values(natures)) for (const line of lines) found.add(line.nature);
  const forms = JSON.parse(read('data/forms.json'));
  for (const byNature of Object.values(forms)) for (const [nature, list] of Object.entries(byNature)) {
    found.add(nature);
    for (const [label] of list) found.add(label);
  }
  return found;
}

export function interfaceTexts() {
  const all = new Set();
  for (const file of SOURCES_FILES) for (const text of textsOf(read(file))) all.add(text);
  for (const text of dataTexts()) all.add(text);
  return all;
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const { EN } = await import('../lib/i18n-en.js');
  const all = interfaceTexts();
  const missing = [...all].filter((text) => !(text in EN));
  const unused = Object.keys(EN).filter((text) => !all.has(text));
  console.log(JSON.stringify({ texts: all.size, missing, unused }, null, 1));
}
