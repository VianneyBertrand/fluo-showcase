import type { WordDetails } from '@/lib/word-details';
import words from './words.json';

// Real words, copied from data/ for the stories and the tests (test/web-fixtures.test.js refuses a difference).
export const { absence, afraid, awake, abolish, bereave } = words as unknown as Record<keyof typeof words, WordDetails>;
