// Copies the answers between the owner's online account (R2, users/<id>/progress.json, id read from data/owner.json,
// written by npm run migrate-owner) and data/progress.json, through Wrangler (logged-in account).
//   npm run pull  -> online to local (online is the reference)
//   npm run push  -> local to online; refuses if answers are already online (--force to replace them)
import { execFileSync } from 'node:child_process';
import { mkdtempSync, readFileSync, writeFileSync, rmSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { tmpdir } from 'node:os';
import { fileURLToPath } from 'node:url';
import { fileStorage } from '../lib/storage.js';
import { accountKey } from '../lib/r2-storage.js';
import { isValidProgress, migrateProgress } from '../lib/vocab.js';
import { countAnswers } from './answer-count.mjs';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const BUCKET = 'english-lessons-progress'; // same as r2_buckets in wrangler.jsonc
const local = fileStorage(join(root, 'data', 'progress.json'));
const direction = process.argv[2];

let ownerId;
try {
  ownerId = JSON.parse(readFileSync(join(root, 'data', 'owner.json'), 'utf8')).id;
} catch {
  throw new Error('data/owner.json manque. Lance d\'abord npm run migrate-owner');
}
const KEY = accountKey(ownerId);

const wrangler = (...args) =>
  execFileSync('npx', ['wrangler', 'r2', 'object', ...args, '--remote'], { cwd: root, stdio: ['ignore', 'pipe', 'pipe'] });

const online = {
  read() {
    const dir = mkdtempSync(join(tmpdir(), 'progress-'));
    try {
      wrangler('get', `${BUCKET}/${KEY}`, '--file', join(dir, 'progress.json'));
      return JSON.parse(readFileSync(join(dir, 'progress.json'), 'utf8'));
    } catch (error) {
      if (/not found|does not exist|NoSuchKey/i.test(String(error.stderr ?? error.message))) return null;
      throw error;
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  },
  write(progress) {
    const dir = mkdtempSync(join(tmpdir(), 'progress-'));
    try {
      writeFileSync(join(dir, 'progress.json'), JSON.stringify(progress));
      wrangler('put', `${BUCKET}/${KEY}`, '--file', join(dir, 'progress.json'), '--content-type', 'application/json');
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  },
};

const count = countAnswers;

if (direction === 'pull') {
  const stored = online.read();
  if (!stored) throw new Error('Aucune réponse en ligne.');
  const progress = migrateProgress(stored);
  await local.write(progress);
  console.log(`${count(progress)} réponses (mots et phrases) copiées dans data/progress.json`);
} else if (direction === 'push') {
  const progress = migrateProgress(await local.read());
  if (!isValidProgress(progress)) throw new Error('data/progress.json absent ou mal formé.');
  const existing = online.read();
  if (count(existing) > 0 && !process.argv.includes('--force')) {
    throw new Error(`Il y a déjà ${count(existing)} réponses (mots et phrases) en ligne. Ajoute --force pour les remplacer.`);
  }
  online.write(progress);
  console.log(`${count(progress)} réponses (mots et phrases) envoyées en ligne`);
} else {
  throw new Error('Usage : sync-progress.mjs pull|push');
}
