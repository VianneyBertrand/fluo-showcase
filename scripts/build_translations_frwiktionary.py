"""Builds data/translations-frwiktionary.json (fallback of build_translations.py): a short French translation for each word of the two lists,
taken from the French Wiktionary (English words described in French), as extracted by kaikki.org.

Up to three senses per word, the first of each part of speech, in Wiktionary's order.
Wiktionary content is under CC BY-SA 4.0: the page credits it where translations are shown.

Usage (outside the project, the source file is not committed):
    python scripts/build_translations.py kaikki.org-dictionary-Anglais.jsonl
Source: https://kaikki.org/frwiktionary/Anglais/
"""
import json
import sys
from pathlib import Path

DATA = Path(__file__).resolve().parent.parent / 'data'
SKIP_POS = {'character', 'symbol', 'name', 'prefix', 'suffix', 'infix', 'interfix', 'circumfix'}
MAX_SENSES = 3
MAX_LENGTH = 90
# Glosses that point to another word instead of translating this one.
UNHELPFUL = ('Participe', 'Pluriel de', 'Prétérit', 'Variante', 'Définition manquante', 'Troisième personne',
             'Ancienne orthographe', 'Forme alternative')


def main(source):
    wanted = set()
    for name in ('words.json', 'subtitles-words.json'):
        wanted |= {w['word'] for w in json.loads((DATA / name).read_text())}

    # Days and months are capitalised proper nouns in Wiktionary, lowercase in the lists: the capitalised
    # entry is only a fallback, so that "may" stays the modal verb and not the month.
    lookup = {w: w for w in wanted} | {w.capitalize(): w for w in wanted if w.capitalize() not in wanted}
    senses, fallback = {}, {}
    with open(source, encoding='utf-8') as lines:
        for line in lines:
            entry = json.loads(line)
            word = lookup.get(entry.get('word'))
            if word is None:
                continue
            capitalised = entry['word'] != word
            if entry.get('pos') in SKIP_POS - ({'name'} if capitalised else set()):
                continue
            for sense in entry.get('senses', []):
                gloss = (sense.get('glosses') or [''])[0].strip()
                if gloss and not gloss.startswith(UNHELPFUL):
                    found = (fallback if capitalised else senses).setdefault(word, [])
                    if len(found) < MAX_SENSES and gloss not in found:
                        found.append(gloss[:MAX_LENGTH].rstrip() + ('…' if len(gloss) > MAX_LENGTH else ''))
                    break  # first sense of each part of speech only
    for word, found in fallback.items():
        senses.setdefault(word, found)

    out = DATA / 'translations-frwiktionary.json'
    out.write_text(json.dumps(dict(sorted(senses.items())), ensure_ascii=False) + '\n')
    print(f'{len(senses)} mots traduits sur {len(wanted)}')


if __name__ == '__main__':
    main(sys.argv[1])
