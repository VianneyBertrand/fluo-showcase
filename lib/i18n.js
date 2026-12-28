// The language of the interface (decision of 27/11/2026): French or English, chosen with a switch, English on a
// first visit whatever the browser's language (decision of 27/11/2026: more immersive, and readable at once by an
// English-speaking employer opening the demo). Only the interface changes: the English words and phrases stay as they are,
// and what the app teaches a French speaker (the French meaning of a word, the French of a phrase) stays in French.
//
// A text is written in French where it is used, wrapped in t(); the English of every such text is in
// lib/i18n-en.js, keyed by the French. A text kept in data and translated where it is shown is marked with tx().
// test/i18n.test.js reads the sources and checks that every text marked one way or the other has its English.
import { EN } from './i18n-en.js';

export const LANGS = ['fr', 'en'];
let lang = 'fr';

export const getLang = () => lang;
export function setLang(next) {
  lang = LANGS.includes(next) ? next : 'fr';
  return lang;
}

// The language on arrival: the one chosen before on this device, else English, even for a French browser.
export function initialLang(stored) {
  return LANGS.includes(stored) ? stored : 'en';
}

const fill = (text, params) => (params ? text.replace(/\{(\w+)\}/g, (all, key) => (key in params ? String(params[key]) : all)) : text);

// A text of the interface in the language chosen. params fills its {holes}.
export function t(text, params) {
  return fill(lang === 'en' && EN[text] !== undefined ? EN[text] : text, params);
}

// Marks a text kept in data (a label, a note) as one to translate where it is shown with t().
export const tx = (text) => text;

// Numbers and shares as each language writes them: 3 300 and 98 % in French, 3,300 and 98% in English.
export const num = (n) => n.toLocaleString(lang === 'en' ? 'en-US' : 'fr-FR');
export const pct = (rate) => (rate === null || rate === undefined ? '–' : lang === 'en' ? `${Math.round(rate * 100)}%` : `${Math.round(rate * 100)} %`);

// « 3 lacunes », « 1 lacune »: the count and the word, in the language chosen. many defaults to one + s.
export const plural = (n, one, many = `${one}s`) => `${num(n)} ${t(n > 1 ? many : one)}`;
