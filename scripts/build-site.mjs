// Copies the site files, and the interface built by Vite (web/dist/), into dist/, served by the Cloudflare Worker. The answers (data/progress.json) are never part of it.
import { cpSync, rmSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { gzipSync } from 'node:zlib';
import { SITE_FILES, siteVersion } from './site-files.mjs';
import { headersFile } from './site-headers.mjs';
import { builtStorybookFiles, builtWebFiles } from './web-files.mjs';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const dist = join(root, 'dist');

const files = { ...SITE_FILES, ...builtWebFiles() };
if (!files['index.html']) throw new Error('web/dist/ is missing: npm run build makes it first');

// The weight limit of the interface (decision of 27/12/2026): the JavaScript of the whole app, compressed as a
// browser receives it. Above it the build fails, so nothing heavier goes online unnoticed.
const JS_LIMIT_KB = 160;
const weight = Object.entries(builtWebFiles())
  .filter(([published]) => published.endsWith('.js'))
  .reduce((sum, [, source]) => sum + gzipSync(readFileSync(join(root, source))).length, 0) / 1000;
if (weight > JS_LIMIT_KB) throw new Error(`${weight.toFixed(1)} kB of JavaScript, over the limit of ${JS_LIMIT_KB} kB`);

function copy(list) {
  for (const [published, source] of Object.entries(list)) {
    mkdirSync(dirname(join(dist, published)), { recursive: true });
    cpSync(join(root, source), join(dist, published));
  }
}

rmSync(dist, { recursive: true, force: true });
copy(files);
// Cloudflare names the branch it builds; without a name, this is not a preview. Not counted in the version: Storybook is
// not the app. Source: https://developers.cloudflare.com/workers/ci-cd/builds/configuration/
const branch = process.env.WORKERS_CI_BRANCH;
if (branch && branch !== 'main') copy(builtStorybookFiles());
const contents = Object.fromEntries(Object.entries(files).map(([published, source]) => [published, readFileSync(join(root, source))]));
const version = siteVersion(contents);
writeFileSync(join(dist, 'version.json'), JSON.stringify({ version }) + '\n');
writeFileSync(join(dist, '_headers'), headersFile());
console.log(`dist/ : ${Object.keys(files).length} fichiers, version ${version}, JavaScript : ${weight.toFixed(0)} ko sur ${JS_LIMIT_KB}`);
