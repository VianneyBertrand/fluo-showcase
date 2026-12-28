// The API shared by the local server (file storage) and the Cloudflare Worker (R2 storage):
// login by e-mail link, sessions, and the answers of each account.
import { migrateProgress, isValidProgress, lacksOnlyPhraseSheet } from './vocab.js';
import { mergeProgress } from './merge.js';
import { normalizeEmail, isEmail } from './accounts.js';
import { loginMail } from './mail.js';
import { readCookie, sessionCookie, clearedSessionCookie, SESSION_COOKIE } from './auth.js';

const HOUR_MS = 60 * 60 * 1000;
const MAX_LINKS_PER_EMAIL = 3;
const MAX_LINKS_PER_IP = 10;
const MAX_LINKS_PER_DAY = 90; // under Resend's free plan (100 mails a day)
const MAX_PROGRESS_BYTES = 2 * 1024 * 1024;
const ACCOUNT_HEADER = 'X-Fluo-Account';

const json = (status, body, headers = {}) =>
  new Response(body === null ? null : JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store', ...headers },
  });

const isSecure = (request) => new URL(request.url).protocol === 'https:';
const readBody = (request) => request.json().catch(() => undefined);

export function apiRoutes({ accounts, storageFor, mailer, now = () => new Date().toISOString(), loginUrl }) {
  // The account of the session cookie, or null. Everything an account route reads or writes is keyed by this id only.
  const accountOf = async (request) => {
    const token = readCookie(request.headers.get('cookie'), SESSION_COOKIE);
    return token ? accounts.accountForSession(token, now()) : null;
  };
  const refused = (headers) => json(401, { error: 'Connexion requise.' }, headers);

  async function requestLink(request) {
    if (!mailer) return json(500, { error: 'Envoi des mails non configuré sur le serveur (RESEND_API_KEY).' });
    const body = await readBody(request);
    if (!body || typeof body.email !== 'string') return json(400, { error: 'Adresse e-mail invalide.' });
    const email = normalizeEmail(body.email);
    if (!isEmail(email)) return json(400, { error: 'Adresse e-mail invalide.' });
    const lang = body.lang === 'fr' ? 'fr' : 'en';

    // Limits are checked before anything is created or sent.
    const at = now();
    await accounts.purgeStale(at);
    const since = new Date(Date.parse(at) - HOUR_MS).toISOString();
    const day = at.slice(0, 10); // the UTC day
    const ip = request.headers.get('CF-Connecting-IP');
    if ((await accounts.countSends('email', email, since)) >= MAX_LINKS_PER_EMAIL
      || (ip && (await accounts.countSends('ip', ip, since)) >= MAX_LINKS_PER_IP)
      || (await accounts.countSends('day', day, `${day}T00:00:00.000Z`)) >= MAX_LINKS_PER_DAY) {
      return json(429, { error: 'Trop de demandes. Réessaie dans une heure.' });
    }
    await accounts.logSend('email', email, at);
    if (ip) await accounts.logSend('ip', ip, at);
    await accounts.logSend('day', day, at);

    const token = await accounts.createLink(email, at);
    const sent = await mailer.send({ to: email, ...loginMail({ lang, url: loginUrl(request, token) }) });
    if (!sent.ok) {
      console.error(`Mail de connexion non envoyé (${sent.status ?? sent.error ?? 'raison inconnue'}).`);
      return json(502, { error: "Le mail n'a pas pu être envoyé." });
    }
    // Same answer whether or not the address already has an account.
    return json(202, { ok: true });
  }

  async function openSession(request) {
    const body = await readBody(request);
    const token = body && typeof body.token === 'string' ? body.token : null;
    const at = now();
    const email = token ? await accounts.useLink(token, at) : null;
    if (!email) return json(401, { error: 'Lien invalide ou expiré.' });
    const account = await accounts.findOrCreate(email, at);
    const session = await accounts.createSession(account.id, at);
    // The session this cookie held (if any) is replaced, not left behind.
    const replaced = readCookie(request.headers.get('cookie'), SESSION_COOKIE);
    if (replaced) await accounts.deleteSession(replaced);
    return json(204, null, { 'Set-Cookie': sessionCookie(session, { secure: isSecure(request) }) });
  }

  async function logout(request) {
    const token = readCookie(request.headers.get('cookie'), SESSION_COOKIE);
    if (token) await accounts.deleteSession(token);
    return json(204, null, { 'Set-Cookie': clearedSessionCookie({ secure: isSecure(request) }) });
  }

  async function me(request) {
    const account = await accountOf(request);
    return account ? json(200, { id: account.id, email: account.email }) : refused({ 'Set-Cookie': clearedSessionCookie({ secure: isSecure(request) }) });
  }

  async function readProgress(request) {
    const account = await accountOf(request);
    if (!account) return refused();
    return json(200, migrateProgress(await storageFor(account.id).read()));
  }

  async function writeProgress(request) {
    const account = await accountOf(request);
    if (!account) return refused();
    // The tab says which account it started as: a session that is no longer that account's gets nothing written.
    if (request.headers.get(ACCOUNT_HEADER) !== account.id) return json(409, { error: 'Compte différent.' });
    if (Number(request.headers.get('content-length')) > MAX_PROGRESS_BYTES) return json(413, { error: 'Corps trop gros.' });
    const text = await request.text().catch(() => undefined);
    if (text === undefined) return json(400, { error: 'Corps illisible.' });
    if (new TextEncoder().encode(text).length > MAX_PROGRESS_BYTES) return json(413, { error: 'Corps trop gros.' });
    let progress;
    try {
      progress = JSON.parse(text);
    } catch {
      return json(400, { error: 'Corps illisible.' });
    }
    const storage = storageFor(account.id);
    const stored = migrateProgress(await storage.read());
    // A tab from before the phrases sends no phrase sheet: its words are saved and the phrase answers already
    // stored are kept, never erased (lacksOnlyPhraseSheet in lib/vocab.js). Anything else malformed is refused.
    if (lacksOnlyPhraseSheet(progress)) progress = { ...progress, phrases: stored.phrases };
    else if (!isValidProgress(progress)) return json(400, { error: 'Progression mal formée.' });
    // Merged with what is stored, so two devices never erase each other's answers (lib/merge.js).
    await storage.write(mergeProgress(stored, progress));
    // The account may have been deleted while this save was in flight: nothing of it stays stored.
    if (!(await accounts.exists(account.id))) await storage.remove();
    return json(204, null);
  }

  async function deleteAccount(request) {
    const account = await accountOf(request);
    if (!account) return refused();
    // A tab that says which account it started as never deletes another one, signed in since in the same browser.
    const started = request.headers.get(ACCOUNT_HEADER);
    if (started !== null && started !== account.id) return json(409, { error: 'Compte différent.' });
    // Rows first: from then on no session reaches the answers, and a save in flight removes what it wrote (writeProgress).
    await accounts.deleteAccount(account.id);
    await storageFor(account.id).remove();
    return json(204, null, { 'Set-Cookie': clearedSessionCookie({ secure: isSecure(request) }) });
  }

  // Nothing that changes state is accepted as a plain form post or from another site (CSRF): JSON only, and an Origin,
  // when the browser sends one, must be this site's.
  const guarded = (handler) => (request) => {
    if (request.method === 'GET') return handler(request);
    const sameOrigin = [null, new URL(request.url).origin].includes(request.headers.get('Origin'));
    const isJson = (request.headers.get('Content-Type') ?? '').toLowerCase().startsWith('application/json');
    return isJson && sameOrigin ? handler(request) : json(403, { error: 'Requête refusée.' });
  };
  const routes = {
    '/api/auth/link': { POST: requestLink },
    '/api/auth/session': { POST: openSession },
    '/api/auth/logout': { POST: logout },
    '/api/me': { GET: me },
    '/api/progress': { GET: readProgress, PUT: writeProgress },
    '/api/account': { DELETE: deleteAccount },
  };
  return Object.fromEntries(Object.entries(routes).map(([path, methods]) => [
    path,
    Object.fromEntries(Object.entries(methods).map(([method, handler]) => [method, guarded(handler)])),
  ]));
}
