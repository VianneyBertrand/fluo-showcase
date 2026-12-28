import { ACCOUNT_HEADER, announceSessionChange, clearVisitorAnswers, prepareToLeave } from '../../../lib/store.js';
import type { Saver } from './saver';

// Signing in and leaving an account. The order of the requests matters: the answers go first (session.test.ts).

const JSON_HEADERS = { 'Content-Type': 'application/json' };

const post = (url: string, body?: object) => fetch(url, { method: 'POST', headers: JSON_HEADERS, body: body && JSON.stringify(body) }).catch(() => null);

export type LinkAnswer = 'sent' | 'invalid' | 'too-many' | 'unreachable';

/** Asks for a sign-in link by e-mail. The answer is the same whether or not the address has an account. */
export async function askForLink(email: string, lang: string): Promise<LinkAnswer> {
  const response = await post('/api/auth/link', { email, lang });
  if (response?.ok) return 'sent';
  if (response?.status === 429) return 'too-many';
  return response?.status === 400 ? 'invalid' : 'unreachable';
}

/** The page starts over at an address without the token of the link, nor the screen of an account that is gone. */
function startOver(hash = '') {
  history.replaceState(null, '', location.pathname + location.search + hash);
  location.reload();
}

/** Uses the link received by e-mail. Signed in, the page starts over as the account. */
export async function openSession(token: string): Promise<'open' | 'expired' | 'unreachable'> {
  const response = await post('/api/auth/session', { token });
  if (response?.status !== 204) return response?.status === 401 ? 'expired' : 'unreachable';
  announceSessionChange(localStorage);
  startOver();
  return 'open';
}

export type LeaveProblem = 'unreachable' | 'answers-lost';

/**
 * Signs out, or deletes the account, then starts over as a visitor with no answers: an account's answers are never kept
 * in the browser. A server that does not answer changes nothing. Returns what the reader must be told, if anything.
 */
export async function leaveAccount({ saver, accountId, deleting }: { saver: Saver; accountId: string; deleting: boolean }): Promise<LeaveProblem | undefined> {
  // Signing out: the answers still waiting must reach the account before its session ends.
  if (!deleting) {
    await saver.flush();
    if (saver.isDirty()) return undefined; // the save that failed was told by itself
  }
  // From here this tab saves nothing: a save must not outlive the account.
  // A session already gone, or another account's, is not this tab's to end: the page is starting over.
  if (!(await saver.hold())) return undefined;
  const handedOver = await prepareToLeave({ fetch: (input: RequestInfo | URL, init?: RequestInit) => fetch(input, init), storage: localStorage, accountId, deleting });
  const response = deleting ? await fetch('/api/account', { method: 'DELETE', headers: { ...JSON_HEADERS, [ACCOUNT_HEADER]: accountId } }).catch(() => null) : await post('/api/auth/logout');
  if (response?.status === 401 || response?.status === 409) {
    saver.leave();
    return undefined;
  }
  if (!response?.ok) {
    saver.release();
    return 'unreachable';
  }
  clearVisitorAnswers(localStorage);
  announceSessionChange(localStorage);
  if (handedOver !== 'failed') {
    startOver('#/');
    return undefined;
  }
  // The time to read that some answers were not sent.
  setTimeout(() => startOver('#/'), 3000);
  return 'answers-lost';
}
