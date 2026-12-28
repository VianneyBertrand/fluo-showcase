// The files of the interface (web/), found rather than listed: its sources, and what Vite built from them.
import { existsSync, readdirSync } from 'node:fs';
import { join, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('..', import.meta.url));

function filesUnder(folder) {
  if (!existsSync(join(root, folder))) return [];
  return readdirSync(join(root, folder), { recursive: true, withFileTypes: true })
    .filter((entry) => entry.isFile())
    .map((entry) => join(entry.parentPath, entry.name).slice(root.length).split(sep).join('/'))
    .sort();
}

// The code of the interface, without its tests.
export const webSources = () => filesUnder('web/src').filter((path) => /\.tsx?$/.test(path) && !/\.test\./.test(path));

// Published path -> built file, as SITE_FILES (scripts/site-files.mjs). Empty when it has not been built.
const published = (folder, address) => Object.fromEntries(filesUnder(folder).map((path) => [path.replace(`${folder}/`, address), path]));

export const builtWebFiles = () => published('web/dist', '');

// Storybook, the catalogue of the components. For the previews of branches and this machine, never for fluo.day
// (scripts/build-site.mjs): its pages need looser headers than the app (scripts/site-headers.mjs).
export const builtStorybookFiles = () => published('web/dist-storybook', 'storybook/');
