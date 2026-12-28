import type { Exercise, LevelData, Question } from '@/data/levels';

export const QUESTION: Question = {
  id: 'past-1',
  rule: 'past',
  prompt: 'I ___ in Lyon since 2019.',
  options: ['have lived', 'lived', 'live', 'am living'],
  answer: 0,
  why: { en: 'It started in the past and still goes on: present perfect.', fr: 'Cela a commencé dans le passé et dure encore : present perfect.' },
  examples: ["I've known her for years.", "We haven't eaten yet."],
};

/** One question of the B2 test, as data/b2.json writes them. */
export const levelData: LevelData = { level: 'b2', skills: [], rules: [{ id: 'past', title: { fr: 'Passé composé ou prétérit', en: 'Present perfect or past simple' } }] };

export const exercise: Exercise = { id: 'b2-set-1', level: 'b2', number: 1, questions: [QUESTION] };
