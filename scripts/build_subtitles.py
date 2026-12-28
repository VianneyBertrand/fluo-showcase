"""Builds data/subtitles-words.json: the 10,000 most frequent words of spoken American English,
ranked by how often they occur in film and TV subtitles (SUBTLEX-US, Brysbaert & New 2009).

Forms are grouped under one word (go, went, gone, going -> go) with lemminflect, using the
dominant part of speech given by SUBTLEX. A plural noun is grouped under its singular only when it is a real
plural of it and the singular is used too: pants, sunglasses or cola stay words of their own (bug of
21/10/2026: pants had become "pant", to gasp). Names and the pieces of split contractions are left out.

Usage (outside the project, the source file is not committed):
    pip install openpyxl lemminflect
    python scripts/build_subtitles.py "SUBTLEX-US frequency list with PoS and Zipf information.xlsx"
Source: https://osf.io/djpqz (SUBTLEX-US with PoS and Zipf information).
"""
import json
import re
import sys
from pathlib import Path

import openpyxl
from lemminflect import getLemma

SIZE = 10_000
BAND = 1_000
UPOS = {'Noun': 'NOUN', 'Verb': 'VERB', 'Adjective': 'ADJ', 'Adverb': 'ADV'}
# SUBTLEX splits "don't" into "don" + "t": these pieces are not words.
CONTRACTION_PIECES = {'don', 'doesn', 'didn', 'isn', 'aren', 'wasn', 'weren', 'haven', 'hasn', 'hadn',
                      'couldn', 'wouldn', 'shouldn', 'mustn', 'needn', 'ain', 'll', 've', 're'}
KEEP_CAPITALISED = {'I': 'I', 'OK': 'ok'}


# Plurals with a meaning of their own: never merged into their singular (pants is not "pant", to gasp).
KEEP_PLURAL = {'pants', 'glasses', 'sunglasses', 'clothes', 'jeans', 'shorts', 'scissors', 'trousers', 'goods',
               'odds', 'manners', 'guts', 'amends', 'congrats', 'thanks', 'news', 'means', 'savings', 'earnings',
               'belongings', 'surroundings', 'headquarters', 'pajamas', 'tights', 'outskirts', 'premises',
               'remains', 'customs', 'panties', 'bollocks', 'bygones', 'yikes', 'adios', 'jitters'}
IRREGULAR_PLURALS = {('teeth', 'tooth'), ('feet', 'foot'), ('children', 'child'), ('mice', 'mouse'),
                     ('geese', 'goose'), ('grandchildren', 'grandchild')}
SINGULAR_SHARE = 0.05  # the singular must be used at least 5 % as often as the plural


def lemma_of(word, pos):
    upos = UPOS.get(pos)
    if not upos:
        return word
    lemmas = getLemma(word, upos=upos)
    return lemmas[0] if lemmas else word


def is_plural_of(word, lemma):
    regular = {lemma + 's', lemma + 'es'}
    if lemma.endswith('y'):
        regular.add(lemma[:-1] + 'ies')
    if lemma.endswith('f'):
        regular.add(lemma[:-1] + 'ves')
    if lemma.endswith('fe'):
        regular.add(lemma[:-2] + 'ves')
    if lemma.endswith('man'):
        regular.add(lemma[:-3] + 'men')
    return word in regular or (word, lemma) in IRREGULAR_PLURALS


def grouped_under(word, pos, counts):
    """The word a form is counted under: went -> go, years -> year, but pants stays pants and cola stays cola
    (lemminflect also "singularises" Latin-looking words: cola -> colon, merci -> mercus)."""
    if word == 'I':
        return word
    lemma = lemma_of(word, pos)
    if pos != 'Noun' or lemma == word:
        return lemma
    if word in KEEP_PLURAL or not is_plural_of(word, lemma):
        return word
    return lemma if counts.get(lemma, 0) >= SINGULAR_SHARE * counts[word] else word


def main(source):
    sheet = openpyxl.load_workbook(source, read_only=True).active
    rows, counts = [], {}
    for row in sheet.iter_rows(values_only=True, min_row=2):
        raw, count, pos = row[0], row[1] or 0, row[9]
        if raw is None:
            continue
        raw = str(raw)
        # Use of each spelling whatever its capitals: "bill" is mostly "Bill" in subtitles, yet bills -> bill.
        counts[raw.lower()] = counts.get(raw.lower(), 0) + count
        if raw in KEEP_CAPITALISED:
            word = KEEP_CAPITALISED[raw]
        elif raw[0].isupper() or pos == 'Name':
            continue  # mostly names: SUBTLEX capitalises words more often written with a capital
        else:
            word = raw
        if not re.fullmatch(r'[a-z]+|I', word) or word in CONTRACTION_PIECES:
            continue
        if len(word) == 1 and word not in ('a', 'I'):
            continue
        rows.append((word, count, pos))

    totals = {}
    for word, count, pos in rows:
        lemma = grouped_under(word, pos, counts)
        totals[lemma] = totals.get(lemma, 0) + count

    ranked = sorted(totals.items(), key=lambda item: (-item[1], item[0]))[:SIZE]
    words = [
        {'word': word, 'band': i // BAND + 1, 'rank': i + 1, 'perMillion': round(count / 51, 2)}
        for i, (word, count) in enumerate(ranked)
    ]
    out = Path(__file__).resolve().parent.parent / 'data' / 'subtitles-words.json'
    out.write_text(json.dumps(words) + '\n')
    print(f'{len(words)} mots, du plus fréquent ({words[0]["word"]}) au {SIZE}e ({words[-1]["word"]})')


if __name__ == '__main__':
    main(sys.argv[1])
