"""Builds data/register.json: {"undergo": "written", ...} for the words much rarer in speech than in writing:
at least three times less frequent in American film and TV subtitles (SUBTLEX-US, data/subtitles-words.json,
forms grouped) than in texts at large (wordfreq, all forms added up). To recognise when reading; no need to use
them when speaking.

Three times, not two (decision of 15/11/2026): with the measure of lessons/plan.md (two times), half of the
Nation band 4k was labelled, hardware included, and the label told nothing. The plan's lists keep their measure.

A word outside the 10 000 most said words of the subtitles is said less than the last of them: it is written
when texts use it at least three times as much as that last word. Else nothing is known, and nothing is shown.
Subtitles hold dialogue only, no narration: gestures described in novels (shrug, nod) look written.

Usage: python scripts/build_register.py   (venv with lemminflect and wordfreq)
"""
import json
import sys
from pathlib import Path

from wordfreq import word_frequency

sys.path.insert(0, str(Path(__file__).resolve().parent))
from vocab_sources import DATA, forms_of  # noqa: E402

RATIO = 3


def main():
    nation = [w['word'] for w in json.loads((DATA / 'words.json').read_text())]
    subtitles = {w['word']: w['perMillion'] for w in json.loads((DATA / 'subtitles-words.json').read_text())}
    floor = min(subtitles.values())  # the 10 000th word said: every word outside the list is said less
    register = {}
    for word in sorted(set(nation) | set(subtitles)):
        if not word.isalpha() or not word.islower():
            continue
        texts = sum(word_frequency(form, 'en') for form in forms_of(word)) * 1e6
        spoken = subtitles.get(word, floor)
        if texts >= RATIO * spoken:
            register[word] = 'written'
    (DATA / 'register.json').write_text(json.dumps(register, ensure_ascii=False) + '\n')
    print(f'{len(register)} mots surtout écrits ; seuil des sous-titres {floor:.2f} par million')


if __name__ == '__main__':
    main()
