"""Extracts from Open English WordNet the synonyms and antonyms of the words of the two lists, sense by sense,
into data/sources/synonyms-oewn.json.gz: {"grasp": [["verb", "get the meaning of something", ["comprehend",
"apprehend"], []], ...]}. Done once; the build (build_synonyms.py) works from the extract.

Open English WordNet 2025, CC BY 4.0, https://en-word.net (JSON edition:
https://en-word.net/static/english-wordnet-2025-json.zip, unzipped). A sense is a synset: its other members are
the synonyms; the antonyms are given sense to sense. Only single words are kept (the lists hold no phrases).

Usage: python scripts/extract_oewn.py path/to/english-wordnet-2025-json
"""
import gzip
import json
import sys
from pathlib import Path

DATA = Path(__file__).resolve().parent.parent / 'data'
POS = {'n': 'noun', 'v': 'verb', 'a': 'adj', 's': 'adj', 'r': 'adv'}  # Wiktionary's names; homographs are keyed n-1, n-2


def lemma(sense_key):
    return sense_key.split('%')[0]


def single(words, own):
    kept = []
    for w in words:
        w = w.lower()
        if w != own and w.isalpha() and w not in kept:
            kept.append(w)
    return kept


def main(folder):
    folder = Path(folder)
    listed = set()
    for name in ('words.json', 'subtitles-words.json'):
        listed |= {w['word'] for w in json.loads((DATA / name).read_text())}
    synsets, entries = {}, {}
    for path in sorted(folder.glob('*.json')):
        if path.name.startswith('entries-'):
            for key, value in json.loads(path.read_text()).items():
                entries.setdefault(key.lower(), []).append(value)
        elif path.name != 'frames.json':
            synsets.update(json.loads(path.read_text()))
    extract = {}
    for word in sorted(listed):
        senses = []
        for entry in entries.get(word, []):
            for pos, value in entry.items():
                for sense in value.get('sense', []):
                    synset = synsets[sense['synset']]
                    syn = single(synset.get('members', []), word)
                    ant = single(map(lemma, sense.get('antonym', [])), word)
                    if syn or ant:
                        senses.append([POS[pos[0]], (synset.get('definition') or [''])[0], syn, ant])
        if senses:
            extract[word] = senses
    with gzip.open(DATA / 'sources' / 'synonyms-oewn.json.gz', 'wt', encoding='utf-8') as f:
        json.dump(extract, f, ensure_ascii=False, separators=(',', ':'))
    print(f'{len(extract)} mots des listes avec au moins un synonyme ou un antonyme dans Open English WordNet, sur {len(listed)}')


if __name__ == '__main__':
    main(sys.argv[1])
