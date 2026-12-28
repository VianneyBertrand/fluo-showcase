// Builds data/phrases.json (the phrase library read by lib/phrases.js) from two sources:
// - data/sources/phrases-claude.json: the closed lists (families, acts, situations), the phrases written by Claude
//   keyed by a stable id, and the orders: the place of a phrase in an array is its rank in that list;
//   and, optionally, `frames`: the ordered frames (tournures, "It sounds like …"), each with the ordered ids of its examples;
// - data/sources/phrases-review.json: the second reading, { id: { verdict: 'keep' | 'drop', note } }.
// A dropped phrase leaves the library and every order; its id stays reserved in the source.
// Refuses to write when anything is off, printing one line per defect.
import { readFileSync, writeFileSync } from 'node:fs';
import { join, dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { libraryErrors } from '../lib/phrases.js';

// The eight types of spoken interaction of the CEFR (2020 companion volume): where a situation is shelved.
export const SHELVES = ['conversation', 'informal-discussion', 'formal-discussion', 'goal-oriented', 'goods-services', 'information-exchange', 'interview', 'telecom'];

const described = (description) => (description === undefined ? {} : { description });
const VERDICTS = ['keep', 'drop'];
const SOURCE = 'claude';

// Pure: sources in, library out (or an Error listing every defect). No file access.
export function buildLibrary(source, review) {
  const errors = [];
  const written = source.phrases;

  for (const [id, { verdict }] of Object.entries(review)) {
    if (!written[id]) errors.push(`${id}: reviewed but not written`);
    if (!VERDICTS.includes(verdict)) errors.push(`${id}: verdict "${verdict}" is not keep or drop`);
  }
  const dropped = new Set(Object.keys(review).filter((id) => review[id].verdict === 'drop'));
  const kept = (id) => !dropped.has(id);

  for (const s of source.situations) {
    if (!SHELVES.includes(s.shelf)) errors.push(`situation "${s.id}": shelf "${s.shelf}" is not one of the eight`);
  }

  // Family orders: each kept phrase exactly once, in the order of its own family.
  const familyIds = new Set(source.families.map((f) => f.id));
  const times = new Map();
  for (const [family, ids] of Object.entries(source.familyOrder)) {
    if (!familyIds.has(family)) errors.push(`familyOrder "${family}" is not a family`);
    for (const id of ids) {
      if (!written[id]) { errors.push(`family "${family}": ${id} is not a written phrase`); continue; }
      if (written[id].family !== family) errors.push(`${id}: in the order of "${family}", but its family is "${written[id].family}"`);
      times.set(id, (times.get(id) ?? 0) + 1);
    }
  }
  for (const id of Object.keys(written).filter(kept)) {
    const n = times.get(id) ?? 0;
    if (n !== 1) errors.push(`${id}: in the order of its family ${n} times, not once`);
  }

  // Situation orders: rank and speaker of a phrase in each situation, counted over kept phrases only.
  const situationIds = new Set(source.situations.map((s) => s.id));
  const entries = new Map(Object.keys(written).map((id) => [id, []]));
  for (const [situation, list] of Object.entries(source.situationOrder)) {
    if (!situationIds.has(situation)) errors.push(`situationOrder "${situation}" is not a situation`);
    let rank = 0;
    for (const { id, who, fr } of list) {
      if (!written[id]) { errors.push(`situation "${situation}": ${id} is not a written phrase`); continue; }
      if (!kept(id)) continue;
      rank += 1;
      // Optional keys come in a fixed order (who, then fr) and are left out when absent, so the file stays stable.
      entries.get(id).push({ situation, rank, ...(who === undefined ? {} : { who }), ...(fr === undefined ? {} : { fr }) });
    }
  }

  // Frames (tournures): a third sorting of the same phrases. A frame lists its examples in order; a phrase is in at
  // most one frame. Defects are collected here; what is published (below) counts kept phrases only, so a dropped
  // example closes up the ranks of its frame, and a frame left with no example is not published at all.
  const claimedBy = new Map();
  const sourceFrames = Array.isArray(source.frames) ? source.frames : [];
  for (const frame of sourceFrames) {
    const examples = Array.isArray(frame.examples) ? frame.examples : [];
    if (!examples.length) errors.push(`frame "${frame.id}": no example in the source`);
    const listed = new Set();
    for (const id of examples) {
      if (!written[id]) { errors.push(`frame "${frame.id}": ${id} is not a written phrase`); continue; }
      if (listed.has(id)) { errors.push(`frame "${frame.id}": ${id} listed twice`); continue; }
      listed.add(id);
      if (claimedBy.has(id)) errors.push(`${id}: in two frames ("${claimedBy.get(id)}" and "${frame.id}")`);
      else claimedBy.set(id, frame.id);
    }
  }
  const frames = [];
  const inFrame = new Map(); // phrase id -> { frame, frameRank }
  for (const { id, en, fr, slots, examples } of sourceFrames) {
    const mine = [...new Set(Array.isArray(examples) ? examples : [])].filter((example) => written[example] && kept(example) && claimedBy.get(example) === id);
    if (!mine.length) continue;
    mine.forEach((example, i) => inFrame.set(example, { frame: id, frameRank: i + 1 }));
    frames.push({ id, en, fr, slots, rank: frames.length + 1 });
  }

  // Phrases in the order of the families, then by rank in the family; keys in a fixed order. An act is a list of
  // its own: a phrase's place in it (`actRank`) is its position among the kept phrases of the same act, taken in
  // the order of the family, so a dropped phrase closes up the ranks there too.
  const phrases = [];
  const inAct = new Map();
  for (const { id: family } of source.families) {
    const ids = (source.familyOrder[family] ?? []).filter((id) => written[id] && kept(id));
    ids.forEach((id, i) => {
      const { en, fr, act, register } = written[id];
      const actRank = (inAct.get(act) ?? 0) + 1;
      inAct.set(act, actRank);
      phrases.push({
        id, en, fr, family, act,
        ...(register === undefined ? {} : { register }),
        rank: i + 1,
        actRank,
        ...(inFrame.has(id) ? inFrame.get(id) : {}),
        in: entries.get(id),
        source: SOURCE,
      });
    });
  }

  const library = {
    // `description` (what kind of phrases the list holds) is copied when the source has one, right after the label.
    families: source.families.map(({ id, label, description }) => ({ id, label, ...described(description) })),
    acts: source.acts.map(({ id, family, label, description, added }) => ({
      id, family, label, ...described(description), ...(added === undefined ? {} : { added }),
    })),
    situations: source.situations.map(({ id, label, description, shelf }) => ({ id, label, ...described(description), shelf })),
    // Left out when no frame is published, so a source without frames builds the very same file as before.
    ...(frames.length ? { frames } : {}),
    phrases,
  };
  errors.push(...libraryErrors(library));
  if (errors.length) throw new Error(`data/phrases.json not written:\n${errors.join('\n')}`);
  return library;
}

// One entry per line, so a change to a phrase is a one-line diff; same library, same bytes.
export function libraryJson(library) {
  const block = (key) => (library[key].length
    ? `  "${key}": [\n${library[key].map((item) => `    ${JSON.stringify(item)}`).join(',\n')}\n  ]`
    : `  "${key}": []`);
  // `frames` is written only when there are some: the file of a library without frames does not change.
  const keys = ['families', 'acts', 'situations', ...(library.frames?.length ? ['frames'] : []), 'phrases'];
  return `{\n${keys.map(block).join(',\n')}\n}\n`;
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const root = join(dirname(fileURLToPath(import.meta.url)), '..');
  const read = (file) => JSON.parse(readFileSync(join(root, 'data', file), 'utf8'));
  try {
    const library = buildLibrary(read('sources/phrases-claude.json'), read('sources/phrases-review.json'));
    writeFileSync(join(root, 'data', 'phrases.json'), libraryJson(library));
    const counts = library.families.map(({ id }) => `${id} ${library.phrases.filter((p) => p.family === id).length}`);
    console.log(`${library.phrases.length} phrases (${counts.join(', ')}), ${library.situations.length} situations`);
  } catch (error) {
    console.error(error.message);
    process.exit(1);
  }
}
