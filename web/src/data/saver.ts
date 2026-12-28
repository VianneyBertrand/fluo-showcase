import type { Progress, Store } from './types';

export type SaveState = 'idle' | 'saving' | 'saved' | 'failed';

export interface Snapshot {
  progress: Progress;
  saveState: SaveState;
  /** How many saves failed: each one is told once. */
  failures: number;
}

/**
 * The answers on screen and their saving:
 * single touches are grouped and saved two seconds after the last one, because the free plan counts each write, and the
 * answers not saved are kept for the next try. Components read it with useSyncExternalStore.
 * Source: https://react.dev/reference/react/useSyncExternalStore
 */
export function createSaver({ store, progress, onSessionChanged, delay = 2000 }: { store: Store; progress: Progress; onSessionChanged: () => void; delay?: number }) {
  let snapshot: Snapshot = { progress, saveState: 'idle', failures: 0 };
  const listeners = new Set<() => void>();
  let timer: ReturnType<typeof setTimeout> | undefined;
  let dirty = false;
  // Either way nothing more is saved by this tab.
  let gone = false; // the session changed: the page starts over
  let held = false; // the account is being left: until the server answers
  let sending: Promise<void> | undefined; // the save on its way to the server

  const set = (change: Partial<Snapshot>) => {
    snapshot = { ...snapshot, ...change };
    for (const listener of listeners) listener();
  };

  function leave() {
    gone = true;
    clearTimeout(timer);
    onSessionChanged();
  }

  function saveLater() {
    clearTimeout(timer);
    timer = setTimeout(flush, delay);
  }

  /** Resolves once every answer given so far was sent, or could not be: a save already on its way is waited for. */
  async function flush(): Promise<void> {
    clearTimeout(timer);
    while (sending) await sending;
    if (gone || held || !dirty) return;
    sending = send().finally(() => {
      sending = undefined;
    });
    await sending;
  }

  async function send() {
    dirty = false;
    // The demo keeps its answers in this browser: nothing to announce.
    if (!store.demo) set({ saveState: 'saving' });
    const result = await store.save(snapshot.progress);
    if (result.ok) {
      if (!store.demo) set({ saveState: 'saved' });
      return;
    }
    dirty = true;
    // 401: the session was deleted elsewhere, the store kept the answers for the next login (lib/store.js).
    // 409: another account signed in in this browser. Either way the page starts over.
    if ((result.status === 401 || result.status === 409) && store.mode === 'account') return leave();
    set({ saveState: 'failed', failures: snapshot.failures + 1 });
  }

  return {
    subscribe(listener: () => void) {
      listeners.add(listener);
      return () => {
        listeners.delete(listener);
      };
    },
    getSnapshot: () => snapshot,
    change(next: Progress) {
      // Not shown either: an answer on screen is an answer kept.
      if (gone || held) return;
      dirty = true;
      set({ progress: next });
      saveLater();
    },
    flush,
    leave,
    /** Before leaving the account: saves nothing more, once the save on its way has arrived. False when the session is gone. */
    async hold() {
      held = true;
      clearTimeout(timer);
      while (sending) await sending;
      return !gone;
    },
    /** The account was not left after all: the answers still waiting are saved again. */
    release() {
      held = false;
      if (dirty && !gone) saveLater();
    },
    /** Some answers have not reached the server yet. */
    isDirty: () => dirty || sending !== undefined,
  };
}

export type Saver = ReturnType<typeof createSaver>;
