"""Builds data/examples.json: up to five English sentences per word, with their French translations, illustrating
the sense shown first on the card (data/translations.json, so build the translations first).
{"weep": [{"en": ..., "fr": ..., "at": [start, end], "source": "tatoeba #123" | "wiktionnaire" | "claude"}, ...]}

Several sentences, not one (decisions of 15/11/2026, three, and 16/11/2026, five): one glossed sentence adds
nothing measurable to the word and its translation, several teach what goes with the word (Webb 2007; Webb &
Kagimoto 2009).

The first sentence, in order of preference:
1. a Tatoeba sentence (CC BY 2.0 FR) whose French side uses the first sense's words, 5 to 20 words long;
2. a translated Wiktionary example (CC BY-SA 4.0, data/sources/examples-wiktionary.json);
3. any Tatoeba sentence containing the word or one of its forms (lose -> lost);
4. an untranslated Wiktionary example of at most 12 words.
Within a level, 5 to 12 words beat 13 to 20, then the closest to 8 words wins. Wiktionary's maintenance note
"La traduction en français de l'exemple manque" is not a translation; long untranslated quotes are dropped.
When the chosen example clearly uses another sense than the first one (slide: "glissaient", not "diapositive"),
that sense moves to the front of data/translations.json, so the card and its example always agree.
The words of data/sources/sense-review.json take the reviewed example (or none), and keep their reviewed sense.

Then, up to five in all:
- other Tatoeba sentences whose French side uses the first sense's words (never for the reviewed words, whose
  French words can look alike, except those the review kept by name: "keep"), shortest first, never one too
  close to a sentence already chosen;
- sentences written by Claude for that sense (data/sources/examples-claude.json), used only while the card's
  first sense is still the one they were written for. Their bold word is found here, among the word's forms.
`--needs file.json` writes the words still short of three sentences, with their sense and sentences, to write.

One sentence per top line (decision of 27/11/2026): a card whose top lines (data/natures.json) give several senses
shows one sentence for each, in the order of the lines, then fills the remaining places with sentences of the
sense the card's sentences followed until then (the first sense of data/translations.json, the "primary" line).
outlet: exutoire, magasin d'usine, prise de courant, exutoire, exutoire. Lines with the same French are one line.
The sentence of each other line was chosen by Claude among Tatoeba candidates, or written by Claude when none fitted,
then read again by a second reader that only removed the wrong ones (data/sources/examples-lines.json:
{word: {line French: {"source": "tatoeba #id"} | {"source": "claude", "en", "fr"} | {"none": reason}}}), used while that line exists. "none": an insult
or a doubtful line, left without a sentence.
Each sentence of a card with top lines says which line it shows: "line", the index in data/natures.json.
`--lines-needs file.json` writes the lines still without a sentence, with Tatoeba candidates, to choose or write.

Several senses, two sentences each (decision of 19/12/2026, docs/specs/2026-12-19-phrases-par-sens.md): a word written
in data/sources/senses-claude.json and read again in data/sources/senses-review.json shows its senses in their order,
each with at least two sentences the second reader kept, ten sentences at most, each with "meaning" (the sense's French).
Such a word no longer follows the top lines. A sense left with fewer than two sentences is not shown and is listed by
`--senses-needs`, with the words to prepare: `--senses-needs file.json word ...` writes, for each word, its card, its
senses, its sentences and up to 20 varied Tatoeba candidates, for Claude to write its senses from.

Usage: python scripts/build_examples.py   (works from data/sources/, no download needed)
       python scripts/build_examples.py --needs needs.json
       python scripts/build_examples.py --lines-needs lines-needs.json
       python scripts/build_examples.py --senses-needs senses-needs.json treat a able ...
"""
import json
import re
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
from vocab_sources import DATA, SOURCES, TOKEN, wanted_words, forms_of, forms_index, tatoeba_pairs, stem, roots, mentions, sense_review  # noqa: E402

IDEAL, SHORT, LONGEST, UNTRANSLATED_MAX = 8, 12, 20, 12
WANTED = 5  # sentences per word (3 until 16/11/2026)
KEPT = 40  # Tatoeba candidates kept per word for the extra sentences
TOO_CLOSE = 0.5  # share of words in common above which two sentences say the same thing
LINES_FILE = SOURCES / 'examples-lines.json'
SENSES_FILE = SOURCES / 'senses-claude.json'
SENSES_REVIEW = SOURCES / 'senses-review.json'
MOST = 10  # sentences per word shown by sense (decision of 19/12/2026)
AT_LEAST = 2  # sentences per sense
SENSE_CANDIDATES = 20  # Tatoeba candidates offered per word to write its senses from
MISSING = re.compile(r'traduction en fran.ais de l.exemple manque', re.IGNORECASE)


def length_score(n):
    return (0 if n <= SHORT else 1, abs(n - IDEAL))


def too_close(a, b):
    ta, tb = {t.lower() for t in TOKEN.findall(a)}, {t.lower() for t in TOKEN.findall(b)}
    return len(ta & tb) / max(1, len(ta | tb)) > TOO_CLOSE


def bold(word, sentence):
    """[start, end] of the first whole word of the sentence that is a form of the word, or None."""
    forms = forms_of(word)
    for token in TOKEN.finditer(sentence):
        if token.group().lower() in forms:
            return [token.start(), token.end()]
    return None


LINK_WORDS = {'a', 'au', 'aux', 'de', 'du', 'des', 'd', 'en', 'le', 'la', 'les', 'l', 'un', 'une', 'faire', 'se', 's',
              'etre', 'tres', 'grand', 'petit', 'bien', 'mal', 'plus', 'quelque', 'quelqu'}
CANDIDATES = 4  # Tatoeba sentences offered per line to choose from


def distinct_lines(lines):
    """[(index in natures.json, French)] of the top lines, one per French (yellow: jaune, adjective and noun)."""
    seen, found = set(), []
    for i, line in enumerate(lines):
        if line.get('fr') and line['fr'] not in seen:
            seen.add(line['fr'])
            found.append((i, line['fr']))
    return found


def line_patterns(french):
    """(whole-part patterns, root patterns) of a line's French: « prise de courant » -> the whole part, and « prise »."""
    whole, root = [], []
    for part in re.split(r'[,;/()]', stem(french)):
        tokens = [t for t in re.findall(r"[a-z]+", part) if t not in LINK_WORDS and len(t) >= 3]
        if not tokens:
            continue
        if len(part.split()) > 1:
            whole.append(re.compile(r'\b' + r'\W+(\w+\W+){0,2}'.join(re.escape(t) for t in re.findall(r"[a-z]+", part.strip()))))
        root.append(re.compile(r'\b' + re.escape(tokens[0][: max(4, len(tokens[0]) - 3)])))
    return whole, root


def primary_line(lines, first_fr):
    """Index (in natures.json) of the top line the card's first sense is, the first line when none is."""
    first = {p.pattern for p in roots(first_fr.split(', '))}
    for i, french in lines:
        if first & {p.pattern for p in roots(french.split(', '))}:
            return i
    return lines[0][0] if lines else 0


def main(needs_file=None, lines_needs_file=None, senses_needs=None):
    words = wanted_words()
    translations = json.loads((DATA / 'translations.json').read_text())
    wiktionary = json.loads((SOURCES / 'examples-wiktionary.json').read_text())
    first_sense = {w: roots(senses[0]['fr'].split(', ')) for w, senses in translations.items()}
    review = sense_review()
    chosen = {w: r['example'] for w, r in review.items()}  # reviewed: only that example, or none
    # Reviewed words whose other real sentences were read again too (realignment of 16/11/2026): those, and only those.
    keep = {w: set(r.get('keep', [])) for w, r in review.items() if r.get('keep')}

    index = forms_index(words)
    best = {}  # word -> (score, example)
    pool = {}  # word -> [(length score, example, French stem)]: the shortest sentences, for the extra ones
    for en, fr, source, tokens in tatoeba_pairs():
        if not 5 <= len(tokens) <= LONGEST:
            continue
        fr_stem = stem(fr)
        seen = set()
        for token in tokens:
            for word in index.get(token.group().lower(), ()):
                if word in seen:
                    continue
                seen.add(word)
                example = {'en': en, 'fr': fr, 'at': [token.start(), token.end()], 'source': source}
                if word not in chosen or source in keep.get(word, ()):
                    candidates = pool.setdefault(word, [])
                    candidates.append((length_score(len(tokens)), example, fr_stem))
                    if len(candidates) > 2 * KEPT:
                        candidates.sort(key=lambda c: c[0])
                        del candidates[KEPT:]
                if word in chosen and chosen[word] != source:
                    continue
                level = 1 if mentions(fr_stem, first_sense.get(word, [])) else 3
                score = (level, *length_score(len(tokens)))
                if word not in best or score < best[word][0]:
                    best[word] = (score, example)

    for word, example in wiktionary.items():
        if word not in words or chosen.get(word, 'wiktionnaire') != 'wiktionnaire':
            continue
        fr = '' if MISSING.search(example.get('fr', '')) else example.get('fr', '')
        n = len(example['en'].split())
        if fr:
            score = (2, *length_score(n))
        elif n <= UNTRANSLATED_MAX:
            score = (4, *length_score(n))
        else:
            continue
        if word not in best or score < best[word][0]:
            best[word] = (score, {**example, 'fr': fr})

    examples = {word: example for word, (_, example) in sorted(best.items())}

    # A real sentence that clearly uses another sense outweighs the ranking: that sense leads the card.
    promoted = 0
    for word, example in examples.items():
        senses, fr = translations.get(word, []), stem(example.get('fr', ''))
        if len(senses) < 2 or not fr or word in chosen or mentions(fr, first_sense[word]):
            continue
        used = [s for s in senses[1:] if mentions(fr, roots(s['fr'].split(', ')))]
        # Two senses can share a root (poignée, poigne): the one whose whole word is in the sentence wins.
        exact = [s for s in used if any(re.search(r'\b' + re.escape(stem(w)) + r'\b', fr) for w in s['fr'].split(', '))]
        shown = (exact or used or [None])[0]
        if shown:
            translations[word] = [shown] + [s for s in senses if s is not shown]
            promoted += 1
    (DATA / 'translations.json').write_text(json.dumps(translations, ensure_ascii=False) + '\n')

    # The sentences chosen or written for the other top lines (decision of 27/11/2026).
    natures = json.loads((DATA / 'natures.json').read_text())
    line_written = json.loads(LINES_FILE.read_text()) if LINES_FILE.exists() else {}
    sense_written = json.loads(SENSES_FILE.read_text()) if SENSES_FILE.exists() else {}
    senses_review = json.loads(SENSES_REVIEW.read_text()) if SENSES_REVIEW.exists() else {}
    wanted_sources = {pick['source'] for picks in line_written.values() for pick in picks.values()
                      if pick.get('source', '').startswith('tatoeba')}
    wanted_sources |= {x['source'] for senses in sense_written.values() for sense in senses for x in sense['sentences']
                       if x.get('source', '').startswith('tatoeba')}
    tatoeba_by_source = {source: (en, fr) for en, fr, source, _ in tatoeba_pairs() if source in wanted_sources}
    lines_needs = {}

    def by_line(word, lines, primary, kept, picks, by_source, needs_out):
        """One sentence per top line, in their order, then the primary line's other sentences (outlet: exutoire,
        magasin d'usine, prise de courant, exutoire, exutoire)."""
        chosen = {}  # line -> the sentence read twice for it, None for a line left without one
        for i, french in lines:
            pick = picks.get(french) if i != primary else None
            if i == primary or (pick and 'none' in pick):  # 'none': an insult the reader chose not to illustrate
                chosen[i] = None
                continue
            example = None
            if pick and pick['source'] in by_source:
                en, fr = by_source[pick['source']]
                example = {'en': en, 'fr': fr, 'source': pick['source']}
            elif pick and pick['source'] == 'claude':
                example = {'en': pick['en'], 'fr': pick['fr'], 'source': 'claude'}
            at = example and bold(word, example['en'])
            if at:
                chosen[i] = {**example, 'at': at, 'line': i}
        # A sentence of the first sense that is (nearly) the one read for another line shows that line: it moves.
        rest = [k for k in kept if not any(c and too_close(k['en'], c['en']) for c in chosen.values())]
        ordered = []
        for i, _ in lines:
            if i == primary:
                if rest:
                    ordered.append({**rest.pop(0), 'line': i})
            elif chosen.get(i) and not any(too_close(chosen[i]['en'], k['en']) for k in ordered):
                ordered.append(chosen[i])
            elif i not in chosen or chosen[i]:
                needs_out.setdefault(word, []).append(i)
        for example in rest:
            if len(ordered) < WANTED and not any(too_close(example['en'], k['en']) for k in ordered):
                ordered.append({**example, 'line': primary})
        return ordered

    # Up to five sentences: more Tatoeba ones of the card's first sense (as it stands now), then Claude's.
    written = json.loads((SOURCES / 'examples-claude.json').read_text()) if (SOURCES / 'examples-claude.json').exists() else {}
    sentences, needs, from_tatoeba, from_claude = {}, {}, 0, 0
    short_senses, shown_by_sense = {}, 0
    for word in sorted(words):
        first = (translations.get(word) or [{}])[0]
        kept = [examples[word]] if word in examples else []
        patterns = roots((first.get('fr') or '').split(', '))
        for _, example, fr_stem in sorted(pool.get(word, []), key=lambda c: c[0]):
            if len(kept) == WANTED:
                break
            right = example['source'] in keep[word] if word in keep else mentions(fr_stem, patterns)
            if right and not any(too_close(example['en'], k['en']) for k in kept):
                kept.append(example)
                from_tatoeba += 1
        mine = written.get(word)
        if mine and mine.get('fr') == first.get('fr'):
            for sentence in mine['sentences']:
                at = bold(word, sentence['en'])
                if len(kept) == WANTED or not at or not sentence.get('fr'):
                    continue
                if not any(too_close(sentence['en'], k['en']) for k in kept):
                    kept.append({'en': sentence['en'], 'fr': sentence['fr'], 'at': at, 'source': 'claude'})
                    from_claude += 1
        lines = distinct_lines(natures.get(word, []))
        if kept and len(lines) > 1:
            kept = by_line(word, lines, primary_line(lines, first.get('fr') or ''), kept, line_written.get(word, {}),
                           tatoeba_by_source, lines_needs)
        if word in sense_written and word in senses_review:
            grouped = by_sense(word, sense_written[word], senses_review[word], tatoeba_by_source, short_senses)
            if grouped:
                kept = grouped
                shown_by_sense += 1
        if kept:
            sentences[word] = kept
        if 'meaning' in (kept or [{}])[0]:
            continue
        if len(kept) < WANTED and first.get('fr'):
            needs[word] = {'fr': first['fr'], 'sense': first.get('sense') or '', 'have': [k['en'] for k in kept],
                           'write': WANTED - len(kept)}
    (DATA / 'examples.json').write_text(json.dumps(sentences, ensure_ascii=False) + '\n')
    if needs_file:
        Path(needs_file).write_text(json.dumps(needs, ensure_ascii=False, indent=0) + '\n')
    if lines_needs_file:
        write_lines_needs(lines_needs_file, lines_needs, natures, sentences, index)
    if senses_needs:
        write_senses_needs(*senses_needs, natures, translations, sentences, index, short_senses)
    levels = [score[0] for score, _ in best.values()]
    full = sum(len(v) == WANTED for v in sentences.values())
    print(f'{len(examples)} mots avec un premier exemple sur {len(words)} : '
          + ', '.join(f'niveau {lv} : {levels.count(lv)}' for lv in (1, 2, 3, 4))
          + f' ; {promoted} mots dont le sens de l\'exemple passe en tête ; {from_tatoeba} phrases Tatoeba en plus,'
          f' {from_claude} rédigées ; {full} mots avec {WANTED} phrases ; {len(needs)} mots à compléter'
          f' ({sum(n["write"] for n in needs.values())} phrases) ; {sum(map(len, lines_needs.values()))} lignes du haut'
          f' sans phrase, sur {len(lines_needs)} fiches ; {shown_by_sense} mots par sens,'
          f' {sum(map(len, short_senses.values()))} sens à compléter sur {len(short_senses)} mots')


def by_sense(word, senses, verdicts, by_source, short_out):
    """The sentences of a word shown by sense (decision of 19/12/2026): the senses the second reader kept, in their
    order, each with the sentences it kept (a Tatoeba one still in the corpus, the word in bold, a French side, never a
    near copy of another); a sense left with fewer than AT_LEAST is not shown and goes to short_out. Then two sentences
    per sense first, five senses at most, and the others' remaining sentences in order until MOST."""
    groups = []
    for i, sense in enumerate(senses):
        verdict = verdicts[i] if i < len(verdicts) else {}
        if not verdict.get('ok'):
            continue
        group = []
        for j, sentence in enumerate(sense.get('sentences', [])):
            if not (verdict.get('sentences') or [])[j:j + 1] == [True]:
                continue
            if sentence.get('source', '').startswith('tatoeba'):
                if sentence['source'] not in by_source:
                    continue
                en, fr = by_source[sentence['source']]
                example = {'en': en, 'fr': fr, 'source': sentence['source']}
            else:
                example = {'en': sentence.get('en', ''), 'fr': sentence.get('fr', ''), 'source': 'claude'}
            at = bold(word, example['en'])
            if not at or not example['fr'] or any(too_close(example['en'], k['en']) for g in groups + [group] for k in g):
                continue
            group.append({**example, 'at': at, 'meaning': sense['fr']})
        if len(group) >= AT_LEAST:
            groups.append(group)
        else:
            short_out.setdefault(word, []).append({'sense': sense['fr'], 'gloss': sense.get('gloss', ''), 'kept': len(group)})
    groups = groups[: MOST // AT_LEAST]
    room = MOST - AT_LEAST * len(groups)
    shown = []
    for group in groups:
        extra = min(room, len(group) - AT_LEAST)
        room -= extra
        shown += group[: AT_LEAST + extra]
    return shown


def write_senses_needs(path, words, natures, translations, sentences, index, short_senses):
    """For each word to prepare: its card's top lines, its dictionary senses, its sentences now, the senses still short
    of sentences, and up to SENSE_CANDIDATES Tatoeba sentences, the most varied French first (a new French word is
    likely a new sense), never one too close to another."""
    wanted = set(words)
    found = {}  # word -> [(length score, example, French words)]
    for en, fr, source, tokens in tatoeba_pairs():
        if not 5 <= len(tokens) <= LONGEST:
            continue
        for word in {w for t in tokens for w in index.get(t.group().lower(), ()) if w in wanted}:
            found.setdefault(word, []).append((length_score(len(tokens)), {'source': source, 'en': en, 'fr': fr},
                                               set(re.findall(r"[a-z]{4,}", stem(fr)))))
    out = []
    for word in words:
        pool = sorted(found.get(word, []), key=lambda c: c[0])
        chosen, french_seen = [], set()
        while pool and len(chosen) < SENSE_CANDIDATES:
            # The candidate bringing the most French words not seen yet, the shortest among equals.
            best = max(range(len(pool)), key=lambda k: (len(pool[k][2] - french_seen), -k))
            _, example, french = pool.pop(best)
            if not any(too_close(example['en'], c['en']) for c in chosen):
                chosen.append(example)
                french_seen |= french
        out.append({'word': word, 'card': [f"{l['nature']} : {l['fr']}" for l in natures.get(word, [])],
                    'dictionary': [s['fr'] + (f" ({s['sense']})" if s.get('sense') else '') for s in translations.get(word, [])][:6],
                    'now': [s['en'] for s in sentences.get(word, [])], 'short': short_senses.get(word, []),
                    'candidates': chosen})
    Path(path).write_text(json.dumps(out, ensure_ascii=False, indent=0) + '\n')


def write_lines_needs(path, lines_needs, natures, sentences, index):
    """The top lines still without a sentence, each with up to CANDIDATES Tatoeba sentences whose French seems to use
    that line (the whole expression first), never one too close to the card's sentences or to another candidate."""
    patterns = {(word, i): line_patterns(natures[word][i]['fr']) for word, lines in lines_needs.items() for i in lines}
    found = {}  # (word, line) -> [(rank, example)]
    for en, fr, source, tokens in tatoeba_pairs():
        if not 5 <= len(tokens) <= LONGEST:
            continue
        fr_stem = stem(fr)
        for word in {w for t in tokens for w in index.get(t.group().lower(), ()) if w in lines_needs}:
            for i in lines_needs[word]:
                whole, root = patterns[(word, i)]
                level = 0 if mentions(fr_stem, whole) else 1 if mentions(fr_stem, root) else None
                if level is not None:
                    found.setdefault((word, i), []).append(((level, *length_score(len(tokens))), {'source': source, 'en': en, 'fr': fr}))
    out = []
    for word, lines in sorted(lines_needs.items()):
        for i in lines:
            chosen = []
            for _, example in sorted(found.get((word, i), []), key=lambda c: c[0]):
                if len(chosen) == CANDIDATES:
                    break
                # A sentence already on the card may be the one for this line: it moves there, it is not a near copy.
                others = [k for k in sentences.get(word, []) if k['en'] != example['en']]
                if not any(too_close(example['en'], k['en']) for k in chosen + others):
                    chosen.append(example)
            line = natures[word][i]
            out.append({'word': word, 'line': line['fr'], 'nature': line['nature'], 'sense': line.get('sense', ''),
                        'card': [f"{l['nature']} : {l['fr']}" for l in natures[word]],
                        'shown': [s['en'] for s in sentences.get(word, [])][:2], 'candidates': chosen})
    Path(path).write_text(json.dumps(out, ensure_ascii=False, indent=0) + '\n')


if __name__ == '__main__':
    flag = sys.argv[1:2]
    main(sys.argv[2] if flag == ['--needs'] else None, sys.argv[2] if flag == ['--lines-needs'] else None,
         (sys.argv[2], sys.argv[3:]) if flag == ['--senses-needs'] else None)
