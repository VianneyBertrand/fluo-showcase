import { Fragment } from 'react';
import { t } from '../../../../lib/i18n.js';
import { knownFirst } from '../../../../lib/word-detail.js';
import type { Related } from '@/lib/word-details';
import { Highlight } from '../ui/highlight';

export type StatusOf = (word: string) => 'known' | 'learned' | 'unknown' | null;

function Words({ label, words, statusOf }: { label: string; words: string[]; statusOf?: StatusOf }) {
  return (
    <>
      <span className="text-muted">
        {label}
        {t(' :')}
      </span>{' '}
      <span lang="en">
        {knownFirst(words, statusOf).map((word: string, i: number) => (
          <Fragment key={word}>
            {i > 0 && ', '}
            {statusOf?.(word) === 'unknown' ? (
              // The stroke is wider than the word: without this room it would cover the comma.
              <span className="mx-1">
                <Highlight title={t('Dans tes lacunes')}>{word}</Highlight>
              </span>
            ) : word}
          </Fragment>
        ))}
      </span>
    </>
  );
}

/** Synonyms and opposites on one line. `sense` names the French sense they belong to, when it is not the first one. */
export function RelatedWords({ related, sense, statusOf }: { related?: Related; sense?: string; statusOf?: StatusOf }) {
  const syn = related?.syn ?? [];
  const ant = related?.ant ?? [];
  if (!syn.length && !ant.length) return null;
  const named = sense && t('Au sens « {fr} »', { fr: sense });
  const opposites = () => {
    if (!named) return t('Contraires');
    return syn.length ? t('contraires') : t('{sense}, contraires', { sense: named });
  };
  return (
    <p className="mt-1">
      {syn.length > 0 && <Words label={named || t('Synonymes')} words={syn} statusOf={statusOf} />}
      {syn.length > 0 && ant.length > 0 && ' · '}
      {ant.length > 0 && <Words label={opposites()} words={ant} statusOf={statusOf} />}
    </p>
  );
}
