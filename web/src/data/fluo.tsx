import { createContext, use, useEffect, useMemo, useState, useSyncExternalStore, type ReactNode } from 'react';
import { getLang, setLang } from '../../../lib/i18n.js';
import { withLabels } from '../../../lib/phrases.js';
import { LISTS, bandOrder, nextPageIndex, pagesOf, phraseSheet, setStatus, sheetOf, withPhraseSheet, withSheet } from '../../../lib/vocab.js';
import { listenToBrowser } from './browser-events';
import type { AppData } from './load';
import { remember, remembered } from './preferences';
import { createSaver, type SaveState } from './saver';
import { leaveAccount, type LeaveProblem } from './session';
import type { Answer, LevelResult, Library, ListId, Progress, Sheet, Word } from './types';

export type Lang = 'fr' | 'en';

export interface Fluo {
  lang: Lang;
  setLanguage: (lang: Lang) => void;
  /** The list the gaps belong to, chosen on this device. */
  list: ListId;
  setList: (list: ListId) => void;
  words: Word[];
  sheet: Sheet;
  library: Library;
  phrases: Sheet;
  progress: Progress;
  /** Each list with its words and answers, whichever one is chosen. */
  lists: Record<ListId, Word[]>;
  sheetOfList: (list: ListId) => Sheet;
  /** Keeps the answers of a sheet; `now` saves at once (a validated page) instead of grouping the clicks. */
  saveSheet: (list: ListId, sheet: Sheet, options?: { now?: boolean }) => void;
  savePhrases: (sheet: Sheet, options?: { now?: boolean }) => void;
  /** The pages of a band, and the one open: where the reader left it, else the first with a word to see. */
  bandPages: (list: ListId, band: number) => { pages: string[][]; index: number };
  openPage: (list: ListId, band: number, index: number) => void;
  /** The band whose words are unfolded on Mots: undefined when the reader has not chosen, null when all are folded. */
  unfolded: (list: ListId) => number | null | undefined;
  unfold: (list: ListId, band: number | null) => void;
  /** The answers of a set of a level test, kept while it goes on; its result, saved at once. */
  saveLevelRun: (id: string, answers: Record<string, number>) => void;
  saveLevelResult: (id: string, result: LevelResult) => void;
  setWordStatus: (word: string, status: Answer['status']) => void;
  setPhraseStatus: (id: string, status: Answer['status']) => void;
  account: AppData['account'];
  /** Signs out, or deletes the account. When it could not, `leaveProblem` says why; `count` tells two in a row apart. */
  leave: (options: { deleting: boolean }) => Promise<void>;
  /** `failures`: how many saves had failed by then, to know which of the two is the last thing to tell. */
  leaveProblem: { reason: LeaveProblem; count: number; failures: number } | undefined;
  /** The account is being left: nothing can be answered until the server says so. */
  leaving: boolean;
  demo: boolean;
  visitor: boolean;
  saveState: SaveState;
  failures: number;
}

const FluoContext = createContext<Fluo | null>(null);

// The pages of a band never change: cut once for each list.
const cut = new WeakMap<Word[], Map<number, string[][]>>();
function pagesOfBand(words: Word[], band: number) {
  const bands = cut.get(words) ?? new Map<number, string[][]>();
  cut.set(words, bands);
  const pages = bands.get(band) ?? (pagesOf(bandOrder(words, band)) as string[][]);
  bands.set(band, pages);
  return pages;
}

export function useFluo() {
  const value = use(FluoContext);
  if (!value) throw new Error('useFluo() outside of FluoProvider');
  return value;
}

/** Gives the screens the answers, the lists and the language. Stories and tests give their own data. */
export function FluoProvider({ data, children }: { data: AppData; children: ReactNode }) {
  const [saver] = useState(() => createSaver({ store: data.store, progress: data.progress, onSessionChanged: () => location.reload() }));
  const { progress, saveState, failures } = useSyncExternalStore(saver.subscribe, saver.getSnapshot);
  const [lang, setLanguageState] = useState(() => getLang() as Lang);
  const [list, setListState] = useState<ListId>(() => remembered('list', LISTS as ListId[], 'nation'));
  useEffect(() => listenToBrowser(saver, data.store), [saver, data.store]);
  const [openPages, setOpenPages] = useState<Record<string, number>>({});
  const [leaveProblem, setLeaveProblem] = useState<Fluo['leaveProblem']>();
  const [leaving, setLeaving] = useState(false);
  const [details, setDetails] = useState<Partial<Record<ListId, number | null>>>({});

  const library = useMemo(() => (lang === 'en' && data.labels ? (withLabels(data.library, data.labels) as Library) : data.library), [lang, data]);
  const sheet = sheetOf(progress, list) as Sheet;
  const phrases = phraseSheet(progress) as Sheet;

  const keep = (next: Progress, now?: boolean) => {
    saver.change(next);
    if (now) void saver.flush();
  };
  const bandPages = (of: ListId, band: number) => {
    const key = `${of} ${band}`;
    const pages = pagesOfBand(data.words[of], band);
    return { pages, index: openPages[key] ?? (nextPageIndex(sheetOf(progress, of), pages) as number) };
  };

  const value: Fluo = {
    lists: data.words,
    saveLevelRun: (id, answers) => {
      const { progress: now } = saver.getSnapshot();
      keep({ ...now, levelRuns: { ...now.levelRuns, [id]: { answers, at: new Date().toISOString() } } });
    },
    saveLevelResult: (id, result) => {
      const { progress: now } = saver.getSnapshot();
      keep({ ...now, levels: { ...now.levels, [id]: result } }, true);
    },
    sheetOfList: (of) => sheetOf(progress, of) as Sheet,
    saveSheet: (of, next, options) => keep(withSheet(saver.getSnapshot().progress, of, next) as Progress, options?.now),
    savePhrases: (next, options) => keep(withPhraseSheet(saver.getSnapshot().progress, next) as Progress, options?.now),
    bandPages,
    openPage: (of, band, index) => setOpenPages((all) => ({ ...all, [`${of} ${band}`]: index })),
    unfolded: (of) => details[of],
    unfold: (of, band) => setDetails((all) => ({ ...all, [of]: band })),
    lang,
    setLanguage(next) {
      remember('lang', next);
      document.documentElement.lang = setLang(next);
      setLanguageState(next);
    },
    list,
    setList(next) {
      remember('list', next);
      setListState(next);
    },
    words: data.words[list],
    sheet,
    library,
    phrases,
    progress,
    setWordStatus: (word, status) => saver.change(withSheet(saver.getSnapshot().progress, list, setStatus(sheet, word, status, new Date().toISOString()))),
    setPhraseStatus: (id, status) => saver.change(withPhraseSheet(saver.getSnapshot().progress, setStatus(phrases, id, status, new Date().toISOString()))),
    account: data.account,
    async leave({ deleting }) {
      if (!data.account) return;
      setLeaving(true);
      const reason = await leaveAccount({ saver, accountId: data.account.id, deleting });
      // Some answers were lost: the page starts over in a moment, and stays as it is until then.
      if (reason !== 'answers-lost') setLeaving(false);
      if (reason) setLeaveProblem((last) => ({ reason, count: (last?.count ?? 0) + 1, failures: saver.getSnapshot().failures }));
    },
    leaveProblem,
    leaving,
    demo: data.store.demo,
    visitor: data.store.mode === 'visitor',
    saveState,
    failures,
  };
  return <FluoContext value={value}>{children}</FluoContext>;
}
