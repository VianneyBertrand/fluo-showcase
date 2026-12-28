"""Builds data/natures.json, the top of each card (decision of 15/11/2026): one line per nature in which the word
is common today, most frequent first, each with its French, a short English gloss, its synonyms and antonyms.
{"clash": [{"nature": "nom", "fr": "affrontement, heurt", "sense": "a fight or strong disagreement",
"syn": ["conflict", "confrontation"], "ant": []}, {"nature": "verbe", ...}]}

A nature may come twice when it has two common senses (wicked: "méchant", then "génial").
Written by Claude from the dictionaries (data/sources/natures-claude.json), then read again by another pass
(data/sources/natures-review.json, one verdict per written line, in order): a nature is shown only if the review found it common and its translation
right; a synonym or antonym only if the review judged it right for that nature's sense, and only if it is a word
of the two lists (decision of 22/10/2026). The review keeps what a learners' thesaurus would give (fear: terror,
fright, dread) and removes only what is wrong; a first, stricter review threw away four synonyms in five, good ones
included, and was redone (decision of 16/11/2026: synonyms for as many words as possible). A word without any nature line keeps the
senses built from the dictionaries (data/translations.json, data/synonyms.json).

Usage: python scripts/build_natures.py
"""
import json
from pathlib import Path

DATA = Path(__file__).resolve().parent.parent / 'data'
SOURCES = DATA / 'sources'
NATURES = ['nom', 'verbe', 'adjectif', 'adverbe', 'préposition', 'conjonction', 'pronom', 'déterminant',
           'interjection', 'numéral', 'auxiliaire']
MAX = {'syn': 5, 'ant': 3}


def main():
    listed = set()
    for name in ('words.json', 'subtitles-words.json'):
        listed |= {w['word'] for w in json.loads((DATA / name).read_text())}
    written = json.loads((SOURCES / 'natures-claude.json').read_text())
    review = json.loads((SOURCES / 'natures-review.json').read_text())
    natures, dropped, kept_words = {}, 0, {'syn': 0, 'ant': 0}
    for word in sorted(written):
        lines = []
        verdicts = review.get(word, [])
        for i, n in enumerate(written[word]):
            verdict = verdicts[i] if i < len(verdicts) else None
            if n['nature'] not in NATURES or not verdict or not verdict.get('ok'):
                dropped += 1
                continue
            line = {'nature': n['nature'], 'fr': n['fr'], 'sense': n.get('sense', '')}
            taken = {word}
            for kind in ('syn', 'ant'):
                good = [w for w in n.get(kind, []) if verdict.get(kind, {}).get(w) is True and w in listed and w not in taken]
                good = list(dict.fromkeys(good))[: MAX[kind]]
                taken |= set(good)
                line[kind] = good
                kept_words[kind] += len(good)
            lines.append(line)
        if lines:
            natures[word] = lines
    (DATA / 'natures.json').write_text(json.dumps(natures, ensure_ascii=False) + '\n')
    several = sum(len(v) > 1 for v in natures.values())
    with_syn = sum(any(l['syn'] for l in v) for v in natures.values())
    with_ant = sum(any(l['ant'] for l in v) for v in natures.values())
    print(f'{len(natures)} mots avec des lignes par nature, dont {several} à plusieurs natures ; {with_syn} avec synonymes, '
          f'{with_ant} avec contraires ; {dropped} natures écartées par la relecture')


if __name__ == '__main__':
    main()
