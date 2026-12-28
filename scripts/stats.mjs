// Prints sign-ups and returns per week from the online D1 database (read-only).
import { execFileSync } from 'node:child_process';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { STATS_SQL, formatStats } from '../lib/stats.js';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const out = execFileSync('npx', ['wrangler', 'd1', 'execute', 'fluo-accounts', '--remote', '--json', '--command', STATS_SQL], { cwd: root, encoding: 'utf8' });
let parsed;
try {
  parsed = JSON.parse(out);
} catch {
  throw new Error(`Réponse de Wrangler illisible : ${out.slice(0, 200)}`);
}
const rows = parsed.flatMap((statement) => statement.results ?? []);
console.log(formatStats(rows));
