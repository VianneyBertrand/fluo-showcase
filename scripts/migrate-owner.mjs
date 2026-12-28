// Turns the answers stored at the old shared R2 key (progress.json) into the owner's account.
//   npm run migrate-owner <email>
// Safe to re-run after a failure: the account is looked up by e-mail first (it may already exist, e.g. after a sign-in on the live site),
// inserts are INSERT OR IGNORE, answers are copied to users/<id>/progress.json only if that object is absent or empty,
// and data/owner.json ({ "id": ... }, no e-mail) is written only once both sides hold the same number of answers.
// The old progress.json is never deleted and no existing answers are ever overwritten.
import { execFileSync } from 'node:child_process';
import { existsSync, mkdtempSync, readFileSync, writeFileSync, rmSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { tmpdir } from 'node:os';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { newToken } from '../lib/tokens.js';
import { normalizeEmail, isEmail } from '../lib/accounts.js';
import { PROGRESS_KEY, accountKey } from '../lib/r2-storage.js';
import { countAnswers } from './answer-count.mjs';

const sqlText = (value) => `'${String(value).replaceAll("'", "''")}'`;

// The two inserts of a new account, e-mail lowercased and every value escaped. `now` is an ISO string.
export const ownerInsertSql = (id, email, now) =>
  `INSERT OR IGNORE INTO accounts (id, email, created_at, last_seen_at) VALUES (${sqlText(id)}, ${sqlText(normalizeEmail(email))}, ${sqlText(now)}, ${sqlText(now)}); ` +
  `INSERT OR IGNORE INTO signups (account_id, created_at) VALUES (${sqlText(id)}, ${sqlText(now)});`;

// What to do, given what is already there. Pure: no I/O.
//   existingId   id of the account already holding this e-mail, or null
//   sourceCount  answers in the old shared progress.json
//   targetCount  answers already at users/<existingId>/progress.json (0 if absent)
//   ownerFileId  id read from data/owner.json, or null
export function migrationPlan({ existingId, sourceCount, targetCount, ownerFileId }) {
  if (ownerFileId && !existingId) return { action: 'refuse', reason: `data/owner.json pointe vers le compte ${ownerFileId}, mais aucun compte n'a cette adresse.` };
  if (ownerFileId && ownerFileId !== existingId) return { action: 'refuse', reason: `data/owner.json pointe vers un autre compte (${ownerFileId}) que celui de cette adresse (${existingId}).` };
  if (targetCount > 0 && targetCount !== sourceCount) {
    return { action: 'refuse', reason: `Le compte ${existingId} a déjà ${targetCount} réponses, l'ancien progress.json en a ${sourceCount} : rien n'est écrasé.` };
  }
  if (targetCount > 0 && ownerFileId) return { action: 'done' };
  // Same count at the target: a previous run copied everything, only the verification and owner.json are left.
  return { action: 'run', createAccount: !existingId, copy: targetCount === 0 };
}

async function main() {
  const root = join(dirname(fileURLToPath(import.meta.url)), '..');
  const ownerFile = join(root, 'data', 'owner.json');
  const BUCKET = 'english-lessons-progress'; // same as r2_buckets in wrangler.jsonc

  const email = normalizeEmail(process.argv[2] ?? '');
  if (!isEmail(email)) throw new Error('Usage : npm run migrate-owner <e-mail>');
  const ownerFileId = existsSync(ownerFile) ? JSON.parse(readFileSync(ownerFile, 'utf8')).id : null;

  const wrangler = (...args) => execFileSync('npx', ['wrangler', ...args], { cwd: root, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] });
  const findId = () => {
    const out = wrangler('d1', 'execute', 'fluo-accounts', '--remote', '--json', '--command', `SELECT id FROM accounts WHERE email = ${sqlText(email)}`);
    return JSON.parse(out).flatMap((statement) => statement.results ?? [])[0]?.id ?? null;
  };
  const dir = mkdtempSync(join(tmpdir(), 'owner-'));
  const getJson = (key, name) => {
    try {
      wrangler('r2', 'object', 'get', `${BUCKET}/${key}`, '--file', join(dir, name), '--remote');
      return JSON.parse(readFileSync(join(dir, name), 'utf8'));
    } catch (error) {
      if (/not found|does not exist|NoSuchKey/i.test(String(error.stderr ?? error.message))) return null;
      throw error;
    }
  };

  let state = 'rien n\'a encore été écrit';
  try {
    const source = getJson(PROGRESS_KEY, 'source.json');
    if (!source) throw new Error('Aucun progress.json à copier dans R2.');
    const sourceCount = countAnswers(source);
    const existingId = findId();
    const targetCount = existingId ? countAnswers(getJson(accountKey(existingId), 'target.json')) : 0;

    const plan = migrationPlan({ existingId, sourceCount, targetCount, ownerFileId });
    if (plan.action === 'refuse') throw new Error(plan.reason);
    if (plan.action === 'done') {
      console.log(`Déjà fait : compte ${existingId}, ${targetCount} réponses des deux côtés.`);
      return;
    }

    let id = existingId ?? newToken().slice(0, 16);
    if (plan.createAccount) {
      wrangler('d1', 'execute', 'fluo-accounts', '--remote', '--command', ownerInsertSql(id, email, new Date().toISOString()));
      id = findId() ?? id; // another insert for this e-mail could have won the race
      state = `le compte ${id} existe, rien n'est encore copié`;
    }
    if (plan.copy) {
      writeFileSync(join(dir, 'copy-source.json'), JSON.stringify(source));
      wrangler('r2', 'object', 'put', `${BUCKET}/${accountKey(id)}`, '--file', join(dir, 'copy-source.json'), '--content-type', 'application/json', '--remote');
      state = `le compte ${id} existe et les réponses sont copiées, mais pas encore vérifiées`;
    }
    const after = countAnswers(getJson(accountKey(id), 'after.json'));
    if (after !== sourceCount) throw new Error(`Réponses différentes : ${sourceCount} avant, ${after} après la copie.`);
    writeFileSync(ownerFile, JSON.stringify({ id }, null, 2) + '\n');
    console.log(`Compte ${id} prêt. ${sourceCount} réponses avant, ${after} après : identique. L'ancien progress.json reste en place. Pense à commiter data/owner.json.`);
  } catch (error) {
    throw new Error(`${error.message}\nÉtat : ${state}. L'ancien progress.json est intact ; relancer la commande est sans risque.`, { cause: error });
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) await main();
