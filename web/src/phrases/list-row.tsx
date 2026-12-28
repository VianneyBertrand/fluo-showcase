import type { ReactNode } from 'react';
import { t, num, plural } from '../../../lib/i18n.js';
import { PHRASE_PAGE, pageMarks } from '../../../lib/phrase-page.js';
import { PageDrawing } from '@/components/page-drawing';
import { Highlight } from '@/components/ui/highlight';
import { useFluo } from '@/data/fluo';
import { cn } from '@/lib/utils';

export interface ListCounts {
  total: number;
  seen: number;
  unknown: number;
  learned: number;
}

/** « 20 lues sur 135 », « 1 lue sur 3 »: how far the reading of a list went. */
const readOf = (row: ListCounts) => t(row.seen > 1 ? '{seen} lues sur {total}' : '{seen} lue sur {total}', { seen: num(row.seen), total: num(row.total) });

/** Nothing read: how many it holds. Else what was highlighted, what was learned since, how far the reading went. */
function Figures({ row, unread }: { row: ListCounts; unread: string }) {
  if (!row.seen) return <span>{unread}</span>;
  return (
    <>
      <span>
        {row.unknown ? (
          <>
            <span className="mr-1.5 ml-0.5 font-semibold">
              <Highlight>{num(row.unknown)}</Highlight>
            </span>
            {t(row.unknown > 1 ? 'lacunes' : 'lacune')}
          </>
        ) : (
          t('aucune lacune')
        )}
      </span>
      {row.learned > 0 && <span>{t(row.learned > 1 ? '{n} apprises depuis' : '{n} apprise depuis', { n: num(row.learned) })}</span>}
      <span>{readOf(row)}</span>
    </>
  );
}

interface ListRowProps {
  row: ListCounts;
  href: string;
  label: string;
  labelLang?: string;
  description?: ReactNode;
  /** What its drawing draws (pageKey of lib/phrase-page.js). */
  drawing: string;
  /** Its way in, in words. */
  way: string;
  /** Its size, said when nothing of it was read. */
  unread: string;
  /** The reading goes on here: the way in looks like a button. */
  next?: boolean;
  /** One line per list, for a long index of small lists. */
  compact?: boolean;
}

/** A list of phrases, set as a band of words: the name is the only link, and the whole row is its target. */
export function ListRow({ row, href, label, labelLang, description, drawing, way, unread, next = false, compact = false }: ListRowProps) {
  const { library, phrases } = useFluo();
  const state = row.seen ? `${readOf(row)}, ${plural(row.unknown, 'lacune', 'lacunes')}` : `${unread}, ${t('pas encore lue')}`;
  return (
    <li className={cn('group relative border-t border-rule', compact ? 'row-compact py-3' : 'row-list pt-4.5 pb-3.5 @wide:pt-5.5 @wide:pb-6')}>
      <div className="area-name min-w-0">
        <h3 lang={labelLang} className={cn('text-balance', labelLang === 'en' ? 'font-serif text-reading' : 'text-lead font-title')}>
          <a className="decoration-rule-strong underline-offset-4 group-hover:underline after:absolute after:inset-0" href={href} aria-label={t('{list} : {state}. {action}', { list: label, state, action: way })}>
            {label}
          </a>
        </h3>
        {description && <p className={cn('text-muted', compact ? 'mt-0.5' : 'mt-1.5')}>{description}</p>}
      </div>
      <span aria-hidden="true" className={cn('area-page block', compact ? 'mt-2 @wide:mt-0' : 'pt-3.5 @wide:pt-1.5')}>
        <PageDrawing marks={pageMarks(library, phrases, drawing)} size={PHRASE_PAGE} />
      </span>
      {!compact && (
        <span
          aria-hidden="true"
          className={cn('area-go inline-flex h-8 items-center justify-self-end whitespace-nowrap font-medium mt-2.5 @wide:mt-0', next ? 'rounded-control bg-ink px-3 text-paper group-hover:opacity-85' : 'text-muted group-hover:text-ink')}
        >
          {way}
        </span>
      )}
      <p className={cn('area-figs flex flex-wrap gap-x-3.5 text-muted tabular-nums', compact ? 'mt-2 @wide:mt-0 @wide:justify-end' : 'mt-2.5 @wide:mt-1.5 @wide:flex-col @wide:items-end @wide:justify-self-end @wide:text-right')}>
        <Figures row={row} unread={unread} />
      </p>
    </li>
  );
}
