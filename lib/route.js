// Which screen an address shows. Home is the dashboard (decision of 26/11/2026): where the reader stands. The bands of
// the word lists and their explanations are the Mots screen; the exercise is one band of one list; the gaps and the
// pronunciation lesson have their own. Addresses make the browser's Back work.
import { LISTS, BANDS } from './vocab.js';

const PATHS = { words: 'mots', gaps: 'lacunes', sounds: 'prononciation', phrases: 'phrases' };
// The level tests (decision of 19/12/2026): #/test opens the level last seen, #/test/b2 or #/test/c1 a level, and
// #/test/c1/3 its third set. Whether the set exists is the page's business.
const TEST_SEGMENT = 'test';
const LEVEL_IDS = ['b2', 'c1'];
// The lists you can open: a situation, an act (an intention) or a frame (a tournure). A family is no list: its address
// (`fonction`) opens its page, which lists its acts. The index of frames is `tournures` (plural, no id); one frame is
// `tournure/<id>` (singular): the two segments are told apart by their exact text.
const KIND_SEGMENTS = { situation: 'situation', act: 'intention', frame: 'tournure' };
const FAMILY_SEGMENT = 'fonction';
const FRAMES_SEGMENT = 'tournures';
// The Lacunes screen has two tabs (decision of 27/11/2026): what is left to review (#/lacunes) and what was learned
// since (#/lacunes/appris). Each has its address, so Back moves between them and a reload keeps the tab.
const LEARNED_SEGMENT = 'appris';

// null: not one of our addresses (an anchor inside the pronunciation lesson), the screen stays as it is.
export function parseRoute(hash) {
  const text = String(hash ?? '');
  if (text === '' || text === '#' || text === '#/') return { view: 'home' };
  if (!text.startsWith('#/')) return null;
  const [view, list, band, ...rest] = text.slice(2).split('/');
  if (view === 'exercice' && LISTS.includes(list) && /^\d+$/.test(band ?? '') && BANDS.includes(Number(band)) && rest.length === 0) {
    return { view: 'exercise', list, band: Number(band) };
  }
  // The tunnel that teaches one word of a list (decision of 26/11/2026). Whether the word can be learned is the
  // page's business; an address without a readable word opens home.
  // A phrase has its own: #/apprendre/phrase/<id>.
  if (view === 'apprendre' && list === 'phrase' && rest.length === 0) {
    return /^[a-z0-9-]+$/.test(band ?? '') ? { view: 'learn', phrase: band } : { view: 'home' };
  }
  if (view === 'apprendre' && LISTS.includes(list) && band && rest.length === 0) {
    try {
      const word = decodeURIComponent(band);
      if (word.trim()) return { view: 'learn', list, word };
    } catch {}
    return { view: 'home' };
  }
  // The login screen, and the screen of the link sent by e-mail (its token is the only thing the address holds).
  if (view === 'connexion' && list === undefined) return { view: 'login' };
  if (view === 'connexion' && /^[A-Za-z0-9_-]+$/.test(list) && band === undefined) return { view: 'login-link', token: list };
  if (view === 'phrases') {
    // Whether the list exists is the page's business; an unreadable phrase address opens the library.
    const kind = Object.keys(KIND_SEGMENTS).find((k) => KIND_SEGMENTS[k] === list);
    const readable = /^[a-z0-9-]+$/.test(band ?? '') && rest.length === 0;
    if (kind && readable) return { view: 'phrase-list', kind, id: band };
    if (list === FAMILY_SEGMENT && readable) return { view: 'phrase-family', id: band };
    if (list === FRAMES_SEGMENT && band === undefined) return { view: 'phrase-frames' };
    return { view: 'phrases' };
  }
  if (view === PATHS.gaps && list === LEARNED_SEGMENT && band === undefined) return { view: 'gaps', tab: 'learned' };
  if (view === TEST_SEGMENT) {
    if (!LEVEL_IDS.includes(list) || rest.length) return { view: 'levels' };
    if (band === undefined) return { view: 'levels', level: list };
    return /^[1-9]\d*$/.test(band) ? { view: 'level-set', level: list, set: Number(band) } : { view: 'levels', level: list };
  }
  for (const [name, path] of Object.entries(PATHS)) if (view === path && list === undefined) return { view: name };
  return { view: 'home' }; // an address of ours we cannot read: back to the start rather than a blank page
}

export function formatRoute(route) {
  if (route.view === 'login') return '#/connexion';
  if (route.view === 'login-link') return `#/connexion/${route.token}`;
  if (route.view === 'exercise') return `#/exercice/${route.list}/${route.band}`;
  if (route.view === 'learn' && route.phrase) return `#/apprendre/phrase/${route.phrase}`;
  if (route.view === 'learn') return `#/apprendre/${route.list}/${encodeURIComponent(route.word)}`;
  if (route.view === 'phrase-list') {
    if (!KIND_SEGMENTS[route.kind]) throw new Error(`no address for a phrase list of kind "${route.kind}"`);
    return `#/phrases/${KIND_SEGMENTS[route.kind]}/${route.id}`;
  }
  if (route.view === 'phrase-frames') return `#/phrases/${FRAMES_SEGMENT}`;
  if (route.view === 'phrase-family') return `#/phrases/${FAMILY_SEGMENT}/${route.id}`;
  if (route.view === 'gaps' && route.tab === 'learned') return `#/${PATHS.gaps}/${LEARNED_SEGMENT}`;
  if (route.view === 'levels') return route.level ? `#/${TEST_SEGMENT}/${route.level}` : `#/${TEST_SEGMENT}`;
  if (route.view === 'level-set') return `#/${TEST_SEGMENT}/${route.level}/${route.set}`;
  return PATHS[route.view] ? `#/${PATHS[route.view]}` : '#/';
}
