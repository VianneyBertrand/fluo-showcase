"""Extracts data/sources/pronunciations-enwiktionary.json.gz from the English Wiktionary (kaikki.org): for every
English word (single word, letters only), the American pronunciation of each entry, in Wiktionary's order:
{"use": [["noun", "/jus/", ...], ["verb", "/juz/", ...]], ...}. Kept as Wiktionary writes it; build_pronunciations.py
chooses and tidies. All words, not only the current lists, like extract_enwiktionary.py, so that a change of list
never needs the 523 MB download again (decision of 22/10/2026).

American, in this order: tagged General-American or US (or a note naming it, "strong form, UK, US") between
slashes, then a pronunciation between slashes that names no accent (Wiktionary leaves the accent out when there
is only one, but sometimes writes it the British way: ball /bɒl/, so it must pass the test below), then the American one in phonetic brackets (nose is only [noʊ̯z] for General American), then a
British one that American English says the same (despite: /dɪˈspaɪt/): none of the vowels the two accents say
differently, and every written r heard. Never a regional American accent (Southern US, Vernacular). The strong
form before the weak one (in: /ɪn/, not /ən/): the word said alone, as the voice says it.
When a word's entries are not all said the same (tear: /tɛɹ/ the rip, /tɪəɹ/ the drop), each entry also keeps the
English senses and French words of its translation tables, so that the build can match the sense of the card.

Usage (the 523 MB source is read compressed and not kept):
    python scripts/extract_pronunciations.py kaikki.org-dictionary-English.jsonl.gz
Source: https://kaikki.org/dictionary/English/ (CC BY-SA 4.0)
"""
import gzip
import json
import re
import sys
from pathlib import Path

SOURCES = Path(__file__).resolve().parent.parent / 'data' / 'sources'
WORD = re.compile(r'[A-Za-z]+')
TRANSCRIPTION = re.compile(r'(/[^/\[\]]+/|\[[^/\[\]]+\])')
AMERICAN_TAGS = {'General-American', 'US'}
AMERICAN_NOTE = re.compile(r'General American|\bUS\b')
REGIONAL_US = re.compile(r'Vernacular|Southern US|Midland US|Southern American|Inland North|dialect', re.IGNORECASE)
# Tags that name no accent: a pronunciation with only these counts as "no accent named".
NEUTRAL_TAGS = {'Western', 'stressed', 'strong'}
OTHER_ACCENT_NOTE = re.compile(
    r'Received|British|\bUK\b|England|Scot|Ireland|Irish|Wales|Welsh|Austral|Zealand|Canad|India|Africa|Ghana'
    r'|Nigeria|Caribbean|Singapore|Southern|Northern|Vernacular|dialect|regional|archaic|obsolete', re.IGNORECASE)
BRITISH_TAGS = {'UK', 'Received-Pronunciation'}
# Vowels that British and American English say differently (bath, lot, thought, nurse, goat, near, square, cure).
BRITISH_VOWELS = re.compile(r'ɑː|ɔː|ɜː|əʊ|ɒ|(?<![aeɔo])ɪə|eə|ɛə|(?<![aeo])ʊə|ɐ')  # lion /ˈlaɪən/ is not near /nɪə/
WEAK = re.compile(r'weak|unstressed|reduced', re.IGNORECASE)
# Parts of speech without a pronunciation of their own. Names stay: the months are names in Wiktionary.
SKIP_POS = {'character', 'symbol', 'prefix', 'suffix', 'infix', 'interfix', 'circumfix', 'punct', 'affix'}


def said_the_same(ipa, word):
    """A British transcription that American English says the same way."""
    rhotic = sum(ipa.count(c) for c in 'ɹrɚɝ')
    return not BRITISH_VOWELS.search(ipa) and rhotic >= len(re.findall(r'r+', word.lower()))


def american(sounds, word):
    """The entry's American transcription, by the order of the module's docstring."""
    found = {}
    for sound in sounds:
        match = TRANSCRIPTION.match((sound.get('ipa') or '').strip())
        if not match or '-' in match.group() or ',' in match.group():
            continue
        ipa, phonemic = match.group(), match.group().startswith('/')
        tags = set(sound.get('tags', [])) | set(sound.get('raw_tags', []))
        note = sound.get('note') or ''
        # A note naming the US, but not on a dialect (ball /bɒl/: Canada, "dialectal of the US").
        noted_american = AMERICAN_NOTE.search(note) and not REGIONAL_US.search(note) and 'dialectal' not in tags
        if tags & AMERICAN_TAGS or noted_american:
            rank = 0 if phonemic else 2
        elif tags <= NEUTRAL_TAGS and not OTHER_ACCENT_NOTE.search(note) and phonemic and said_the_same(ipa, word):
            rank = 1
        elif tags & BRITISH_TAGS and phonemic and said_the_same(ipa, word):
            rank = 3
        else:
            continue
        if WEAK.search(note) or WEAK.search(' '.join(tags)):
            rank += 10  # the word said alone, as the voice says it: in /ɪn/, not its weak form /ən/
        found.setdefault(rank, ipa)
    return found[min(found)] if found else None


def senses_of(entry):
    """English senses and French words of the entry's translation tables."""
    tables = list(entry.get('translations', []))
    for sense in entry.get('senses', []):
        tables += sense.get('translations', [])
    french = [t for t in tables if t.get('lang_code') == 'fr' and t.get('word')]
    glosses = list(dict.fromkeys((t.get('sense') or '').strip() for t in french))
    return [g for g in glosses if g], list(dict.fromkeys(t['word'] for t in french))


def main(source):
    found = {}
    with gzip.open(source, 'rt', encoding='utf-8') as lines:
        for line in lines:
            entry = json.loads(line)
            word = entry.get('word') or ''
            if not WORD.fullmatch(word) or entry.get('pos') in SKIP_POS:
                continue
            ipa = american(entry.get('sounds', []), word)
            if ipa:
                found.setdefault(word, []).append([entry['pos'], ipa, *senses_of(entry)])
    # The senses are only needed to tell apart entries said differently.
    for word, entries in found.items():
        if len({ipa for _, ipa, *_ in entries}) == 1:
            found[word] = [entry[:2] for entry in entries]
    SOURCES.mkdir(exist_ok=True)
    with gzip.open(SOURCES / 'pronunciations-enwiktionary.json.gz', 'wt', encoding='utf-8') as out:
        json.dump(found, out, ensure_ascii=False)
    print(f'{len(found)} mots avec une prononciation américaine')


if __name__ == '__main__':
    main(sys.argv[1])
