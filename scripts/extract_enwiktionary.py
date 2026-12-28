"""Extracts data/sources/senses-enwiktionary.json.gz from the English Wiktionary (kaikki.org): for every
English word (single word, letters only), every sense that has French translations, in Wiktionary's order,
with its English gloss. All words, not only the current lists, so that a change of list never needs the
523 MB download again (decision of 21/10/2026). build_translations.py then works from this file.

Usage (the 523 MB source is read compressed and not kept):
    python scripts/extract_enwiktionary.py kaikki.org-dictionary-English.jsonl.gz
Source: https://kaikki.org/dictionary/English/ (CC BY-SA 4.0)
"""
import gzip
import json
import re
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
from vocab_sources import SOURCES  # noqa: E402

WORD = re.compile(r'[a-z]+')
CAPITALISED = re.compile(r'[A-Z][a-z]+')

SKIP_POS = {'character', 'symbol', 'name', 'prefix', 'suffix', 'infix', 'interfix', 'circumfix', 'punct', 'affix'}
MAX_WORDS = 3
# English usage notes that the tables sometimes store as translations ("or, informally", "comp.").
NOTE = re.compile(r'^(or|and|informally|informal|colloquial|comp\.|.*\busage\b.*)$', re.IGNORECASE)


def clean(word):
    """Drops table noise: notes, sentences, and gender letters glued to the word ("tacle m plaquage")."""
    if any(c in word for c in '!?:;()') or len(word.split()) > 4:
        return None
    word = re.sub(r'\s+[mf](?=\s|$)', ',', word).split(',')[0].strip()
    return None if not word or NOTE.match(word) else word


def french_by_sense(entry):
    tables = list(entry.get('translations', []))
    for sense in entry.get('senses', []):
        tables += sense.get('translations', [])
    senses = {}
    for t in tables:
        word = clean(t.get('word') or '') if t.get('lang_code') == 'fr' else None
        if not word:
            continue
        words = senses.setdefault((t.get('sense') or '').strip(), [])
        if len(words) < MAX_WORDS and word not in words:
            words.append(word)
    return [[gloss, words] for gloss, words in senses.items()]


def main(source):
    # Days and months are capitalised in Wiktionary, lowercase in the lists: kept apart, as a fallback.
    found = {'senses': {}, 'capitalised': {}}
    with gzip.open(source, 'rt', encoding='utf-8') as lines:
        for line in lines:
            entry = json.loads(line)
            raw = entry.get('word') or ''
            if WORD.fullmatch(raw):
                kind, word = 'senses', raw
            elif CAPITALISED.fullmatch(raw):
                kind, word = 'capitalised', raw.lower()
            else:
                continue
            if entry.get('pos') in SKIP_POS:
                continue
            senses = french_by_sense(entry)
            if senses:
                found[kind].setdefault(word, []).extend([entry['pos'], gloss, words] for gloss, words in senses)
    SOURCES.mkdir(exist_ok=True)
    with gzip.open(SOURCES / 'senses-enwiktionary.json.gz', 'wt', encoding='utf-8') as out:
        json.dump(found, out, ensure_ascii=False)
    print(f"{len(found['senses'])} mots avec des sens traduits, {len(found['capitalised'])} en majuscule seulement")


if __name__ == '__main__':
    main(sys.argv[1])
