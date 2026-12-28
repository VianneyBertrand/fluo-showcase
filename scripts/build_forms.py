"""Builds data/forms.json: for each word of the two lists, the forms a learner cannot guess, per nature of its card
(decisions of 15/11/2026): {"weep": {"verbe": [["Passé et participe", ["wept"]]]}, "mouse": {"nom": [["Pluriel",
["mice"]]]}, "good": {"adjectif": [["Comparatif", ["better"]], ["Superlatif", ["best"]]]}}.
The natures are those of the card's top lines (data/natures.json, build_natures.py first); a word without them
takes the part of speech of its first sense.

Forms come from lemminflect (its lexicon only, nothing made up for unknown words), kept only when in real use:
at least a tenth as frequent as the most used form of the same slot (wordfreq), so flew without flied, criteria
without criterions, nothing for charisma (charismata). Spellings with a hyphen, a space or an accent are dropped (re-built, cave men, puréed). A form is
guessable when it follows the spelling rules (stop -> stopped, try -> tried, travel -> travelled, box -> boxes,
big -> bigger): a word whose forms are all guessable gets nothing. A noun whose plural is itself gets nothing:
most are uncountable (dust, luck), the few true ones (sheep) are not worth the confusion. The part of speech is the one of the card's first sense
(English Wiktionary); unknown, the word gets nothing rather than the forms of another part of speech.

Usage: python scripts/build_forms.py   (venv with lemminflect and wordfreq; after build_translations.py)
"""
import gzip
import json
import sys
from pathlib import Path

from lemminflect import getAllInflections
from wordfreq import word_frequency

sys.path.insert(0, str(Path(__file__).resolve().parent))
from build_pronunciations import common_pos  # noqa: E402

DATA = Path(__file__).resolve().parent.parent / 'data'
VOWELS = set('aeiou')
UPOS = {'verb': 'VERB', 'noun': 'NOUN', 'adj': 'ADJ'}
NATURE = {'verbe': 'verb', 'nom': 'noun', 'adjectif': 'adj'}  # the card's natures that have forms
IN_USE, RARE = 0.1, 0.05e-6  # share of the slot's most used form; below RARE per word, the slot is not in use


def regular(word, suffix):
    """The spellings a rule gives: weep + ed -> weeped; try + ed -> tried; stop + ed -> stopped; box + s -> boxes."""
    found = {word + suffix}
    if word.endswith('e') and suffix[0] == 'e':
        found.add(word + suffix[1:])
    if len(word) > 1 and word.endswith('y') and word[-2] not in VOWELS:
        found.add(word[:-1] + 'i' + ('es' if suffix == 's' else suffix))
    if len(word) > 2 and word[-1] not in VOWELS | set('wxy') and word[-2] in VOWELS and word[-3] not in VOWELS:
        found.add(word + word[-1] + suffix)  # stop -> stopped, big -> bigger
    if word.endswith('c'):
        found.add(word + 'k' + suffix)  # panic -> panicked
    if suffix == 's' and word.endswith(('s', 'x', 'z', 'ch', 'sh', 'o')):
        found.add(word + 'es')
    return found


def in_use(forms):
    frequency = {f: word_frequency(f, 'en') for f in dict.fromkeys(forms) if f.isascii() and f.isalpha()}
    top = max(frequency.values(), default=0)
    return [f for f, n in frequency.items() if top >= RARE and n >= IN_USE * top]


def unguessable(word, forms, suffix, *, same_counts=True):
    """The forms in use, when one of them is not what a spelling rule gives; the regular ones stay next to it
    (dreamed, dreamt). The word itself counts only when it is the only form (cut, cut), and for a noun not at all."""
    others = in_use([f for f in forms if f != word])  # the lemma listed as a plural (analysis) must not outweigh analyses
    forms = others or ([word] if same_counts and word in forms else [])
    if not forms or all(f in regular(word, suffix) for f in forms):
        return None
    return forms


def forms_of(word, pos):
    inflections = getAllInflections(word, upos=UPOS[pos])
    found = []
    if pos == 'verb':
        past = unguessable(word, inflections.get('VBD', ()), 'ed')
        participle = unguessable(word, inflections.get('VBN', ()), 'ed')
        if past and participle and past == participle:
            found.append(['Passé et participe', past])
        else:
            if past:
                found.append(['Passé', past])
            if participle:
                found.append(['Participe', participle])
    elif pos == 'noun':
        plural = unguessable(word, inflections.get('NNS', ()), 's', same_counts=False)
        if plural:
            found.append(['Pluriel', plural])
    elif pos == 'adj':
        comparative = unguessable(word, inflections.get('JJR', ()), 'er')
        superlative = unguessable(word, inflections.get('JJS', ()), 'est')
        if comparative:
            found.append(['Comparatif', comparative])
        if superlative:
            found.append(['Superlatif', superlative])
    return found


def main():
    words = set()
    for name in ('words.json', 'subtitles-words.json'):
        words |= {w['word'] for w in json.loads((DATA / name).read_text())}
    translations = json.loads((DATA / 'translations.json').read_text())
    with gzip.open(DATA / 'sources' / 'senses-enwiktionary.json.gz', 'rt', encoding='utf-8') as f:
        senses = json.load(f)['senses']
    natures = json.loads((DATA / 'natures.json').read_text()) if (DATA / 'natures.json').exists() else {}
    forms = {}
    for word in sorted(words):
        if not (word.isalpha() and word.islower()):
            continue
        if natures.get(word):
            wanted = [n['nature'] for n in natures[word] if n['nature'] in NATURE]
        else:
            first = (translations.get(word) or [{}])[0]
            pos = common_pos(word, first, senses) if first else None
            wanted = [fr for fr, en in NATURE.items() if en == pos]
        found = {nature: slots for nature in wanted if (slots := forms_of(word, NATURE[nature]))}
        if found:
            forms[word] = found
    (DATA / 'forms.json').write_text(json.dumps(forms, ensure_ascii=False) + '\n')
    print(f'{len(forms)} mots avec des formes à apprendre sur {len(words)}')


if __name__ == '__main__':
    main()
