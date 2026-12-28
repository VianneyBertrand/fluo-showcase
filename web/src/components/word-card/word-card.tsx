import type { ReactNode } from 'react';
import { getLang, t } from '../../../../lib/i18n.js';
import { dictionaryUrl } from '../../../../lib/word-detail.js';
import { ordinal } from '@/lib/ordinal';
import { cn } from '@/lib/utils';
import type { WordDetails } from '@/lib/word-details';
import { Pronunciation } from '../pronunciation';
import { Button } from '../ui/button';
import { Icon } from '../ui/icon';
import { Tag } from '../ui/tag';
import type { StatusOf } from './related-words';
import { WordExamples } from './word-examples';
import { WordMeaning } from './word-meaning';

interface WordCardProps {
  details: WordDetails;
  /** The data files are still on their way. */
  loading?: boolean;
  statusOf?: StatusOf;
  onClose: () => void;
  /** Absent when the browser has no English voice: the buttons that speak are not shown. */
  onSay?: (text: string) => void;
  /** Opens the lesson on reading the pronunciation, with this word. */
  onOpenSounds?: () => void;
  /** The buttons of the foot: they depend on the screen the card is opened from. */
  children?: ReactNode;
  className?: string;
}

/**
 * The card of a word: how it is said, what it means, sentences that use it. The head and the foot hold still, the middle
 * scrolls. Where the card opens (beside the word, or a sheet on a phone) belongs to the screen.
 */
export function WordCard({ details, loading = false, statusOf, onClose, onSay, onOpenSounds, children, className }: WordCardProps) {
  const { word, ipa, rank, written, examples = [] } = details;
  return (
    <section
      aria-label={t('Fiche du mot {word}', { word })}
      className={cn('flex max-h-full min-h-0 flex-col rounded-card border border-rule-strong bg-paper shadow-card', className)}
    >
      <header data-card-head className="flex items-start justify-between gap-3 px-4 pt-4 pb-2 max-sm:touch-none max-sm:pt-5.5">
        <div>
          <h2 className="flex flex-wrap items-baseline gap-x-2">
            <span lang="en" className="font-serif text-title font-medium">
              {word}
            </span>
            {rank && <span className="text-caption text-muted">{ordinal(rank, getLang())}</span>}
            {written && <Tag title={t("Rare à l'oral (sous-titres), courant à l'écrit")}>{t("Surtout à l'écrit")}</Tag>}
          </h2>
          <Pronunciation word={word} ipa={ipa} onSay={onSay} onOpenSounds={onOpenSounds} />
        </div>
        <Button variant="quiet" size="icon" className="-mt-1 -mr-2" aria-label={t('Fermer la fiche')} onClick={onClose}>
          <Icon name="close" />
        </Button>
      </header>
      <div key={word} data-card-scroll className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-4 pb-4">
        {loading ? (
          <output className="text-muted">{t('Chargement de la traduction…')}</output>
        ) : (
          <>
            <WordMeaning details={details} statusOf={statusOf} />
            <WordExamples examples={examples} onSay={onSay} />
            <a className="mt-3 inline-block text-muted underline underline-offset-3" href={dictionaryUrl(word)} target="_blank" rel="noopener">
              {t('Plus de sens sur Cambridge')}
            </a>
          </>
        )}
      </div>
      {children && <footer className="flex items-center justify-between gap-3 border-t border-rule px-4 py-2.5">{children}</footer>}
    </section>
  );
}
