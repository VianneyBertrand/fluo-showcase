// Builds data/words.json from Paul Nation's BNC/COCA headword lists (data/source/*.txt).
// Source: https://www.wgtn.ac.nz/lals/resources/paul-nations-resources/vocabulary-lists
// Each source file is one 1000-word band, alphabetical inside the band (no rank within a band).
import { readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const sourceDir = join(root, 'data', 'source');

// The 10th 1000 file holds a truncated UTF-8 entry "F\xC3" between FRUITION and GAMUT: it is FÊTE.
const FIXES = { 'FÃ': 'fête' };

const words = [];
for (const file of readdirSync(sourceDir).filter((f) => f.endsWith('.txt'))) {
  const band = Number(file.match(/(\d+)(st|nd|rd|th) 1000/)[1]);
  const lines = readFileSync(join(sourceDir, file), 'latin1').split(/\r?\n/).filter(Boolean);
  for (const line of lines) {
    const word = FIXES[line] ?? line.toLowerCase();
    if (!/^[a-zê]+$/.test(word)) throw new Error(`Unexpected headword "${line}" in ${file}`);
    words.push({ word, band });
  }
}
words.sort((a, b) => a.band - b.band || a.word.localeCompare(b.word));

writeFileSync(join(root, 'data', 'words.json'), JSON.stringify(words) + '\n');
console.log(`${words.length} words in ${new Set(words.map((w) => w.band)).size} bands`);
