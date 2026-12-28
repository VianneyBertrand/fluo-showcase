// Where the answers are kept, by mode:
// - demo: made-up answers, in this browser only (DEMO_KEY);
// - visitor: the answers of someone without an account, in this browser only (VISITOR_KEY);
// - account: on the server, behind the session cookie. Never written in the browser.
// demo and visitor never call the server. fetch and storage are given, so that the tests can check what each
// store touches.
import { LISTS, emptyProgress, isValidProgress, migrateProgress } from './vocab.js';
import { mergeProgress, unsentAnswers } from './merge.js';

export const DEMO_KEY = 'fluo-demo-progress';
export const VISITOR_KEY = 'fluo-visitor-progress';
// Written after each sign-in, sign-out or deletion: the other tabs of this browser hear it (storage event) and reload.
export const SESSION_CHANGED_KEY = 'fluo-session-changed';
export const ACCOUNT_HEADER = 'X-Fluo-Account';

const putProgress = (fetch, progress, accountId) =>
  fetch('/api/progress', {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json', [ACCOUNT_HEADER]: accountId },
    body: JSON.stringify(progress),
  }).catch(() => null);

// The valid answers kept under a key, or null.
function readStored(storage, key) {
  try {
    const saved = JSON.parse(storage.getItem(key));
    return isValidProgress(saved) ? saved : null;
  } catch {
    return null;
  }
}

// A store that keeps the answers in this browser under one key; `fallback` gives the answers when none are valid.
function browserStore(mode, storage, key, fallback) {
  return {
    mode,
    demo: mode === 'demo',
    async load() {
      return { status: 'ok', progress: readStored(storage, key) ?? fallback() };
    },
    async save(progress) {
      try {
        storage.setItem(key, JSON.stringify(progress));
      } catch {}
      return { ok: true };
    },
    reset() {
      try {
        storage.removeItem(key);
      } catch {}
    },
  };
}

// load() → { status: 'ok', progress } | { status: 'signed-out' } | { status: 'error', message };
// save(progress) → { ok: true } | { ok: false, status }.
// An account store knows `accountId`, the account the tab started as, and sends it with every save: the server refuses
// (409) a save whose session is another account's. It also remembers the answers as the server last acknowledged them
// (loaded or saved), to know which answers a refused save leaves unsent.
export function progressStore({ mode, accountId, fetch, storage, makeDemo }) {
  if (mode === 'demo') return browserStore('demo', storage, DEMO_KEY, makeDemo);
  if (mode === 'visitor') return browserStore('visitor', storage, VISITOR_KEY, emptyProgress);
  let acknowledged = null;
  return {
    mode: 'account',
    demo: false,
    async load() {
      const res = await fetch('/api/progress').catch(() => null);
      if (!res) return { status: 'error', message: '' };
      if (res.status === 401) return { status: 'signed-out' };
      if (!res.ok) return { status: 'error', message: (await res.json().catch(() => ({}))).error ?? '' };
      const progress = migrateProgress(await res.json());
      acknowledged = structuredClone(progress);
      return { status: 'ok', progress };
    },
    async save(progress) {
      const res = await putProgress(fetch, progress, accountId);
      if (res?.ok) {
        acknowledged = structuredClone(progress);
        return { ok: true };
      }
      // The session is gone: only the answers the server never acknowledged go back to this browser (the next login
      // hands them over). On 409 (another account is signed in) nothing is kept: those answers are not this person's.
      if (res?.status === 401) keepAsVisitorAnswers({ storage, progress: unsentAnswers(acknowledged, progress) });
      return { ok: false, status: res?.status ?? 0 };
    },
    reset() {},
  };
}

// After login: sends the visitor's answers to the account (the server merges them), and clears them from this
// browser only once the server took them. → 'none' (nothing valid to send) | 'sent' | 'failed' (answers kept).
export async function handOverVisitorAnswers({ fetch, storage, accountId }) {
  const progress = readStored(storage, VISITOR_KEY);
  if (!progress) return 'none';
  const res = await putProgress(fetch, progress, accountId);
  if (!res?.ok) return 'failed';
  clearVisitorAnswers(storage);
  return 'sent';
}

export function clearVisitorAnswers(storage) {
  try {
    storage.removeItem(VISITOR_KEY);
  } catch {}
}

// Before leaving an account (sign out or delete it): signing out sends the visitor answers waiting here to the
// account, while the session is still valid; deleting sends nothing. Nothing is cleared here: the caller clears them
// (clearVisitorAnswers) once the server ended the session, so the next person on the device starts from zero.
// → 'deleted' | 'none' | 'sent' | 'failed'.
export async function prepareToLeave({ fetch, storage, accountId, deleting }) {
  if (deleting) return 'deleted';
  return handOverVisitorAnswers({ fetch, storage, accountId });
}

// A word, a phrase, or a level test, even one only started.
export const hasAnswers = (progress) =>
  [...LISTS.map((list) => progress.lists[list]), progress.phrases].some((sheet) => Object.keys(sheet.words).length)
    || Object.keys(progress.levels ?? {}).length > 0 || Object.keys(progress.levelRuns ?? {}).length > 0;

// A save refused because the session is gone: the answers go back to this browser, merged with the ones already
// waiting there, and the next login hands them over. With no answer to keep, nothing is written.
export function keepAsVisitorAnswers({ storage, progress }) {
  if (!hasAnswers(progress)) return;
  const waiting = readStored(storage, VISITOR_KEY);
  const merged = waiting ? mergeProgress(waiting, progress) : progress;
  try {
    storage.setItem(VISITOR_KEY, JSON.stringify(merged));
  } catch {}
}

// Who is signed in: { status: 'in', id, email }, { status: 'out' } (the server says no session), or
// { status: 'unreachable' } (network error, server failure, unreadable answer): that is not "signed out".
export async function whoAmI(fetch) {
  const res = await fetch('/api/me').catch(() => null);
  if (!res) return { status: 'unreachable' };
  if (res.status === 401) return { status: 'out' };
  if (!res.ok) return { status: 'unreachable' };
  const me = await res.json().catch(() => null);
  return me?.id && me?.email ? { status: 'in', id: me.id, email: me.email } : { status: 'unreachable' };
}

// The other tabs of this browser must follow a change of session: this key's value changes each time.
export function announceSessionChange(storage, at = Date.now()) {
  try {
    storage.setItem(SESSION_CHANGED_KEY, String(at));
  } catch {}
}
export const isSessionChange = (event) => event?.key === SESSION_CHANGED_KEY;
