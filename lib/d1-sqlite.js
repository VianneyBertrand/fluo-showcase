// Node stand-in for Cloudflare D1, used by tests and local scripts. Never imported by the Worker.
// Mimics only the D1 surface that lib/accounts.js uses.
import { DatabaseSync } from 'node:sqlite';
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';

function statement(sqlite, sql, args = []) {
  return {
    bind: (...values) => statement(sqlite, sql, values),
    first: async () => sqlite.prepare(sql).get(...args) ?? null,
    all: async () => ({ results: sqlite.prepare(sql).all(...args) }),
    run: async () => {
      const { changes } = sqlite.prepare(sql).run(...args);
      return { success: true, meta: { changes: Number(changes) } };
    },
  };
}

export function d1FromSqlite(path = ':memory:') {
  const sqlite = new DatabaseSync(path);
  return {
    prepare: (sql) => statement(sqlite, sql),
    exec: async (sql) => { sqlite.exec(sql); },
  };
}

// Runs the .sql files of `dir` in name order, once each: applied names are kept in _migrations, so it can run at every start.
export async function applyMigrations(db, dir = 'migrations') {
  await db.exec('CREATE TABLE IF NOT EXISTS _migrations (name TEXT PRIMARY KEY)');
  const { results } = await db.prepare('SELECT name FROM _migrations').all();
  const done = new Set(results.map((r) => r.name));
  for (const file of readdirSync(dir).filter((f) => f.endsWith('.sql')).sort()) {
    if (done.has(file)) continue;
    await db.exec(readFileSync(join(dir, file), 'utf8'));
    await db.prepare('INSERT INTO _migrations (name) VALUES (?)').bind(file).run();
  }
}
