"""Extracts data/sources/synonyms-enwiktionary.json.gz from the English Wiktionary (kaikki.org): for every English
word (single word, letters only) that has synonyms or antonyms, each entry as Wiktionary writes it:
{"grasp": [["verb", [linked...], [[gloss, synonyms, antonyms, labels], ...]], ...]}.
- linked: the synonyms and antonyms listed under the entry rather than under a sense, ["syn" | "ant", word, the
  sense they name or "", their tags, "thesaurus" when they come from the word's Thesaurus page], as in grasp:
  (grip) clasp, (understand) comprehend, fathom.
- each sense: its gloss, its synonyms and antonyms (word, or [word, tags] when tagged, "thesaurus" among the tags
  when they come from a Thesaurus page), and the senses of the
  French translation tables attached to it, which tie it to the card's sense when they exist.
Only one-word synonyms (the lists have no phrases); every sense kept, even without synonyms, so that the build
never gives a sense the synonyms of another. All words, not only the current lists, like extract_enwiktionary.py
(decision of 22/10/2026).

Usage (the 523 MB source is read compressed and not kept):
    python scripts/extract_synonyms.py kaikki.org-dictionary-English.jsonl.gz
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
ONE_WORD = re.compile(r'[A-Za-z]+')
SKIP_POS = {'character', 'symbol', 'name', 'prefix', 'suffix', 'infix', 'interfix', 'circumfix', 'punct', 'affix'}
MAX_GLOSS = 200


def related(items):
    found = []
    for item in items or []:
        word = item.get('word') or ''
        tags = (item.get('tags') or []) + (['thesaurus'] if (item.get('source') or '').startswith('Thesaurus:') else [])
        if ONE_WORD.fullmatch(word) and word not in [f if isinstance(f, str) else f[0] for f in found]:
            found.append([word, tags] if tags else word)
    return found


def linked(entry):
    found = []
    for kind, key in (('syn', 'synonyms'), ('ant', 'antonyms')):
        for item in entry.get(key) or []:
            word = item.get('word') or ''
            if ONE_WORD.fullmatch(word):
                found.append([kind, word, (item.get('sense') or '').strip(), item.get('tags') or [],
                              'thesaurus' if (item.get('source') or '').startswith('Thesaurus:') else ''])
    return found


def main(source):
    found = {}
    with gzip.open(source, 'rt', encoding='utf-8') as lines:
        for line in lines:
            entry = json.loads(line)
            raw = entry.get('word') or ''
            if not (WORD.fullmatch(raw) or CAPITALISED.fullmatch(raw)) or entry.get('pos') in SKIP_POS:
                continue
            senses = []
            for sense in entry.get('senses') or []:
                gloss = ((sense.get('glosses') or [''])[-1] or '')[:MAX_GLOSS]
                labels = sorted({(t.get('sense') or '').strip() for t in sense.get('translations') or []
                                 if t.get('lang_code') == 'fr'} - {''})
                senses.append([gloss, related(sense.get('synonyms')), related(sense.get('antonyms')), labels])
            entry_linked = linked(entry)
            if entry_linked or any(s[1] or s[2] for s in senses):
                found.setdefault(raw, []).append([entry['pos'], entry_linked, senses])
    SOURCES.mkdir(exist_ok=True)
    with gzip.open(SOURCES / 'synonyms-enwiktionary.json.gz', 'wt', encoding='utf-8') as out:
        json.dump(found, out, ensure_ascii=False)
    print(f'{len(found)} mots avec des synonymes ou des antonymes')


if __name__ == '__main__':
    main(sys.argv[1])
