import { createHash } from 'node:crypto';

// The files published as they are: published path -> source path. The page and its scripts are built by Vite (web-files.mjs).
// Shared by the local server and the build.
export const SITE_FILES = {
  'privacy.html': 'public/privacy.html',
  'apple-touch-icon.png': 'public/apple-touch-icon.png',
  'fonts.css': 'public/fonts.css',
  'fonts/bricolage-grotesque-v10-latin.woff2': 'public/fonts/bricolage-grotesque-v10-latin.woff2',
  'fonts/bricolage-grotesque-v10-latin-ext.woff2': 'public/fonts/bricolage-grotesque-v10-latin-ext.woff2',
  'fonts/newsreader-v26-latin.woff2': 'public/fonts/newsreader-v26-latin.woff2',
  'fonts/newsreader-v26-latin-ext.woff2': 'public/fonts/newsreader-v26-latin-ext.woff2',
  'fonts/newsreader-v26-italic-latin.woff2': 'public/fonts/newsreader-v26-italic-latin.woff2',
  'fonts/newsreader-v26-italic-latin-ext.woff2': 'public/fonts/newsreader-v26-italic-latin-ext.woff2',
  'fonts/OFL-bricolage-grotesque.txt': 'public/fonts/OFL-bricolage-grotesque.txt',
  'fonts/OFL-newsreader.txt': 'public/fonts/OFL-newsreader.txt',
  'data/words.json': 'data/words.json',
  'data/subtitles-words.json': 'data/subtitles-words.json',
  'data/translations.json': 'data/translations.json',
  'data/examples.json': 'data/examples.json',
  'data/pronunciations.json': 'data/pronunciations.json',
  'data/synonyms.json': 'data/synonyms.json',
  'data/natures.json': 'data/natures.json',
  'data/forms.json': 'data/forms.json',
  'data/register.json': 'data/register.json',
  'data/phrases.json': 'data/phrases.json',
  'data/phrases-en.json': 'data/phrases-en.json',
  'data/b2.json': 'data/b2.json',
  'data/c1.json': 'data/c1.json',
};

// The version of the published site: a digest of every file it serves, written to version.json by the build.
// An open page compares it with the one online to know it is out of date (decision of 15/11/2026).

export function siteVersion(contents) {
  const hash = createHash('sha256');
  for (const published of Object.keys(contents).sort()) hash.update(published).update('\0').update(contents[published]).update('\0');
  return hash.digest('hex').slice(0, 16);
}
