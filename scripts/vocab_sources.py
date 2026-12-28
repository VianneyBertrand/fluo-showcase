"""Shared helpers for the scripts that build the word data (translations, examples).

Sources kept in data/sources/ so the data can be rebuilt without downloading the big files again:
- fra-eng.zip: English-French sentence pairs from Tatoeba (CC BY 2.0 FR), https://www.manythings.org/anki/
- senses-enwiktionary.json.gz: the French translations of every English word, sense by sense, extracted from
  the English Wiktionary (CC BY-SA 4.0) by extract_enwiktionary.py
- examples-wiktionary.json: Wiktionary examples kept from the first extraction (CC BY-SA 4.0)
- sense-review.json: for the words the automatic ranking could not settle, the common sense and the example
  chosen by a review (Claude, spot-checked by hand); it overrides the ranking and the example choice
"""
import json
import re
import unicodedata
import zipfile
from pathlib import Path

from lemminflect import getAllInflections

DATA = Path(__file__).resolve().parent.parent / 'data'
SOURCES = DATA / 'sources'
TOKEN = re.compile(r"[A-Za-z]+")
REFLEXIVE = re.compile(r"^(se |s'|s’)")


def wanted_words():
    words = set()
    for name in ('words.json', 'subtitles-words.json'):
        words |= {w['word'] for w in json.loads((DATA / name).read_text())}
    return words


def forms_of(word):
    forms = {word.lower()}
    for inflections in getAllInflections(word).values():
        forms |= {f.lower() for f in inflections}
    return forms


def forms_index(words):
    """form -> words it can belong to (lost -> lose)."""
    index = {}
    for word in words:
        for form in forms_of(word):
            index.setdefault(form, set()).add(word)
    return index


def tatoeba_pairs():
    """(english, french, source, english tokens) for each Tatoeba pair."""
    with zipfile.ZipFile(SOURCES / 'fra-eng.zip') as archive:
        for line in archive.read('fra.txt').decode('utf-8').splitlines():
            en, fr, attribution = line.split('\t')
            source = 'tatoeba #' + re.search(r'#(\d+)', attribution).group(1)
            yield en, fr, source, list(TOKEN.finditer(en))


def stem(text):
    text = unicodedata.normalize('NFD', text.lower())
    return ''.join(c for c in text if unicodedata.category(c) != 'Mn')


def roots(french_words):
    """Start of each French word, enough to match its conjugated or plural forms (stimuler -> stimul).
    A reflexive verb is matched on the verb, not on its pronoun (se demander -> demand: "je me demande")."""
    found = []
    for word in french_words:
        bare = REFLEXIVE.sub('', stem(word).strip())
        first = bare.split()[0] if bare else ''
        root = first[: max(4, len(first) - 3)]
        if len(root) >= 3:
            found.append(re.compile(r'\b' + re.escape(root)))
    return found


def mentions(sentence_stem, patterns):
    return any(p.search(sentence_stem) for p in patterns)


def sense_review():
    """word -> {"was": Wiktionary French of the common sense, "fr": French shown, "sense": English gloss,
    "example": "tatoeba #id" | "wiktionnaire" | "none"}. Empty until the review file exists."""
    path = SOURCES / 'sense-review.json'
    return json.loads(path.read_text()) if path.exists() else {}
