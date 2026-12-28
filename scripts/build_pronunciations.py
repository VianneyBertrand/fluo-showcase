"""Builds data/pronunciations.json: the American pronunciation (IPA) of each word of the two lists, {"use": "/jus/"}.

From data/sources/pronunciations-enwiktionary.json.gz (extract_pronunciations.py). A word written the same but said
two ways (tear: /tɛr/ to rip, /tɪr/ a drop from the eye) gets the pronunciation of the sense shown first in its
card: the entry whose translation tables hold that sense, else its French words, else its part of speech, else
Wiktionary's first entry.

Written the way a learners' dictionary writes American English (decision of 22/10/2026), the same way for every
word: r instead of Wiktionary's ɹ, no syllable dots, no length marks (/rid/ as Wiktionary writes General American,
not /riːd/), no phonetic detail (tie bars, aspiration, flaps), syllabic consonants with their vowel (/ˈsizən/),
optional consonants left out and optional syllables kept, no stress mark on a one-syllable word. A British-only
transcription (əʊ, ɒ), or one left with phonetic detail, is not shown. A word without an American pronunciation has none: the button still says it.

Usage: python scripts/build_pronunciations.py   (after build_translations.py; works from data/sources/)
"""
import gzip
import json
import re
from pathlib import Path

DATA = Path(__file__).resolve().parent.parent / 'data'
SOURCES = DATA / 'sources'
MAX_GLOSS = 60  # as in build_translations.py
VOWELS = 'aeiouyæɑɒɔəɚɛɜɝɪʊʌʉɐɘɵɤøœɞ'
SYLLABIC = '̩'
# Phonetic detail: syllable dots, length, non-syllabic and other diacritics, tie bars, aspiration.
DETAIL = dict.fromkeys(map(ord, '.ːˑ̯̝̞̟̠̥̤̪̹̜̘̙̃̆͜͡ʰ'))
BRITISH = re.compile(r'əʊ|ɒ')
# What a learners' dictionary uses for American English; anything else is phonetic detail left in the source.
ALLOWED = set('abdefhijklmnoprstuvwzæðŋɑɔəɚɛɝɡɪʃʊʌʒθˈˌ')
# a, e, o only exist in the double vowels aɪ aʊ eɪ oʊ ɔɪ; alone they are another accent (camp /ˈkeəmp/) and
# the lesson on reading the pronunciation (lib/ipa.js) could not explain them.
LONE_VOWEL = re.compile('a(?![ɪʊ])|e(?!ɪ)|(?<!ɔ)o(?!ʊ)')
# One syllable each: the diphthongs, then any single vowel (lion /ˈlaɪən/ has two: aɪ and ə).
NUCLEUS = re.compile(f'aɪ|eɪ|ɔɪ|aʊ|oʊ|[{VOWELS}]')
# Words whose only American line in Wiktionary is the weak form, or that only have one under another spelling.
BY_HAND = {'you': '/ju/', 'to': '/tu/'}


def tidy(ipa, word):
    if re.search('[bdfɡhjklmnprstvwzɹʃʒθðŋ\u0329]ː', ipa):
        return None  # a typo in Wiktionary (greenhouse /ˈɡɹːnˌ(h)aʊs/)
    text = ipa.strip('/[]').replace(' ', '').replace('ɹ', 'r').translate(DETAIL)
    text = text.replace('ä', 'ɑ').replace('ɫ', 'l').replace('ʍ', 'w').replace('ʔ', 't').replace('ᵻ', 'ɪ').replace('ᵿ', 'ə')
    text = text.replace('ɾ', 't' if 't' in word else 'd')
    # Optional sounds: rhotic r kept (American), those with a vowel kept, consonants alone left out.
    text = re.sub(r'\((r)\)', r'\1', text)
    text = re.sub(r'\(([^()]*)\)', lambda m: m.group(1) if any(c in VOWELS for c in m.group(1)) else '', text)
    text = re.sub(rf'ə?([nlmŋ]){SYLLABIC}', r'ə\1', text).replace(SYLLABIC, '')
    text = re.sub('o(?=r)', 'ɔ', text)  # Wiktionary's /oɹ/ (four, door) as learners write it: /ɔr/
    text = text.replace('ɪər', 'ɪr').replace('ɛər', 'ɛr').replace('ʊər', 'ʊr').replace('ər', 'ɚ').replace('ɜr', 'ɝ')
    text = re.sub(f'(?<=[aeoɔ])j(?![{VOWELS}])', 'ɪ', text)  # [aj] -> aɪ
    # A vowel then r in one syllable, written as two by Wiktionary (air /ˈɛəɹ/ -> /ˈɛɚ/): /ɛr/ as learners write it.
    # Not after the second half of a double vowel (fire /ˈfaɪɚ/, hour /aʊɚ/), nor when the spelling shows two
    # syllables (barrier /ˈbæriɚ/, but weird /wɪrd/).
    text = re.sub('ɛɚ', 'ɛr', text)
    text = re.sub('ɔɚ', 'ɔr', text)
    text = re.sub('(?<![aeɔ])ɪɚ', 'ɪr', text)
    text = re.sub('(?<!a)ʊɚ', 'ʊr', text)
    if not re.search('i[eao]r|r[iy]', word):
        text = text.replace('iɚ', 'ɪr')
    text = text.replace('oɪ', 'ɔɪ')  # coin /koɪn/, as learners write it: /kɔɪn/
    text = text.replace('eə', 'æ')  # camp /ˈkeəmp/: the American a before m and n, written æ by learners
    if BRITISH.search(text) or not set(text) <= ALLOWED or LONE_VOWEL.search(text):
        return None
    if len(NUCLEUS.findall(text)) <= 1 and text.count('ˈ') + text.count('ˌ') == 1:
        text = text.replace('ˈ', '').replace('ˌ', '')
    return f'/{text}/'


def american_spelling(word):
    """colour -> color, realise -> realize, theatre -> theater, defence -> defense, analyse -> analyze: the Nation
    list spells the British way, Wiktionary gives the pronunciation under the American spelling."""
    for british, american in (('our', 'or'), ('ise', 'ize'), ('tre', 'ter'), ('ence', 'ense'), ('yse', 'yze'),
                              ('ours', 'ors'), ('ised', 'ized'), ('ising', 'izing'), ('ises', 'izes')):
        if word.endswith(british):
            return word[: -len(british)] + american
    return None


def shown(gloss):
    """The English sense as build_translations.py writes it in the card."""
    return gloss[:MAX_GLOSS].rstrip() + ('…' if len(gloss) > MAX_GLOSS else '')


def common_entry(entries, first, pos_of_first):
    """The entry of the sense shown first in the card."""
    glosses = lambda e: e[2] if len(e) > 2 else []
    french = lambda e: e[3] if len(e) > 3 else []
    words = set((first.get('fr') or '').split(', '))
    tests = [
        lambda e: first.get('sense') and first['sense'] in map(shown, glosses(e)),
        lambda e: words & set(french(e)),
        lambda e: e[0] == pos_of_first,
    ]
    for test in tests:
        match = next((e for e in entries if test(e)), None)
        if match:
            return match
    return entries[0]


def common_pos(word, first, senses):
    """Part of speech of the sense the card shows first, if it comes from the English Wiktionary."""
    for pos, gloss, words in senses.get(word) or []:
        if ', '.join(words) == first.get('fr') or (first.get('sense') and shown(gloss) == first['sense']):
            return pos
    return None


def main():
    words = set()
    for name in ('words.json', 'subtitles-words.json'):
        words |= {w['word'] for w in json.loads((DATA / name).read_text())}
    with gzip.open(SOURCES / 'pronunciations-enwiktionary.json.gz', 'rt', encoding='utf-8') as f:
        source = json.load(f)
    with gzip.open(SOURCES / 'senses-enwiktionary.json.gz', 'rt', encoding='utf-8') as f:
        senses = json.load(f)['senses']
    translations = json.loads((DATA / 'translations.json').read_text())

    pronunciations, told_apart, left_out = {}, 0, 0
    for word in sorted(words):
        if word in BY_HAND:
            pronunciations[word] = BY_HAND[word]
            continue
        # Days and months are only capitalised in Wiktionary (not "to", whose capitalised entry is a name);
        # colour is under color.
        capitalised = source.get(word.capitalize()) if word not in senses else None
        entries = source.get(word) or capitalised or source.get(american_spelling(word) or '')
        if not entries:
            continue
        first = (translations.get(word) or [{}])[0]
        entry = common_entry(entries, first, common_pos(word, first, senses))
        told_apart += len({e[1] for e in entries}) > 1
        ipa = tidy(entry[1], word)
        if ipa:
            pronunciations[word] = ipa
        else:
            left_out += 1

    (DATA / 'pronunciations.json').write_text(json.dumps(pronunciations, ensure_ascii=False) + '\n')
    print(f'{len(pronunciations)} mots prononcés sur {len(words)} ; {told_apart} homographes départagés par le sens ; '
          f'{left_out} écartés (britanniques ou trop phonétiques)')


if __name__ == '__main__':
    main()
