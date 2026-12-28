import { demoProgress, isDemo } from '../../../lib/demo.js';
import { handOverVisitorAnswers, progressStore, whoAmI } from '../../../lib/store.js';
import { LISTS } from '../../../lib/vocab.js';
import type { Library, ListId, Progress, Store, Word } from './types';

// What the app needs before its first screen: the lists, the answers, and where they are kept.

const LIST_FILES: Record<ListId, string> = { nation: '/data/words.json', subtitles: '/data/subtitles-words.json' };
const EMPTY_LIBRARY: Library = { families: [], acts: [], situations: [], phrases: [] };

const json = async <T,>(file: string): Promise<T> => (await fetch(file)).json() as Promise<T>;

// Without the phrase file, the words still load.
async function fetchLibrary() {
  try {
    const response = await fetch('/data/phrases.json');
    const library = response.ok ? ((await response.json()) as Library) : EMPTY_LIBRARY;
    return (Object.keys(EMPTY_LIBRARY) as (keyof Library)[]).every((key) => Array.isArray(library[key])) ? library : EMPTY_LIBRARY;
  } catch {
    return EMPTY_LIBRARY;
  }
}

const fetchLabels = () => json<object>('/data/phrases-en.json').catch(() => null);

export interface AppData {
  store: Store;
  progress: Progress;
  /** The account signed in; null for a visitor or the demo. */
  account: { id: string; email: string } | null;
  words: Record<ListId, Word[]>;
  library: Library;
  labels: object | null;
}

export async function loadApp(search = location.search): Promise<AppData> {
  const [library, labels, nation, subtitles] = await Promise.all([fetchLibrary(), fetchLabels(), json<Word[]>(LIST_FILES.nation), json<Word[]>(LIST_FILES.subtitles)]);
  const words = { nation, subtitles };
  const call = (input: RequestInfo | URL, init?: RequestInit) => fetch(input, init);
  const makeStore = (mode: Store['mode'], accountId?: string) =>
    progressStore({
      mode,
      accountId,
      fetch: call,
      storage: localStorage,
      makeDemo: () => demoProgress(Object.fromEntries((LISTS as ListId[]).map((list) => [list, words[list]])), library),
    }) as Store;

  let account: AppData['account'] = null;
  let store: Store;
  if (isDemo(search)) store = makeStore('demo');
  else {
    const me = await whoAmI(call);
    // A server that does not answer is not "signed out": opening as a visitor over an account would hide its answers.
    if (me.status === 'unreachable') throw new Error('');
    if (me.status === 'in' && me.id && me.email) {
      // The answers given before signing in are handed to the account first; when that fails they wait here.
      await handOverVisitorAnswers({ fetch: call, storage: localStorage, accountId: me.id });
      account = { id: me.id, email: me.email };
      store = makeStore('account', me.id);
    } else store = makeStore('visitor');
  }
  let loaded = await store.load();
  if (loaded.status === 'signed-out') {
    account = null;
    store = makeStore('visitor');
    loaded = await store.load();
  }
  if (loaded.status !== 'ok') throw new Error(loaded.status === 'error' ? loaded.message : '');
  return { store, account, progress: loaded.progress, words, library, labels };
}
