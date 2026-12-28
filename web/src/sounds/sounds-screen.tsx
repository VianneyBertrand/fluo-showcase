import { useEffect, useState } from 'react';
import { DEFAULT_WORD, LESSON, LESSON_INTRO, LESSON_TITLE, anchor, marksOf, soundOf, tokenize } from '../../../lib/ipa.js';
import { SoundsCredit } from '@/components/credit';
import { SayButton } from '@/components/say-button';
import { useDictionaries } from '@/data/dictionaries';
import { forgetSoundsWord, soundsWord } from '@/data/sounds-word';
import { useSay } from '@/data/speech';
import { cn } from '@/lib/utils';
import type { Say } from '@/learn/parts';
import { Ipa } from './ipa';

export interface Sound {
  symbol: string;
  as: string;
  note?: string;
  examples: string[];
}

type Pronunciations = Record<string, string>;
type Marks = { text: string; marked: boolean }[];

/** A word taken apart sound by sound, each leading to its line of the lesson. */
export function Decode({ word, ipa, onSay, onPick }: { word: string; ipa: string; onSay: Say; onPick: (symbol: string) => void }) {
  return (
    <section aria-label={`Le mot ${word} son par son`} className="mt-6 rounded-card bg-soft px-5 pt-4.5 pb-5">
      <p className="flex items-center gap-2.5">
        <span lang="en" className="font-serif text-title font-medium">
          {word}
        </span>
        <span className="font-phonetic text-lead text-muted">{ipa}</span>
        {onSay && <SayButton text={word} onSay={onSay} />}
      </p>
      <ol className="mt-3.5 flex flex-wrap gap-1.5">
        {(tokenize(ipa) as string[]).map((symbol, i) => (
          <li key={i}>
            <button type="button" className="grid min-w-14 gap-0.5 rounded-button bg-paper px-3 py-2 text-left shadow-control hover:bg-hover" onClick={() => onPick(symbol)}>
              <span className="font-phonetic text-reading">{symbol}</span>
              <span className="text-caption text-muted">{(soundOf(symbol) as Sound | undefined)?.as}</span>
            </button>
          </li>
        ))}
      </ol>
    </section>
  );
}

/** One sound: its symbol, how it sounds from French, example words. */
export function SoundRow({ sound, pronunciations, onSay, picked }: { sound: Sound; pronunciations: Pronunciations; onSay: Say; picked: boolean }) {
  return (
    <li id={anchor(sound.symbol)} className={cn('flex scroll-mt-4 gap-4 border-t border-rule py-3.5', picked && 'bg-soft')}>
      <span className="w-14 shrink-0 text-center font-phonetic text-headline">{sound.symbol}</span>
      <div>
        <p className="font-semibold">{sound.as}</p>
        {sound.note && <p className="mt-0.5 text-muted">{sound.note}</p>}
        <ul className="mt-1.5 flex flex-wrap gap-x-5 gap-y-1">
          {sound.examples.map((example) => (
            <li key={example} className="inline-flex items-center gap-1.5">
              <span lang="en" className="font-serif text-reading">
                {example}
              </span>
              {pronunciations[example] && <Ipa marks={marksOf(pronunciations[example], sound.symbol) as Marks} />}
              {onSay && <SayButton text={example} onSay={onSay} className="-mx-1.5" />}
            </li>
          ))}
        </ul>
      </div>
    </li>
  );
}

/** The lesson on reading the pronunciation (lib/ipa.js), in French only. */
export function SoundsScreen() {
  const [asked] = useState(soundsWord);
  useEffect(forgetSoundsWord, []);
  const [picked, setPicked] = useState<string>();
  const pronunciations = (useDictionaries()?.pronunciations ?? {}) as Pronunciations;
  const say = useSay();
  const word = asked && pronunciations[asked] ? asked : DEFAULT_WORD;
  const ipa = pronunciations[word];
  const pick = (symbol: string) => {
    setPicked(symbol);
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    document.getElementById(anchor(symbol))?.scrollIntoView({ behavior: reduced ? 'auto' : 'smooth', block: 'start' });
  };
  return (
    <div lang="fr">
      <h1 className="text-title font-title">{LESSON_TITLE}</h1>
      <p className="mt-2 text-muted">{LESSON_INTRO}</p>
      {ipa && <Decode word={word} ipa={ipa} onSay={say} onPick={pick} />}
      {(LESSON as { id: string; title: string; intro: string; sounds: Sound[] }[]).map((group) => (
        <section key={group.id} className="mt-10">
          <h2 className="text-reading font-title">{group.title}</h2>
          <p className="mt-1.5 text-muted">{group.intro}</p>
          <ul className="mt-3.5 border-b border-rule">
            {group.sounds.map((sound) => (
              <SoundRow key={sound.symbol} sound={sound} pronunciations={pronunciations} onSay={say} picked={picked === sound.symbol} />
            ))}
          </ul>
        </section>
      ))}
      <SoundsCredit />
    </div>
  );
}
