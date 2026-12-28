import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { emptySheet, validatePage, pagesOf, bandOrder, statusOf, STATUS, BANDS, toggled } from '../lib/vocab.js';

const subtitles = JSON.parse(readFileSync(new URL('../data/subtitles-words.json', import.meta.url)));
const translations = JSON.parse(readFileSync(new URL('../data/translations.json', import.meta.url)));
const examples = JSON.parse(readFileSync(new URL('../data/examples.json', import.meta.url)));
const nation = JSON.parse(readFileSync(new URL('../data/words.json', import.meta.url)));
const review = JSON.parse(readFileSync(new URL('../data/sources/sense-review.json', import.meta.url)));
const linePicks = JSON.parse(readFileSync(new URL('../data/sources/examples-lines.json', import.meta.url)));
// Decision of 27/11/2026: a card also shows one sentence for each of its other top lines, chosen and read twice
// (test/sentences-by-line.test.js). The tests below are about the sentences of the card's first sense: the others.
const forALine = (word, e) =>
  Object.values(linePicks[word] ?? {}).some((p) => p.source === e.source && (p.source !== 'claude' || p.en === e.en));
const firstSense = (word, list) => list.filter((e) => !forALine(word, e));
const NOW = '2026-10-21T10:00:00.000Z';

// Clicking a word twice on a page not validated takes it back out of the gaps.
test('a page answered by clicks: clicked once = gap, clicked twice = known, the others known', () => {
  for (const band of BANDS) {
    const page = pagesOf(bandOrder(subtitles, band))[0];
    let selected = new Set();
    page.forEach((word, i) => {
      if (i % 9 === 0) selected = toggled(selected, word);
    });
    selected = toggled(selected, page[0]); // clicked twice: back to known
    const sheet = validatePage(emptySheet(), page, [...selected], NOW);
    page.forEach((word, i) => {
      const expected = i % 9 === 0 && i !== 0 ? STATUS.UNKNOWN : STATUS.KNOWN;
      assert.equal(statusOf(sheet, word), expected, word);
    });
  }
});

test('most words of both lists have a French translation, at most three senses each', () => {
  for (const [name, list, minimum] of [['nation', nation, 0.95], ['subtitles', subtitles, 0.94]]) {
    const covered = list.filter((w) => translations[w.word]).length / list.length;
    assert.ok(covered >= minimum, `${name} : ${Math.round(covered * 1000) / 10} %`);
  }
  for (const [word, senses] of Object.entries(translations)) {
    assert.ok(senses.length >= 1 && senses.length <= 3, word);
    assert.ok(senses.every((s) => s.fr && typeof s.sense === 'string'), word);
    assert.equal(new Set(senses.map((s) => s.fr)).size, senses.length, `${word} : the same French twice`);
    assert.ok(!senses.some((s) => /^(or|informally|colloquial|comp\.)$/i.test(s.fr)), `${word} : an English note taken for a translation`);
  }
  assert.equal(translations.lose[0].fr, 'perdre');
  assert.match(translations.may[0].fr, /pouvoir|peut-être/, 'the modal, not the month or the hawthorn');
});

test('the sense shown first is the common one (decisions of 21/10/2026)', () => {
  assert.match(translations.grasp[0].fr, /saisir/, 'not « Soupçonner »');
  assert.match(translations.treat[0].fr, /traiter/, 'the sense used in the example sentence comes before « to negotiate »');
  assert.match(translations.run[0].fr, /courir/);
  assert.match(translations.spur[0].fr, /stimuler/, 'real usage (Tatoeba) before the horse spur of the dictionary');
  assert.doesNotMatch(translations.get[0].fr, /^faire/, '« faire », found in every sentence, does not win');
  assert.match(translations.mean[0].fr, /signifier|vouloir dire/);
  assert.match(translations.pants[0].fr, /pantalon/, 'pants is a word of its own, not « pant », haleter (bug of 21/10/2026)');
  assert.match(translations.glasses[0].fr, /lunettes/);
  assert.match(translations.calories?.[0].fr ?? '', /calorie/, 'a plural without its own entry takes its singular');
  assert.equal(translations.ora, undefined, 'subtitle noise gets no made-up translation');
});

// Decisions of 21/10/2026, 15/11/2026 (three) and 16/11/2026 (five): up to five sentences per word, the word in bold.
// Shown by sense since 19/12/2026 (test/sentences-by-sense.test.js): up to ten sentences, each sense checked by the
// second reader of data/sources/senses-review.json, no longer led by the dictionaries' first sense.
const bySense = (list) => (list ?? []).some((e) => 'meaning' in e);

test('most words have example sentences, at most five (ten when shown by sense), and the word in bold really is that word', () => {
  for (const [name, list, minimum] of [['nation', nation, 0.65], ['subtitles', subtitles, 0.75]]) {
    const covered = list.filter((w) => examples[w.word]?.length).length / list.length;
    assert.ok(covered >= minimum, `${name} : ${Math.round(covered * 1000) / 10} %`);
  }
  for (const [word, list] of Object.entries(examples)) {
    assert.ok(Array.isArray(list) && list.length >= 1 && list.length <= (bySense(list) ? 10 : 5), word);
    assert.equal(new Set(list.map((e) => e.en)).size, list.length, `${word} : the same sentence twice`);
    for (const example of list) {
      assert.ok(example.en.length <= 160, word);
      assert.doesNotMatch(example.fr, /traduction en fran.ais de l.exemple manque/i, `${word} : a Wiktionary maintenance note is not a translation`);
      if (!example.fr) assert.ok(example.en.split(/\s+/).length <= 12, `${word} : a long quote without translation is useless`);
      if (example.source.startsWith('tatoeba') || example.source === 'claude') {
        // The bold part is a whole word of the sentence, not a piece of one.
        const [start, end] = example.at;
        assert.match(example.en.slice(start, end), /^[A-Za-z]+$/, word);
        assert.doesNotMatch(example.en[start - 1] ?? ' ', /[A-Za-z]/, word);
        assert.doesNotMatch(example.en[end] ?? ' ', /[A-Za-z]/, word);
        assert.ok(example.fr, `${word} : a Tatoeba or written sentence always has its translation`);
      }
    }
  }
  assert.equal(examples.sake[0].en, 'For the sake of somebody.', 'the example matches the translation shown (not saké)');
  assert.match(examples.spur[0].en, /spur/i);
  assert.match(examples.spur[0].fr, /stimul/, 'the example illustrates the sense shown first (decision of 21/10/2026)');
  assert.match(examples.lose[0].en.slice(...examples.lose[0].at), /^(lose|loses|losing|lost)$/i);
});

// Same matching as scripts/vocab_sources.py: the start of each French word, accents removed (glisser -> glis),
// a reflexive verb on the verb (se demander -> demand).
const plain = (text) => text.toLowerCase().normalize('NFD').replace(/\p{Mn}/gu, '');
const usesSense = (french, sense) =>
  sense.fr.split(', ').some((w) => {
    const first = plain(w).trim().replace(/^(se |s'|s’)/, '').split(/\s+/)[0] ?? '';
    const root = first.slice(0, Math.max(4, first.length - 3));
    return root.length >= 3 && new RegExp(`(^|[^a-z])${root.replace(/[^a-z]/g, '\\$&')}`).test(plain(french));
  });

// Decision of 21/10/2026: the card leads with the common sense, and its example shows that same sense.
// The reviewed words are settled by the review (next test): French words can look alike (interne, interner).
test('when the example clearly shows one sense of the word, that sense is the one leading the card', () => {
  // Claude's sentences are written for the card's first sense: the French-root matching below is too rough to
  // judge them (dessous / sous, addition / ajout). Their doubtful cases are a matter for the review of senses.
  const wrong = Object.entries(examples).filter(([word, list]) => {
    const { fr, source } = firstSense(word, list)[0] ?? {};
    if (review[word] || !source || source === 'claude' || bySense(list)) return false;
    const senses = translations[word];
    return fr && senses?.length > 1 && !usesSense(fr, senses[0]) && senses.slice(1).some((s) => usesSense(fr, s));
  });
  assert.deepEqual(wrong.map(([word]) => word), []);
});

test('the common sense leads, not a rare one that Tatoeba happens to use more in a handful of sentences', () => {
  for (const [word, common] of [['swift', /rapide/], ['tricky', /compliqu|difficile|délicat/], ['handy', /pratique/], ['trainer', /entra/], ['slide', /glisser/], ['wonder', /se demander/],
    ['do', /^faire/], ['fill', /^remplir/], ['divide', /^diviser/],
    // Review of 15/11/2026: rare, dated or wrong first senses replaced by the common one.
    ['tasty', /^délicieux/], ['disparage', /^dénigrer/], ['entree', /^plat principal/], ['atm', /^distributeur/],
    ['grease', /^graisse/], ['pundit', /^expert/], ['sanguine', /^optimiste/], ['alienate', /aliéner/], ['demise', /^disparition/]]) {
    assert.match(translations[word][0].fr, common, word);
  }
});

// Decision of 22/10/2026: where the ranking could not decide, a review chose the common sense and its example
// (data/sources/sense-review.json). The build must show exactly that, for every reviewed word.
test('every reviewed word leads with its reviewed sense and shows its reviewed example, or none', () => {
  assert.ok(Object.keys(review).length > 500, 'the review covers the doubtful words');
  for (const [word, { fr, example }] of Object.entries(review)) {
    assert.equal(translations[word]?.[0].fr, fr, word);
    if (bySense(examples[word])) continue; // its senses and sentences were read again on 19/12/2026
    // No other Tatoeba sentence for them: their French words can look alike. Claude's are written for the sense.
    const list = firstSense(word, examples[word] ?? []);
    if (example === 'none') assert.ok(list.every((e) => e.source === 'claude'), `${word} : no example rather than a wrong one`);
    else {
      // Unless the second reading of 27/11/2026 found it shows another top line, and moved it there (slash: « The
      // Federal Reserve slashed interest rates » is « réduire fortement », not « taillader »).
      if (forALine(word, { source: example })) assert.ok(examples[word].some((e) => e.source === example), word);
      else assert.equal(list[0]?.source, example, word);
      // Realigned on 16/11/2026: the real sentences the review kept by name may follow.
      const kept = new Set(review[word].keep ?? []);
      assert.ok(list.slice(1).every((e) => e.source === 'claude' || kept.has(e.source)), `${word} : only its reviewed sentences and written ones`);
    }
  }
});

// Decision of 15/11/2026: the extra Tatoeba sentences show the card's first sense too, and say something new.
test('every extra Tatoeba sentence uses the sense shown first, and no two sentences of a card are near copies', () => {
  const words = (text) => new Set(text.toLowerCase().match(/[a-z]+/g) ?? []);
  for (const [word, list] of Object.entries(examples)) {
    const kept = new Set(review[word]?.keep ?? []); // read again by name in the realignment of 16/11/2026
    if (!bySense(list)) firstSense(word, list).slice(1).filter((e) => e.source.startsWith('tatoeba') && !kept.has(e.source)).forEach((e) => {
      assert.ok(usesSense(e.fr, translations[word][0]), `${word} : « ${e.fr} » is not « ${translations[word][0].fr} »`);
    });
    for (let a = 0; a < list.length; a++) {
      for (let b = a + 1; b < list.length; b++) {
        const [x, y] = [words(list[a].en), words(list[b].en)];
        const common = [...x].filter((w) => y.has(w)).length;
        assert.ok(common / new Set([...x, ...y]).size <= 0.5, `${word} : « ${list[a].en} » / « ${list[b].en} »`);
      }
    }
  }
});
