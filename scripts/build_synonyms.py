"""Builds data/synonyms.json: for each word of the two lists, synonyms and antonyms of the sense shown first in
its card, {"big": {"syn": ["large", "huge"], "ant": ["small", "little"]}} (decisions of 22/10/2026):
- only of that sense: grasp "saisir, to grip" gets hold and grab, never comprehend, which is grasp "to understand";
- only words of the lists (the 10 000 most frequent), at most 3 synonyms and 2 antonyms, in Wiktionary's order:
  its editors put the closest first, where sorting by frequency put big's "long, full" before "large" and its
  antonym "minute" (the 60 seconds are frequent) before "small"; never a word tagged obsolete, archaic, dated,
  rare, dialectal, slang or offensive;
- a word without any keeps no line in its card;
- read again one by one (data/sources/synonym-review.json, Claude's verdicts of 22/10/2026, spot-checked): about
  one in six was wrong for the card's sense (treat: leech, dine: dinner, cattle: neat). A card only shows the
  candidates judged right; a new candidate (a new word, a changed translation) waits for the next review
  (--to-review lists them).

The sense: among Wiktionary's entries of the card's part of speech, the sense whose French translation table is
the card's, else whose gloss shares the most words with the card's English sense ("to grip" ~ "To grip; to take
hold"). It gets its own synonyms, then those listed under the entry that name it ("(grip) clasp"). Those listed
under the entry without naming a sense go with the sense named just before them on the same list ("(grip) clasp,
grip"), or, when none is named before them, to the entry's first sense if it has none of its own. Never those of
the Thesaurus pages: long lists in bulk, slang included (weed: broccoli; automobile: cage; happy: berserk).

Usage: python scripts/build_synonyms.py   (after build_translations.py; works from data/sources/)
       python scripts/build_synonyms.py --to-review candidates.json   (the candidates no review has judged yet)
"""
import gzip
import json
import re
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
from build_pronunciations import common_pos, shown  # noqa: E402

DATA = Path(__file__).resolve().parent.parent / 'data'
SOURCES = DATA / 'sources'
MAX = {'syn': 5, 'ant': 3}  # on the card, for its first sense
MAX_OTHER, MAX_IN_OTHER = 2, {'syn': 3, 'ant': 2}  # other senses of the card that get a line, and words on it
REVIEWED = {'syn': 6, 'ant': 4}  # candidates sent to each review, per word
# Tags that keep a synonym off a learner's card; the others (informal, US, UK, figuratively...) are fine.
UNWANTED = {'obsolete', 'archaic', 'dated', 'rare', 'dialectal', 'slang', 'vulgar', 'offensive', 'derogatory',
            'pejorative', 'poetic', 'literary', 'nonstandard', 'humorous', 'euphemistic', 'Internet', 'jargon',
            'thesaurus'}
STOP = set('a an the to of in on at by for with or and as be is it its one some something someone somebody '
           'see also any from into that this which who whom etc such especially usually often very more'.split())
TOKEN = re.compile(r'[a-z]+')


def keys(text):
    """Content words of a gloss, cut to their start so that grip, grips and gripping meet."""
    return {w[:5] for w in TOKEN.findall((text or '').lower()) if w not in STOP}


def plain(items):
    """Words of a sense's synonym list, without the unwanted tags."""
    for item in items:
        word, tags = (item, []) if isinstance(item, str) else item
        if not UNWANTED & set(tags):
            yield word


def common_sense(entries, first, pos):
    """(entry, index of the sense) that the card shows first, or None when no sense matches."""
    # fun "amusant" is the adjective: the synonyms of the noun (amusement) are not its own.
    candidates = [e for e in entries if e[0] == pos] if pos else entries
    label = first.get('sense') or ''
    for entry in candidates:
        for i, sense in enumerate(entry[2]):
            if label and label in map(shown, sense[3]):
                return entry, i
    wanted, best, best_score = keys(label), None, 0
    for entry in candidates:
        for i, sense in enumerate(entry[2]):
            score = len(wanted & keys(sense[0]))
            if score > best_score:
                best, best_score = (entry, i), score
    return best


def related(entry, i, label):
    pos, linked, senses = entry
    gloss, synonyms, antonyms, _ = senses[i]
    found = {'syn': list(plain(synonyms)), 'ant': list(plain(antonyms))}
    wanted = keys(label) | keys(gloss)
    named, unnamed = '', {'syn': [], 'ant': []}
    for kind, word, names, tags, source in linked:
        if source == 'thesaurus' or UNWANTED & set(tags):
            continue
        named = names or named
        if named and keys(named) & wanted:
            found[kind].append(word)
        elif not named:
            unnamed[kind].append(word)
    for kind in found:
        if not found[kind] and i == 0:
            found[kind] = unnamed[kind]
    return found


def candidates(word, entries, first, senses, listed):
    """All the synonyms and antonyms that Wiktionary gives to one sense of the card, in its order; None when that
    sense is not found in Wiktionary. Returns (kind -> words, the (entry, sense index) matched)."""
    match = common_sense(entries, first, common_pos(word, first, senses))
    if not match:
        return None
    found = related(*match, first.get('sense') or '')
    kept = {}
    for kind, words in found.items():
        # A word in the lists, not the word itself, never both a synonym and an antonym.
        others = set(found['ant' if kind == 'syn' else 'syn'])
        chosen = []
        for w in map(str.lower, words):
            if w in listed and w != word and w not in others and w not in chosen:
                chosen.append(w)
        if chosen:
            kept[kind] = chosen
    return kept, (id(match[0]), match[1])


def wordnet(word, pos, label, oewn, listed):
    """What Open English WordNet says of the word, for the card's part of speech (any when unknown):
    - given: kind -> every list word it gives, all senses together: a second voice for Wiktionary's candidates;
    - proposed: kind -> the words of the sense closest to the card's (its definition shares the most words with
      the card's English sense; the first sense of that part of speech when none does): candidates of its own,
      for the review."""
    senses = [s for s in oewn.get(word, []) if pos is None or s[0] == pos]
    given = {'syn': [], 'ant': []}
    for _, _, syn, ant in senses:
        for kind, words in (('syn', syn), ('ant', ant)):
            given[kind] += [w for w in words if w in listed and w != word and w not in given[kind]]
    proposed = {'syn': [], 'ant': []}
    if senses:
        wanted = keys(label)
        best = max(senses, key=lambda s: len(wanted & keys(s[1])))  # max keeps the first of equals
        for kind, words in (('syn', best[2]), ('ant', best[3])):
            proposed[kind] = [w for w in words if w in listed and w != word]
    return given, proposed


def review():
    """word -> {"syn": {candidate: right?}, "ant": {...}}. Empty until the review file exists."""
    path = SOURCES / 'synonym-review.json'
    return json.loads(path.read_text()) if path.exists() else {}


def main(to_review=None):
    listed = set()  # the words of the two lists
    for name in ('words.json', 'subtitles-words.json'):
        listed |= {w['word'] for w in json.loads((DATA / name).read_text())}
    with gzip.open(SOURCES / 'synonyms-enwiktionary.json.gz', 'rt', encoding='utf-8') as f:
        source = json.load(f)
    with gzip.open(SOURCES / 'synonyms-oewn.json.gz', 'rt', encoding='utf-8') as f:
        oewn = json.load(f)
    with gzip.open(SOURCES / 'senses-enwiktionary.json.gz', 'rt', encoding='utf-8') as f:
        senses = json.load(f)['senses']
    translations = json.loads((DATA / 'translations.json').read_text())
    verdicts = review()

    synonyms, waiting, pending, agreed, others = {}, 0, {}, 0, 0
    for word in sorted(listed):
        cards = translations.get(word) or []
        if not cards:
            continue
        first = cards[0]
        entries = source.get(word) or (source.get(word.capitalize()) if word not in senses else None) or []
        pos = common_pos(word, first, senses)
        given, proposed = wordnet(word, pos, first.get('sense') or '', oewn, listed)
        found, main_sense = candidates(word, entries, first, senses, listed) or ({}, None)

        # The card's first sense. A candidate goes on the card when the review judged it right, or, not judged,
        # when both sources give it; Wiktionary's come first, in its order, then WordNet's own.
        kept, taken = {}, {word}
        for kind in ('syn', 'ant'):
            judged = verdicts.get(word, {}).get(kind, {})
            mine = found.get(kind, [])
            extra = [w for w in proposed[kind] if w not in mine and w not in found.get('ant' if kind == 'syn' else 'syn', [])]
            chosen, unjudged = [], []
            for w in mine + extra:
                if w in judged:
                    if judged[w]:
                        chosen.append(w)
                elif w in mine and w in given[kind]:
                    chosen.append(w)
                    agreed += 1
                elif len(unjudged) < REVIEWED[kind]:
                    unjudged.append(w)
            if unjudged:
                pending.setdefault(word, {'fr': first.get('fr'), 'sense': first.get('sense')})[kind] = unjudged
                waiting += len(unjudged)
            chosen = [w for w in chosen if w not in taken][: MAX[kind]]
            taken |= set(chosen)
            if chosen:
                kept[kind] = chosen

        # The card's other senses: Wiktionary says which sense a word belongs to, WordNet must give the word too.
        groups = []
        for card in cards[1:]:
            if len(groups) == MAX_OTHER or not entries:
                break
            got = candidates(word, entries, card, senses, listed)
            if not got or got[1] == main_sense:
                continue
            card_given, _ = wordnet(word, common_pos(word, card, senses), '', oewn, listed)
            group = {}
            for kind in ('syn', 'ant'):
                words = [w for w in got[0].get(kind, []) if w in card_given[kind] and w not in taken][: MAX_IN_OTHER[kind]]
                taken |= set(words)
                if words:
                    group[kind] = words
            if group:
                groups.append({'fr': card.get('fr'), **group})
        if groups:
            kept['other'] = groups
            others += 1
        if kept:
            synonyms[word] = kept

    if to_review:
        Path(to_review).write_text(json.dumps(pending, ensure_ascii=False, indent=1) + '\n')
        print(f'{len(pending)} mots à relire dans {to_review}, {waiting} candidats')
        return
    (DATA / 'synonyms.json').write_text(json.dumps(synonyms, ensure_ascii=False) + '\n')
    with_syn = sum('syn' in v for v in synonyms.values())
    with_ant = sum('ant' in v for v in synonyms.values())
    print(f'{len(synonyms)} mots avec synonymes ou antonymes sur {len(listed)} : {with_syn} avec synonymes, '
          f'{with_ant} avec antonymes, {others} avec ceux d\'un autre sens ; {agreed} candidats admis par accord des '
          f'deux sources ; {len(pending)} mots pas encore relus, {waiting} candidats en attente de relecture')


if __name__ == '__main__':
    main(sys.argv[2] if sys.argv[1:2] == ['--to-review'] else None)
