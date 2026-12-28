// Starts Fluo on a free port with a throwaway folder: no real account, no real answer, no mail sent.
import { spawn } from 'node:child_process';
import { mkdtemp, rm } from 'node:fs/promises';
import { createServer } from 'node:net';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('../..', import.meta.url));

const freePort = () => new Promise((resolve, reject) => {
  const probe = createServer().once('error', reject).listen(0, () => {
    const { port } = probe.address();
    probe.close(() => resolve(port));
  });
});

// → { base, dir, log() (what the server printed, the login links included), stop() }
export async function startFluo() {
  const dir = await mkdtemp(join(tmpdir(), 'fluo-data-'));
  const port = await freePort();
  const server = spawn(process.execPath, ['server.js'], { cwd: root, env: { ...process.env, PORT: String(port), FLUO_LOCAL_DIR: dir } });
  process.once('exit', () => server.kill()); // even when the script stops on an error, no server is left running
  let printed = '';
  for (const stream of [server.stdout, server.stderr]) stream.on('data', (chunk) => (printed += chunk));
  const base = `http://localhost:${port}`;
  const stop = async () => {
    server.kill();
    await rm(dir, { recursive: true, force: true });
  };
  for (let tries = 0; !(await fetch(base).catch(() => null))?.ok; tries += 1) {
    if (tries > 100 || server.exitCode !== null) {
      await stop();
      throw new Error(`the server did not start: ${printed}`);
    }
    await new Promise((resolve) => setTimeout(resolve, 100));
  }
  return { base, dir, log: () => printed, stop };
}

export const launchOptions = process.env.CHROME_PATH ? { executablePath: process.env.CHROME_PATH } : {};
export const PHONE = { viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true };
export const COMPUTER = { viewport: { width: 1440, height: 900 } };

// Lists what goes wrong in a page: script errors, missing files, a call to anyone else.
export function watch(page, base, { mayCall = true } = {}) {
  const problems = [];
  page.on('pageerror', (error) => problems.push(`script error: ${error.message}`));
  page.on('console', (message) => {
    if (message.type() === 'error' && !message.text().startsWith('Failed to load resource')) problems.push(`console: ${message.text()}`);
  });
  page.on('request', (request) => {
    const url = request.url();
    if (url.startsWith('data:')) return;
    if (!url.startsWith(base)) problems.push(`calls another site: ${url}`);
    else if (!mayCall && new URL(url).pathname.startsWith('/api/')) problems.push(`the demo calls the server: ${url}`);
  });
  page.on('response', (response) => {
    const { pathname } = new URL(response.url());
    // Signed out, /api/me answers 401; version.json only exists once built.
    const expected = (pathname === '/api/me' && response.status() === 401) || pathname === '/version.json';
    if (response.status() >= 400 && !expected) problems.push(`${response.status()}: ${response.url()}`);
  });
  return { problems };
}
