import { useEffect, useState } from 'react';
import type { WordDetails } from '@/lib/word-details';
import { loadJson } from './load-json';

// The dictionaries of the word cards, fetched in the background once the app has loaded (app.tsx): several megabytes,
// that the first card opened must not wait for.
const FILES = ['translations', 'examples', 'pronunciations', 'synonyms', 'natures', 'forms', 'register'] as const;
type Name = (typeof FILES)[number];
export type Dictionaries = Record<Name, Record<string, unknown>>;

interface Loaded {
  dictionaries: Dictionaries;
  /** A file did not come: a word must not be taken for one without a sense or a sentence. */
  failed: boolean;
}

let pending: Promise<Loaded> | undefined;

export function loadDictionaries() {
  pending ??= Promise.all(FILES.map((name) => loadJson<Record<string, unknown>>(`/data/${name}.json`).catch(() => null))).then((all) => {
    const failed = all.includes(null);
    // Not kept when a file is missing: the next screen asks again.
    if (failed) pending = undefined;
    return { failed, dictionaries: Object.fromEntries(FILES.map((name, i) => [name, all[i] ?? {}])) as Dictionaries };
  });
  return pending;
}

export function useDictionaryLoad() {
  const [loaded, setLoaded] = useState<Loaded>();
  useEffect(() => {
    void loadDictionaries().then(setLoaded);
  }, []);
  return loaded;
}

export const useDictionaries = () => useDictionaryLoad()?.dictionaries;

/** What the card of a word shows, gathered from the files. */
export function wordDetails(word: string, rank: number | undefined, dictionaries: Dictionaries | undefined): WordDetails {
  if (!dictionaries) return { word, rank };
  const { translations, examples, pronunciations, synonyms, natures, forms, register } = dictionaries;
  return {
    word,
    rank,
    ipa: pronunciations[word] as WordDetails['ipa'],
    written: register[word] === 'written',
    natures: natures[word] as WordDetails['natures'],
    senses: translations[word] as WordDetails['senses'],
    synonyms: synonyms[word] as WordDetails['synonyms'],
    forms: forms[word] as WordDetails['forms'],
    examples: [examples[word] ?? []].flat() as WordDetails['examples'],
  };
}
