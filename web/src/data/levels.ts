import { useEffect, useState } from 'react';
import { loadJson } from './load-json';

// The questions of the level tests (data/b2.json, data/c1.json), fetched when a test screen opens.

export type LevelId = 'b2' | 'c1';
export type Bilingual = string | { fr: string; en: string };

export interface Question {
  id: string;
  prompt: string;
  options: string[];
  answer: number;
  why: { fr: string; en: string };
  examples: string[];
  rule: string;
}

export interface LevelData {
  level: LevelId;
  skills: object[];
  rules: { id: string; title: Bilingual }[];
}

export interface Exercise {
  id: string;
  level: LevelId;
  number: number;
  questions: Question[];
}

let pending: Promise<Record<LevelId, LevelData>> | undefined;
let loaded: Record<LevelId, LevelData> | undefined;

function loadLevels() {
  const one = (level: LevelId) => loadJson<LevelData>(`/data/${level}.json`);
  pending ??= Promise.all([one('b2'), one('c1')]).then(
    ([b2, c1]) => (loaded = { b2, c1 }),
    (error: unknown) => {
      pending = undefined;
      throw error;
    },
  );
  return pending;
}

/** The questions of both levels; `failed` when they did not come. */
export function useLevels() {
  const [levels, setLevels] = useState(loaded);
  const [failed, setFailed] = useState(false);
  useEffect(() => {
    void loadLevels().then(setLevels, () => setFailed(true));
  }, []);
  return { levels, failed };
}
