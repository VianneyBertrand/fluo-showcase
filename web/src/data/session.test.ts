import { afterEach, beforeEach, expect, test, vi } from 'vitest';
import { SESSION_CHANGED_KEY, VISITOR_KEY } from '../../../lib/store.js';
import { answered, nothing as progress } from '@/fixtures/app';
import { createSaver } from './saver';
import { askForLink, leaveAccount, openSession } from './session';
import type { Store } from './types';

// Signing in and out moves real answers: each way it can go wrong is named here.

/** What the server receives, in order; `answers` gives a status by request, 204 by default. */
let requests: string[];
function server(answers: Record<string, number> = {}, meanwhile = () => {}) {
  requests = [];
  vi.stubGlobal('fetch', async (url: string, init: RequestInit = {}) => {
    const request = `${init.method} ${url}`;
    requests.push(request);
    meanwhile();
    if (answers[request] === 0) throw new TypeError('no network');
    return new Response(null, { status: answers[request] ?? 204 });
  });
}

const reload = vi.fn();
beforeEach(() => {
  vi.useFakeTimers();
  reload.mockReset();
  vi.stubGlobal('location', { pathname: '/', search: '', reload });
  localStorage.clear();
  server();
});
afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

function account(save: Store['save'] = async () => ({ ok: true })) {
  const saved = vi.fn(save);
  const onSessionChanged = vi.fn();
  const saver = createSaver({ store: { mode: 'account', demo: false, load: vi.fn(), save: saved }, progress, onSessionChanged });
  return { saver, saved, onSessionChanged };
}

test('signing out sends the answers still waiting, then ends the session', async () => {
  const { saver, saved } = account(async () => {
    requests.push('save');
    return { ok: true };
  });
  saver.change(answered('a'));
  await leaveAccount({ saver, accountId: 'ada', deleting: false });
  expect(requests).toEqual(['save', 'POST /api/auth/logout']);
  expect(saved).toHaveBeenCalledWith(answered('a'));
  expect(localStorage.getItem(SESSION_CHANGED_KEY)).toBeTruthy();
  expect(reload).toHaveBeenCalledTimes(1);
});

test('answers the server does not take keep the session open', async () => {
  const { saver } = account(async () => ({ ok: false, status: 500 }));
  saver.change(answered('a'));
  await leaveAccount({ saver, accountId: 'ada', deleting: false });
  expect(requests).toEqual([]);
  expect(saver.isDirty()).toBe(true);
  expect(reload).not.toHaveBeenCalled();
});

test('a server that does not answer changes nothing, and the next answers are saved', async () => {
  const { saver, saved } = account();
  // Not taken while the account is being left, so not shown as kept.
  server({ 'POST /api/auth/logout': 0 }, () => saver.change(answered('a')));
  localStorage.setItem(VISITOR_KEY, 'not read');
  expect(await leaveAccount({ saver, accountId: 'ada', deleting: false })).toBe('unreachable');
  expect(localStorage.getItem(VISITOR_KEY)).toBe('not read');
  expect(saver.getSnapshot().progress).toBe(progress);
  saver.change(answered('b'));
  await vi.advanceTimersByTimeAsync(2000);
  expect(saved).toHaveBeenLastCalledWith(answered('b'));
  expect(reload).not.toHaveBeenCalled();
});

test('the answers of a visitor waiting here go to the account before it is left', async () => {
  localStorage.setItem(VISITOR_KEY, JSON.stringify(answered('a')));
  await leaveAccount({ saver: account().saver, accountId: 'ada', deleting: false });
  expect(requests).toEqual(['PUT /api/progress', 'POST /api/auth/logout']);
  expect(localStorage.getItem(VISITOR_KEY)).toBeNull();
});

test('visitor answers that could not be sent are told before the page starts over', async () => {
  localStorage.setItem(VISITOR_KEY, JSON.stringify(answered('a')));
  server({ 'PUT /api/progress': 500 });
  expect(await leaveAccount({ saver: account().saver, accountId: 'ada', deleting: false })).toBe('answers-lost');
  expect(reload).not.toHaveBeenCalled();
  await vi.advanceTimersByTimeAsync(3000);
  expect(reload).toHaveBeenCalledTimes(1);
});

test('deleting waits for the save on its way, sends nothing more and leaves nothing here', async () => {
  let arrive = () => {};
  const { saver, saved } = account(() => new Promise((resolve) => (arrive = () => resolve({ ok: true }))));
  localStorage.setItem(VISITOR_KEY, JSON.stringify(answered('a')));
  saver.change(answered('a'));
  void saver.flush();
  const leaving = leaveAccount({ saver, accountId: 'ada', deleting: true });
  saver.change(answered('b'));
  await vi.advanceTimersByTimeAsync(5000);
  expect(requests).toEqual([]);
  arrive();
  await leaving;
  await vi.advanceTimersByTimeAsync(5000);
  expect(requests).toEqual(['DELETE /api/account']);
  expect(saved).toHaveBeenCalledTimes(1);
  expect(localStorage.getItem(VISITOR_KEY)).toBeNull();
});

test('a session that turned out to be gone, or another account\'s, is not deleted: the page starts over', async () => {
  for (const status of [401, 409]) {
    const { saver, onSessionChanged } = account(async () => ({ ok: false, status }));
    saver.change(answered('a'));
    void saver.flush();
    expect(await leaveAccount({ saver, accountId: 'ada', deleting: true })).toBeUndefined();
    expect(requests).toEqual([]);
    expect(onSessionChanged).toHaveBeenCalledTimes(1);
    saver.release();
    await saver.flush();
    expect(saver.isDirty()).toBe(true);
  }
  server({ 'DELETE /api/account': 409 });
  const { saver, onSessionChanged } = account();
  expect(await leaveAccount({ saver, accountId: 'ada', deleting: true })).toBeUndefined();
  expect(onSessionChanged).toHaveBeenCalledTimes(1);
});

test('a link opens a session once; used or too old, it says so', async () => {
  expect(await openSession('abc')).toBe('open');
  expect(localStorage.getItem(SESSION_CHANGED_KEY)).toBeTruthy();
  expect(reload).toHaveBeenCalledTimes(1);
  server({ 'POST /api/auth/session': 401 });
  expect(await openSession('abc')).toBe('expired');
  server({ 'POST /api/auth/session': 503 });
  expect(await openSession('abc')).toBe('unreachable');
  expect(reload).toHaveBeenCalledTimes(1);
});

test('asking for a link says what the server answered', async () => {
  const said = async (status: number) => {
    server({ 'POST /api/auth/link': status });
    return askForLink('ada@example.com', 'fr');
  };
  expect(await said(202)).toBe('sent');
  expect(await said(400)).toBe('invalid');
  expect(await said(429)).toBe('too-many');
  expect(await said(502)).toBe('unreachable');
  expect(await said(0)).toBe('unreachable');
});
