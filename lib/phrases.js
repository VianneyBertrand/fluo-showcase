// Pure logic of the phrase library, shared by the browser and the tests.
// A phrase exists once. It belongs to one family (what you do with it), to one act of that family (the precise
// intention: apologise, ask to repeat…), to at most one frame (the mould of the sentence: "It sounds like …") and to
// zero or more situations (where you are), with its own rank in each list. Answers live in one sheet keyed by phrase id (same shape
// as a word sheet), so a phrase marked in one list is marked in every list it serves: nothing is copied.
import { STATUS, statusOf, pagesOf, nextPageIndex, selectionFor } from './vocab.js';
import { tx } from './i18n.js';

// A family is a grouping of acts, not a list you open: its page lists its acts. Its phrases are still ordered
// (`rank`), because the gaps screen goes through them family by family.
export const KINDS = ['situation', 'family', 'act', 'frame'];

// What can fill the hole of a frame: a closed list, so the screen can say it in words.
// The words the list says for each one (« suivi de : un nom ou un participe passé »): one place for ids and labels.
export const SLOT_LABELS = {
  noun: tx('un nom'), infinitive: tx('un verbe'), gerund: tx('un verbe en -ing'), participle: tx('un participe passé'), adjective: tx('un adjectif'), clause: tx('une phrase'),
};
// How a phrase sounds, when it is not neutral.
export const REGISTER_LABELS = { informal: tx('familier'), formal: tx('soutenu') };
export const SLOT_TYPES = Object.keys(SLOT_LABELS);
// An id goes into an address (#/phrases/tournure/<id>): the same shape the route parser reads.
const ID_SHAPE = /^[a-z0-9-]+$/;
const HOLE = '…';

// A library from before the frames (old data, the empty fallback of the page) has no `frames`: it counts as having none.
const framesOf = (library) => (Array.isArray(library.frames) ? library.frames : []);

const WHO = ['say', 'hear'];
const REGISTERS = ['informal', 'formal'];

// A phrase with a missing or malformed `in` is reported by libraryErrors; everywhere else it counts as in no situation.
const situationsOf = (phrase) => (Array.isArray(phrase.in) ? phrase.in : []);

// The entry of a phrase in a list: { rank, who?, fr? }, or null when the phrase is not in it.
function entryIn(phrase, kind, id) {
  if (kind === 'family') return phrase.family === id ? { rank: phrase.rank } : null;
  if (kind === 'act') return phrase.act === id ? { rank: phrase.actRank } : null;
  // A frame is a third sorting of the same phrases: the rank is the place among the examples of the frame.
  if (kind === 'frame') return phrase.frame === id ? { rank: phrase.frameRank } : null;
  if (kind === 'situation') {
    const entry = situationsOf(phrase).find((s) => s.situation === id);
    return entry ? { rank: entry.rank, who: entry.who, fr: entry.fr } : null;
  }
  return null;
}

export function rankIn(phrase, kind, id) {
  return entryIn(phrase, kind, id)?.rank ?? null;
}

// Only a situation that distinguishes the roles carries a `who`; without it (and for a family or an act) no label is shown.
export function whoIn(phrase, kind, id) {
  if (kind !== 'situation') return null;
  const entry = entryIn(phrase, kind, id);
  return entry?.who ?? null;
}

// The French shown for a phrase in a list. French must choose between « tu » and « vous », and the right choice can
// depend on the situation: a situation entry may carry its own `fr`, which replaces the default `fr` in THAT
// situation's list only. Anywhere else (the family, an act, another situation, an unknown list) the default shows.
export function frIn(phrase, kind, id) {
  if (kind !== 'situation') return phrase.fr;
  const own = entryIn(phrase, kind, id)?.fr;
  return typeof own === 'string' && own.trim() ? own : phrase.fr;
}

// Sorted by the rank in THIS list. An unknown list (or kind) is empty, not an error.
export function listPhrases(library, kind, id) {
  return library.phrases
    .filter((p) => entryIn(p, kind, id))
    .sort((a, b) => rankIn(a, kind, id) - rankIn(b, kind, id));
}

// The ids in order: what pagesOf takes.
export function listOrder(library, kind, id) {
  return listPhrases(library, kind, id).map((p) => p.id);
}

// Opening a list: its pages, the page where the sweep resumes (the first with an unanswered phrase), and the
// phrases of that page already answered unknown, through this list or any other. null when the list is unknown or empty.
export function openList(library, sheet, kind, id) {
  const order = listOrder(library, kind, id);
  if (!order.length) return null;
  const pages = pagesOf(order);
  const pageIndex = nextPageIndex(sheet, pages);
  return { order, pages, pageIndex, selected: selectionFor(sheet, pages[pageIndex]) };
}

const containersOf = (library, kind) => (kind === 'situation' ? library.situations : kind === 'act' ? library.acts : kind === 'frame' ? framesOf(library) : library.families);

// One row of a screen of lists: what it is, its description when the data has one, and its counts.
// seen = phrases with any answer; unknown = those answered unknown; learned = those learned since. Answers for ids
// not in the library never count. A list you sweep (a situation, an act, a frame) also says the page where its
// reading goes on (from 1) and how many pages it has; a family is a page of acts, it has neither.
function rowOf(library, sheet, kind, { id, label, description, added }) {
  const ids = listOrder(library, kind, id);
  const statuses = ids.map((phraseId) => statusOf(sheet, phraseId));
  const pages = kind === 'family' || !ids.length ? null : pagesOf(ids);
  return {
    kind, id, label,
    ...(description === undefined ? {} : { description }),
    ...(added === undefined ? {} : { added }),
    total: ids.length,
    seen: statuses.filter((s) => s !== null).length,
    unknown: statuses.filter((s) => s === STATUS.UNKNOWN).length,
    learned: statuses.filter((s) => s === STATUS.LEARNED).length,
    ...(pages ? { page: nextPageIndex(sheet, pages) + 1, pages: pages.length } : {}),
  };
}

// The acts of a family that hold at least one phrase, in the order of the file, each with its counts.
// An unknown family has none.
export function familyActs(library, sheet, familyId) {
  return library.acts
    .filter((act) => act.family === familyId)
    .map((act) => rowOf(library, sheet, 'act', act))
    .filter((row) => row.total > 0);
}

// The rows of the library: situations then families (an act is reached through its family), in the order of the
// file. A row with no phrase is left out. A family also says how many intentions it opens on.
export function libraryLists(library, sheet) {
  const lists = [];
  for (const kind of ['situation', 'family']) {
    for (const container of containersOf(library, kind)) {
      const row = rowOf(library, sheet, kind, container);
      if (!row.total) continue;
      lists.push(kind === 'family' ? { ...row, acts: familyActs(library, sheet, container.id).length } : row);
    }
  }
  return lists;
}

// The frames that hold at least one phrase, in rank order, each with its counts. A frame is no row of the library
// (the library has one entry that opens the index): this is what the index lists.
export function frameLists(library, sheet) {
  return [...framesOf(library)]
    .sort((a, b) => a.rank - b.rank)
    .map(({ id, en, fr, slots }) => {
      const { total, seen, unknown, learned, page, pages } = rowOf(library, sheet, 'frame', { id, label: en });
      return { kind: 'frame', id, en, fr, slots, total, seen, unknown, learned, ...(pages ? { page, pages } : {}) };
    })
    .filter((row) => row.total > 0);
}

// The line of the library for all the frames together: how many, how many distinct example phrases (a phrase is in
// one frame at most, but the count never relies on it), and how many of those were seen, marked or learned since.
export function framesSummary(library, sheet) {
  const frames = frameLists(library, sheet);
  const statuses = framesOrder(library).map((id) => statusOf(sheet, id));
  return {
    frames: frames.length,
    total: statuses.length,
    seen: statuses.filter((s) => s !== null).length,
    unknown: statuses.filter((s) => s === STATUS.UNKNOWN).length,
    learned: statuses.filter((s) => s === STATUS.LEARNED).length,
  };
}

// The examples of all the frames, once each, in the order the index reads them: frame after frame (by rank), and
// in each frame its examples in their order.
export function framesOrder(library) {
  const frames = [...framesOf(library)].sort((a, b) => a.rank - b.rank);
  return [...new Set(frames.flatMap((frame) => listOrder(library, 'frame', frame.id)))];
}

// What a frame says about itself: its English with the hole, its French, what goes in the hole. null when unknown.
export function frameInfo(library, id) {
  const found = framesOf(library).find((f) => f.id === id);
  return found ? { id: found.id, en: found.en, fr: found.fr, slots: found.slots } : null;
}

// The heading of a list you can open (a situation, an act or a frame): its label, its description when there is one,
// and where its back link goes, as a route and a text: an act goes back to its family, a situation to the library, a
// frame to the index of frames. null for anything else, a family included.
export function listInfo(library, kind, id) {
  if (kind === 'situation') {
    const found = library.situations.find((s) => s.id === id);
    if (!found) return null;
    return { label: found.label, ...(found.description === undefined ? {} : { description: found.description }), back: { route: { view: 'phrases' }, label: tx('Phrases') } };
  }
  if (kind === 'act') {
    const found = library.acts.find((a) => a.id === id);
    const family = found && library.families.find((f) => f.id === found.family);
    if (!found || !family) return null;
    return { label: found.label, ...(found.description === undefined ? {} : { description: found.description }), back: { route: { view: 'phrase-family', id: family.id }, label: family.label } };
  }
  if (kind === 'frame') {
    const found = framesOf(library).find((f) => f.id === id);
    if (!found) return null;
    return { label: found.en, back: { route: { view: 'phrase-frames' }, label: tx('Par tournure') } };
  }
  return null;
}

// Phrases to review, once each: by family (in the order of the file), then by rank in the family.
export function phraseGaps(library, sheet, status = STATUS.UNKNOWN) {
  return library.families
    .flatMap((family) => listPhrases(library, 'family', family.id))
    .filter((p) => statusOf(sheet, p.id) === status);
}

// Where a phrase serves: its act (the precise intention, a list you can open), then its frame when it has one, then
// its situations (in the order the phrase lists them). Not its family: a family is a page of acts, and the gaps link to what they review.
export function listsOfPhrase(library, phrase) {
  const lists = [];
  const act = library.acts.find((a) => a.id === phrase.act);
  if (act) lists.push({ kind: 'act', id: act.id, label: act.label });
  const frame = framesOf(library).find((f) => f.id === phrase.frame);
  if (frame) lists.push({ kind: 'frame', id: frame.id, label: frame.en });
  for (const { situation } of situationsOf(phrase)) {
    const found = library.situations.find((s) => s.id === situation);
    if (found) lists.push({ kind: 'situation', id: found.id, label: found.label });
  }
  return lists;
}

// Same English text: the same words ignoring case and whitespace. Final punctuation COUNTS, because in speech it is another
// utterance with another intonation and another French ("Yes." answers, "Yes!" cries out, "Right?" asks). Only the typing of
// a mark is ignored (… or ..., curly or straight quotes), so a phrase cannot be duplicated by typing it differently.
const normalized = (text) => String(text ?? '')
  .replace(/…/gu, '...')
  .replace(/[‘’‚‛′]/gu, "'")
  .replace(/[“”„‟″]/gu, '"')
  .replace(/\s+/gu, ' ')
  .trim()
  .toLowerCase();

// One line per defect; empty when the library is coherent. Meant to run over the data file before a deploy.
export function libraryErrors(library) {
  const errors = [];
  const familyIds = new Set(library.families.map((f) => f.id));
  const situationIds = new Set(library.situations.map((s) => s.id));
  const frameIds = new Set(framesOf(library).map((f) => f.id));
  const seenIds = new Set();
  const seenTexts = new Map();

  // An id names a list, an act or a situation once: twice, one of them would hide the other.
  const containers = [['family', library.families], ['act', library.acts], ['situation', library.situations], ['frame', framesOf(library)]];
  for (const [kind, items] of containers) {
    const ids = new Set();
    for (const { id } of items) {
      if (typeof id !== 'string' || !ID_SHAPE.test(id)) errors.push(`${kind} "${id}": id must be lowercase letters, digits and hyphens only`);
      if (ids.has(id)) errors.push(`${kind} "${id}": duplicate id`);
      ids.add(id);
    }
  }

  for (const p of library.phrases) {
    if (seenIds.has(p.id)) errors.push(`${p.id}: duplicate id`);
    seenIds.add(p.id);

    const text = normalized(p.en);
    if (seenTexts.has(text)) errors.push(`${p.id}: same English text as ${seenTexts.get(text)}`);
    else seenTexts.set(text, p.id);

    if (typeof p.en !== 'string' || !p.en.trim()) errors.push(`${p.id}: missing or empty en`);
    else if (p.en !== p.en.trim()) errors.push(`${p.id}: en has leading or trailing whitespace`);
    if (!String(p.fr ?? '').trim()) errors.push(`${p.id}: empty fr`);
    else if (typeof p.fr === 'string' && p.fr !== p.fr.trim()) errors.push(`${p.id}: fr has leading or trailing whitespace`);
    if (!String(p.source ?? '').trim()) errors.push(`${p.id}: missing source`);
    if (!familyIds.has(p.family)) errors.push(`${p.id}: family "${p.family}" is not in the list of families`);
    const act = library.acts.find((a) => a.id === p.act);
    if (!act) errors.push(`${p.id}: act "${p.act}" is not in the list of acts`);
    else if (act.family !== p.family) errors.push(`${p.id}: act "${p.act}" belongs to family "${act.family}", not "${p.family}"`);
    if (p.frame !== undefined && !frameIds.has(p.frame)) errors.push(`${p.id}: frame "${p.frame}" is not in the list of frames`);
    if (p.register !== undefined && !REGISTERS.includes(p.register)) errors.push(`${p.id}: register "${p.register}" is not informal or formal`);
    if (!Array.isArray(p.in)) errors.push(`${p.id}: "in" is missing or is not a list`);
    const listed = new Set();
    for (const entry of situationsOf(p)) {
      if (listed.has(entry.situation)) errors.push(`${p.id}: situation "${entry.situation}" listed twice`);
      listed.add(entry.situation);
      if (!situationIds.has(entry.situation)) errors.push(`${p.id}: unknown situation "${entry.situation}"`);
      if (entry.fr !== undefined) {
        // An override must say something, and something different: one identical to the default is noise.
        if (typeof entry.fr !== 'string' || !entry.fr.trim()) errors.push(`${p.id}: empty fr in situation "${entry.situation}"`);
        else if (entry.fr.trim() === String(p.fr ?? '').trim()) errors.push(`${p.id}: fr in situation "${entry.situation}" is the same as the default`);
      }
      if (entry.who !== undefined && !WHO.includes(entry.who)) errors.push(`${p.id}: who "${entry.who}" is not say or hear in "${entry.situation}"`);
    }
  }

  // A frame: an English mould with exactly one hole, a French equivalent, what may fill the hole, its place in the index.
  const frames = framesOf(library);
  for (const frame of frames) {
    const name = `frame "${frame.id}"`;
    if (typeof frame.en !== 'string' || !frame.en.trim() || frame.en !== frame.en.trim()) errors.push(`${name}: en is missing, empty or not trimmed`);
    else if (frame.en.split(HOLE).length !== 2) errors.push(`${name}: en must contain the hole mark ${HOLE} exactly once`);
    if (typeof frame.fr !== 'string' || !frame.fr.trim() || frame.fr !== frame.fr.trim()) errors.push(`${name}: fr is missing, empty or not trimmed`);
    if (!Array.isArray(frame.slots) || !frame.slots.length) errors.push(`${name}: slots must be a non-empty list`);
    else {
      const used = new Set();
      for (const slot of frame.slots) {
        if (!SLOT_TYPES.includes(slot)) errors.push(`${name}: slot "${slot}" is not one of ${SLOT_TYPES.join(', ')}`);
        else if (used.has(slot)) errors.push(`${name}: slot "${slot}" listed twice`);
        used.add(slot);
      }
    }
    // Ranks of the frames go 1..n, each held once.
    const held = frames.filter((other) => other.rank === frame.rank).length;
    if (!Number.isInteger(frame.rank) || frame.rank < 1 || frame.rank > frames.length || held !== 1) {
      errors.push(`${name}: rank ${frame.rank} is not a place from 1 to ${frames.length} held once`);
    }
    if (!library.phrases.some((p) => p.frame === frame.id)) errors.push(`${name}: no phrase`);
  }

  // A description, when there is one, is a sentence: not empty, not padded.
  for (const [kind, items] of containers) {
    for (const { id, description } of items) {
      if (description !== undefined && (typeof description !== 'string' || !description.trim() || description !== description.trim())) {
        errors.push(`${kind} "${id}": description is not a non-empty trimmed string`);
      }
    }
  }

  // Ranks of a list go 1..n, no gap, no duplicate (the rank in the family, in each act and in each situation).
  for (const kind of KINDS) {
    for (const { id } of containersOf(library, kind)) {
      const ranks = listPhrases(library, kind, id).map((p) => rankIn(p, kind, id)).sort((a, b) => a - b);
      if (ranks.some((rank, i) => rank !== i + 1)) errors.push(`${kind} "${id}": ranks are not 1 to ${ranks.length} without gap or duplicate (${ranks.join(', ')})`);
    }
  }
  return errors;
}

// The library with its lists named in another language (decision of 27/11/2026): labels = data/phrases-en.json,
// { situations, families, acts }: id -> { label, description }. The phrases, their French and their order do not
// change; a list missing from labels keeps its French name.
export function withLabels(library, labels) {
  const rename = (items, names = {}) =>
    items.map((item) => {
      const name = names[item.id];
      if (!name) return item;
      return { ...item, label: name.label ?? item.label, ...(item.description === undefined ? {} : { description: name.description ?? item.description }) };
    });
  return {
    ...library,
    situations: rename(library.situations, labels.situations),
    families: rename(library.families, labels.families),
    acts: rename(library.acts, labels.acts),
  };
}
