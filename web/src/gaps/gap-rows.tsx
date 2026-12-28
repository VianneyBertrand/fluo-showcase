import type { MouseEvent, ReactNode } from 'react';
import { t } from '../../../lib/i18n.js';
import { listsOfPhrase } from '../../../lib/phrases.js';
import { formatRoute } from '../../../lib/route.js';
import { Button, buttonVariants } from '@/components/ui/button';
import { SayButton } from '@/components/say-button';
import type { Library, Phrase } from '@/data/types';
import { cn } from '@/lib/utils';

/** The button of a row: quiet until the row is under the hand, so the words are what the eye reads. */
const QUIET = 'min-h-11 border-transparent sm:min-h-8 group-hover:border-rule-strong';

/** What a row offers: a gap goes into its tunnel (`href`), a learned one can be sent back (`onForget`). */
type RowAction = { href: string; onForget?: never } | { href?: never; onForget: () => void };

function RowButton({ href, onForget }: RowAction) {
  if (href !== undefined) {
    return (
      <a href={href} className={cn(buttonVariants({ variant: 'outline', size: 'sm' }), QUIET)}>
        {t('Apprendre')}
      </a>
    );
  }
  return (
    <Button variant="quiet" size="sm" className={cn('border', QUIET)} onClick={onForget}>
      {t('Remettre à réviser')}
    </Button>
  );
}

/** A word to review: the whole cell opens its card, the word looks like a word. */
export function WordRow({ word, rank, onOpen, ...action }: { word: string; rank?: string; onOpen: (event: MouseEvent<HTMLButtonElement>) => void } & RowAction) {
  return (
    <li className="group flex break-inside-avoid items-center gap-4 border-t border-rule py-1">
      <button type="button" className="min-h-11 min-w-0 flex-1 text-left" data-detail={word} aria-haspopup="dialog" onClick={onOpen}>
        <span lang="en" className="font-serif text-reading decoration-rule-strong underline-offset-4 group-hover:underline">
          {word}
        </span>
        {rank && <span className="ml-1.5 text-caption text-muted tabular-nums">{rank}</span>}
      </button>
      <RowButton {...action} />
    </li>
  );
}

/** A phrase to review: the English with its sound, the French, the lists it serves. */
export function PhraseRow({ phrase, library, onSay, ...action }: { phrase: Phrase; library: Library; onSay?: (text: string) => void } & RowAction) {
  // The button that says it stays glued to the last word: it never starts a line alone.
  const cut = phrase.en.lastIndexOf(' ') + 1;
  const serves = listsOfPhrase(library, phrase) as { kind: string; id: string; label: string }[];
  let english: ReactNode = phrase.en;
  if (onSay) {
    english = (
      <>
        {phrase.en.slice(0, cut)}
        <span className="whitespace-nowrap">
          {phrase.en.slice(cut)}
          <SayButton text={phrase.en} label={t('Écouter la phrase')} onSay={onSay} className="-my-2 ml-0.5 align-middle" />
        </span>
      </>
    );
  }
  return (
    <li className="group flex items-center gap-4 border-b border-rule py-2">
      <div className="min-w-0 flex-1">
        <p lang="en" className="font-serif text-reading">
          {english}
        </p>
        <p lang="fr" className="text-muted">
          {phrase.fr}
        </p>
        {serves.length > 0 && (
          <p className="text-muted">
            {serves.map((list, i) => (
              <span key={`${list.kind}-${list.id}`}>
                {i > 0 && ' · '}
                <a lang={list.kind === 'frame' ? 'en' : undefined} className="inline-block py-1.5 underline underline-offset-3" href={formatRoute({ view: 'phrase-list', kind: list.kind, id: list.id })}>
                  {list.label}
                </a>
              </span>
            ))}
          </p>
        )}
      </div>
      <RowButton {...action} />
    </li>
  );
}

export const learnWord = (word: string, list: string) => formatRoute({ view: 'learn', list, word });
export const learnPhrase = (id: string) => formatRoute({ view: 'learn', phrase: id });
