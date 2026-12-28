"""Builds data/translations.json: up to three French senses per word of the two lists, most used first.

Senses come from the English Wiktionary (data/sources/senses-enwiktionary.json.gz), each with its English gloss
("to grip") and up to three French words ("saisir, empoigner"). Wiktionary's order is often historical
(spur: the horse's spur before "to stimulate"), so senses are ranked by real usage: among all the Tatoeba
sentence pairs that contain the word or one of its forms, how many more French sides use the sense's French
words than in ordinary sentences (so that "faire", found everywhere, does not win for get).
Ties keep Wiktionary's order, taken in turn from each part of speech. Senses with the same French words are
merged. A plural without its own entry takes its singular's senses (calories -> calorie), except plurals with
a meaning of their own (glasses); a few of those are translated by hand below. Then the French Wiktionary
(data/translations-frwiktionary.json) is the last fallback. For the words in data/sources/sense-review.json, the
reviewed common sense leads whatever the ranking says.

Usage: python scripts/build_translations.py   (works from data/sources/, no download needed)
"""
import bisect
import gzip
import json
import re
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
from vocab_sources import DATA, SOURCES, wanted_words, forms_index, tatoeba_pairs, stem, roots, mentions, sense_review, REFLEXIVE  # noqa: E402
from build_subtitles import KEEP_PLURAL  # noqa: E402
from lemminflect import getLemma  # noqa: E402

MAX_SENSES, MAX_GLOSS = 3, 60
# Plurals with their own meaning that Wiktionary only lists as "plural of": translated by hand.
BY_HAND = {
    'glasses': [{'fr': 'lunettes', 'sense': 'spectacles'}, {'fr': 'verres', 'sense': 'plural of glass'}],
    'amends': [{'fr': 'réparation', 'sense': 'make amends: se racheter, réparer ses torts'}],
    'congrats': [{'fr': 'félicitations, bravo', 'sense': 'congratulations'}],
}


def interleaved(senses):
    """Wiktionary order, one sense of each part of speech in turn (first verb, first noun, second verb...)."""
    by_pos = {}
    for pos, gloss, words in senses:
        by_pos.setdefault(pos, []).append((gloss, words))
    groups, ordered, depth = list(by_pos.values()), [], 0
    while any(depth < len(g) for g in groups):
        ordered += [g[depth] for g in groups if depth < len(g)]
        depth += 1
    return ordered


def main():
    wanted = wanted_words()
    with gzip.open(SOURCES / 'senses-enwiktionary.json.gz', 'rt', encoding='utf-8') as f:
        source = json.load(f)
    fallback = json.loads((DATA / 'translations-frwiktionary.json').read_text())
    review = sense_review()

    # French sides of the Tatoeba sentences that contain each word (any form).
    index = forms_index(wanted)
    french, all_sentences = {}, []
    for en, fr, _, tokens in tatoeba_pairs():
        fr_stem = stem(fr)
        all_sentences.append(fr_stem)
        for word in {w for t in tokens for w in index.get(t.group().lower(), ())}:
            french.setdefault(word, []).append(fr_stem)

    # How often a French root shows in any sentence: counted once per sentence, by prefix over sorted words.
    sentence_words = sorted(w for s in all_sentences for w in set(re.findall(r"[a-z']+", s)))
    def base_rate(words):
        rates = []
        for pattern in roots(words):
            root = pattern.pattern[2:].replace('\\', '')
            start = bisect.bisect_left(sentence_words, root)
            end = bisect.bisect_left(sentence_words, root + '\uffff')
            rates.append((end - start) / len(all_sentences))
        return min(1.0, sum(rates))

    translations, ranked_by_usage = {}, 0
    for word in sorted(wanted):
        if word in BY_HAND:
            translations[word] = BY_HAND[word]
            continue
        entries = source['senses'].get(word) or source['capitalised'].get(word)
        if not entries and word not in KEEP_PLURAL:
            # lemminflect's singular first (bacteria -> bacterium), else the word without its final s
            # (it gives calories -> "calory").
            candidates = [(getLemma(word, upos='NOUN') or [word])[0]] + ([word[:-1]] if word.endswith('s') else [])
            for singular in candidates:
                if singular != word and source['senses'].get(singular):
                    entries = source['senses'][singular]
                    break
        ordered = interleaved(entries or [])
        sentences = french.get(word, [])
        # Excess over what any sentence would show: the sense's specific share of the word's sentences. Below
        # zero says nothing: a common sense whose French roots are broad ("comm" for commode) is not demoted
        # behind a rare one never seen at all (handy: "à portée de main" before "pratique").
        usage = [max(0, sum(mentions(s, roots(words)) for s in sentences) - len(sentences) * base_rate(words)) for _, words in ordered]
        # Ties keep Wiktionary's order, except that a reflexive sense comes after the plain one it shares its
        # roots with (faire before se faire, remplir before se remplir).
        reflexive = [all(REFLEXIVE.match(stem(w)) for w in words) for _, words in ordered]
        order = sorted(range(len(ordered)), key=lambda i: (-round(usage[i], 6), reflexive[i]))
        if any(u > 0.5 for u in usage):
            ranked_by_usage += 1
        chosen, seen = [], set()
        for i in order:
            gloss, words = ordered[i]
            key = tuple(sorted(stem(w) for w in words))
            if key in seen:
                continue
            seen.add(key)
            chosen.append({'fr': ', '.join(words), 'sense': gloss[:MAX_GLOSS].rstrip() + ('…' if len(gloss) > MAX_GLOSS else '')})
            if len(chosen) == MAX_SENSES:
                break
        if chosen:
            translations[word] = chosen
        elif word in fallback:
            translations[word] = [{'fr': gloss, 'sense': ''} for gloss in fallback[word]]
        if word in review and word in translations:
            r = review[word]
            others = [s for s in translations[word] if s['fr'] not in (r['was'], r['fr'])]
            translations[word] = [{'fr': r['fr'], 'sense': r['sense']}] + others[: MAX_SENSES - 1]

    (DATA / 'translations.json').write_text(json.dumps(translations, ensure_ascii=False) + '\n')
    print(f'{len(translations)} mots traduits sur {len(wanted)}, dont {ranked_by_usage} classés par usage réel (Tatoeba)')


if __name__ == '__main__':
    main()
