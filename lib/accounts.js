// Accounts, one-time login links and sessions, on top of a D1-shaped database.
// Tokens are never stored, only their SHA-256 hash. Dates are ISO strings.
import { newToken, hashToken } from './tokens.js';

const LINK_LIFETIME_MS = 15 * 60 * 1000;
const SESSION_LIFETIME_MS = 365 * 24 * 60 * 60 * 1000; // same as the cookie Max-Age
const HOUR_MS = 60 * 60 * 1000;
const DAY_MS = 24 * HOUR_MS;
const RETURN_AFTER_MS = 7 * 24 * 60 * 60 * 1000;

export const normalizeEmail = (email) => String(email).trim().toLowerCase();

export const isEmail = (email) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);

export function accountsRepo(db) {
  const run = (sql, ...args) => db.prepare(sql).bind(...args).run();
  const first = (sql, ...args) => db.prepare(sql).bind(...args).first();

  return {
    // `email` is already normalized by the caller.
    async findOrCreate(email, now) {
      // INSERT OR IGNORE: of two concurrent calls for one new address, only one insert takes effect.
      const id = newToken().slice(0, 16);
      const inserted = await run('INSERT OR IGNORE INTO accounts (id, email, created_at, last_seen_at) VALUES (?, ?, ?, ?)', id, email, now, now);
      const created = inserted.meta.changes > 0;
      if (created) await run('INSERT OR IGNORE INTO signups (account_id, created_at) VALUES (?, ?)', id, now);
      const row = await first('SELECT id FROM accounts WHERE email = ?', email);
      return { id: row.id, email, created };
    },

    async createLink(email, now) {
      const token = newToken();
      const expiresAt = new Date(Date.parse(now) + LINK_LIFETIME_MS).toISOString();
      await run('INSERT INTO login_links (hash, email, expires_at) VALUES (?, ?, ?)', await hashToken(token), email, expiresAt);
      return token;
    },

    // The UPDATE claims the link atomically, so two simultaneous uses cannot both succeed.
    async useLink(token, now) {
      const hash = await hashToken(token);
      const claimed = await run('UPDATE login_links SET used_at = ? WHERE hash = ? AND used_at IS NULL AND expires_at > ?', now, hash, now);
      if (!claimed.meta.changes) return null;
      return (await first('SELECT email FROM login_links WHERE hash = ?', hash)).email;
    },

    async createSession(accountId, now) {
      const token = newToken();
      await run('INSERT INTO sessions (hash, account_id, created_at) VALUES (?, ?, ?)', await hashToken(token), accountId, now);
      return token;
    },

    async accountForSession(token, now) {
      const hash = await hashToken(token);
      const account = await first(
        'SELECT a.id, a.email, a.created_at, s.created_at AS session_at FROM sessions s JOIN accounts a ON a.id = s.account_id WHERE s.hash = ?',
        hash,
      );
      if (!account) return null;
      if (Date.parse(now) - Date.parse(account.session_at) >= SESSION_LIFETIME_MS) {
        await run('DELETE FROM sessions WHERE hash = ?', hash);
        return null;
      }
      await run('UPDATE accounts SET last_seen_at = ? WHERE id = ?', now, account.id);
      if (Date.parse(now) - Date.parse(account.created_at) >= RETURN_AFTER_MS) {
        await run('UPDATE signups SET returned_at = ? WHERE account_id = ? AND returned_at IS NULL', now, account.id);
      }
      return { id: account.id, email: account.email };
    },

    async deleteSession(token) {
      await run('DELETE FROM sessions WHERE hash = ?', await hashToken(token));
    },

    // Erases everything about the account: sessions, pending links, e-mail send log. The signup row stays, it holds no e-mail.
    async deleteAccount(accountId) {
      const account = await first('SELECT email FROM accounts WHERE id = ?', accountId);
      if (account) {
        await run('DELETE FROM login_links WHERE email = ?', account.email);
        await run("DELETE FROM sends WHERE kind = 'email' AND key = ?", account.email);
      }
      await run('DELETE FROM sessions WHERE account_id = ?', accountId);
      await run('DELETE FROM accounts WHERE id = ?', accountId);
    },

    async exists(accountId) {
      return Boolean(await first('SELECT 1 AS found FROM accounts WHERE id = ?', accountId));
    },

    // What the privacy page promises: the address and IP of a request are kept one hour, a link is erased a day after it
    // expired. The per-day counter (kind 'day') holds no personal data; it stays two days.
    async purgeStale(now) {
      const ago = (ms) => new Date(Date.parse(now) - ms).toISOString();
      await run("DELETE FROM sends WHERE kind IN ('email', 'ip') AND at < ?", ago(HOUR_MS));
      await run("DELETE FROM sends WHERE kind = 'day' AND at < ?", ago(2 * DAY_MS));
      await run('DELETE FROM login_links WHERE expires_at < ?', ago(DAY_MS));
    },

    async countSends(kind, key, since) {
      const row = await first('SELECT COUNT(*) AS n FROM sends WHERE kind = ? AND key = ? AND at >= ?', kind, key, since);
      return row.n;
    },

    async logSend(kind, key, now) {
      await run('INSERT INTO sends (kind, key, at) VALUES (?, ?, ?)', kind, key, now);
    },
  };
}
