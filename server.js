// Local server: same pages and same handlers as online, with the accounts in data/local/accounts.db,
// the answers in data/local/progress/<id>.json, and the login links printed in this console (no mail is sent).
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { mkdirSync, readFileSync } from 'node:fs';
import { join, extname, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { apiRoutes } from './lib/handlers.js';
import { accountsRepo } from './lib/accounts.js';
import { d1FromSqlite, applyMigrations } from './lib/d1-sqlite.js';
import { consoleMailer } from './lib/mail.js';
import { fileStorage } from './lib/storage.js';
import { SITE_FILES } from './scripts/site-files.mjs';
import { builtStorybookFiles, builtWebFiles } from './scripts/web-files.mjs';
import { SITE_HEADERS, STORYBOOK_HEADERS } from './scripts/site-headers.mjs';

const root = dirname(fileURLToPath(import.meta.url));
const PORT = Number(process.env.PORT) || 4321;
const localDir = process.env.FLUO_LOCAL_DIR || join(root, 'data', 'local'); // the verify script gives a throwaway folder
const progressDir = join(localDir, 'progress');
mkdirSync(progressDir, { recursive: true });

const db = d1FromSqlite(join(localDir, 'accounts.db'));
await applyMigrations(db, join(root, 'migrations'));

const routes = apiRoutes({
  accounts: accountsRepo(db),
  storageFor: (id) => fileStorage(join(progressDir, `${id}.json`)),
  mailer: consoleMailer(),
  loginUrl: (req, token) => `${new URL(req.url).origin}/#/connexion/${token}`,
});

const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.json': 'application/json; charset=utf-8', '.png': 'image/png', '.svg': 'image/svg+xml', '.woff2': 'font/woff2', '.txt': 'text/plain; charset=utf-8' };
// Only the files of the published site leave the server.
const STATIC = Object.fromEntries(Object.entries(SITE_FILES).map(([published, source]) => [`/${published}`, source]));
// What a build makes (npm run build:web, which npm start does first, and npm run build:storybook) is read once, here: the
// next build renames these files, and a page would ask for one that is gone. Restart the server to see that build.
const readBuilt = (files) => Object.fromEntries(Object.entries(files).map(([published, source]) => [`/${published}`, readFileSync(join(root, source))]));
const BUILT = readBuilt(builtWebFiles());
const STORYBOOK = readBuilt(builtStorybookFiles());

async function toRequest(req) {
  let body = '';
  for await (const chunk of req) body += chunk;
  return new Request(`http://localhost:${PORT}${req.url}`, {
    method: req.method,
    headers: req.headers,
    body: ['GET', 'HEAD'].includes(req.method) ? undefined : body,
  });
}

async function send(res, response) {
  res.writeHead(response.status, Object.fromEntries(response.headers));
  res.end(Buffer.from(await response.arrayBuffer()));
}

createServer(async (req, res) => {
  const path = new URL(req.url, 'http://localhost').pathname;
  try {
    const handler = routes[path]?.[req.method];
    if (handler) return send(res, await handler(await toRequest(req)));
    const page = path.endsWith('/') ? `${path}index.html` : path;
    const file = STATIC[page];
    const content = BUILT[page] ?? STORYBOOK[page] ?? (file && (await readFile(join(root, file)))); // a missing file answers 500, not a crash
    if (content && req.method === 'GET') {
      res.writeHead(200, { ...(STORYBOOK[page] ? STORYBOOK_HEADERS : SITE_HEADERS), 'Content-Type': TYPES[extname(page)], 'Cache-Control': 'no-store' });
      return res.end(content);
    }
    res.writeHead(404).end('Not found');
  } catch (error) {
    res.writeHead(500).end(error.message);
  }
}).listen(PORT, () => console.log(`Vocabulaire : http://localhost:${PORT}`));
