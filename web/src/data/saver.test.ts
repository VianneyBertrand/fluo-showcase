import { afterEach, beforeEach, expect, test, vi } from 'vitest';
import { answered, nothing as progress } from '@/fixtures/app';
import { createSaver } from './saver';
import type { Store } from './types';

beforeEach(() => vi.useFakeTimers());
afterEach(() => vi.useRealTimers());


function setup(results: Awaited<ReturnType<Store['save']>>[] = [], mode: Store['mode'] = 'account') {
  const save = vi.fn<Store['save']>(async () => results.shift() ?? { ok: true });
  const onSessionChanged = vi.fn();
  const saver = createSaver({ store: { mode, demo: mode === 'demo', load: vi.fn(), save }, progress, onSessionChanged });
  return { saver, save, onSessionChanged };
}

test('touches made close together are saved once, two seconds after the last one', async () => {
  const { saver, save } = setup();
  saver.change(answered('a'));
  await vi.advanceTimersByTimeAsync(1500);
  saver.change(answered('b'));
  await vi.advanceTimersByTimeAsync(1999);
  expect(save).not.toHaveBeenCalled();
  await vi.advanceTimersByTimeAsync(1);
  expect(save).toHaveBeenCalledTimes(1);
  expect(save).toHaveBeenCalledWith(answered('b'));
  expect(saver.getSnapshot().saveState).toBe('saved');
});

test('a save that fails keeps the answers for the next try, and is told', async () => {
  const { saver, save } = setup([{ ok: false, status: 500 }]);
  saver.change(answered('a'));
  await saver.flush();
  expect(saver.getSnapshot()).toMatchObject({ saveState: 'failed', failures: 1 });
  expect(saver.isDirty()).toBe(true);
  await saver.flush();
  expect(save).toHaveBeenCalledTimes(2);
  expect(saver.isDirty()).toBe(false);
});

test('once the session is gone, the page starts over and saves nothing more', async () => {
  const { saver, save, onSessionChanged } = setup([{ ok: false, status: 401 }]);
  saver.change(answered('a'));
  await saver.flush();
  expect(onSessionChanged).toHaveBeenCalledTimes(1);
  saver.change(answered('b'));
  await vi.advanceTimersByTimeAsync(5000);
  expect(save).toHaveBeenCalledTimes(1);
});

test('a save on its way is waited for before the page is left', async () => {
  let arrive = () => {};
  const { saver, save } = setup();
  save.mockImplementationOnce(() => new Promise((resolve) => (arrive = () => resolve({ ok: true }))));
  saver.change(answered('a'));
  await vi.advanceTimersByTimeAsync(2000);
  let done = false;
  const left = saver.flush().then(() => (done = true));
  await vi.advanceTimersByTimeAsync(0);
  expect(done).toBe(false);
  expect(saver.isDirty()).toBe(true);
  arrive();
  await left;
  expect(saver.isDirty()).toBe(false);
  expect(save).toHaveBeenCalledTimes(1);
});
