import { PAGE, bandGaps, bandMarks, bandTaste } from '../../../lib/band-page.js';
import { num, pct, plural, t } from '../../../lib/i18n.js';
import { SOURCES } from '../../../lib/milestones.js';
import { formatRoute } from '../../../lib/route.js';
import { PageDrawing } from '@/components/page-drawing';
import { ReviewWords } from '@/components/review-words';
import { buttonVariants } from '@/components/ui/button';
import { Highlight } from '@/components/ui/highlight';
import { Icon } from '@/components/ui/icon';
import type { BandStat } from '@/dashboard/dashboard-screen';
import { useFluo } from '@/data/fluo';
import { bandRange, milestones, tagOf } from '@/data/lists';
import { RichText } from '@/lib/rich-text';
import { cn } from '@/lib/utils';

const sources = SOURCES as Record<string, { url: string; label: string }>;

/** The figures of a band: how much was known, what is highlighted, how far the reading went. */
function Figures({ stat }: { stat: BandStat }) {
  if (!stat.seen) return <span>{plural(stat.total, 'mot', 'mots')}</span>;
  return (
    <>
      <span>
        <RichText text={t("{rate} connus d'emblée")} slots={{ rate: <strong className="font-semibold text-ink">{pct(stat.knownRate)}</strong> }} />
      </span>
      <span>
        {stat.unknown ? (
          <>
            <span className="mr-1.5 ml-0.5 font-semibold">
              <Highlight>{num(stat.unknown)}</Highlight>
            </span>
            {t(stat.unknown > 1 ? 'lacunes' : 'lacune')}
          </>
        ) : (
          t('aucune lacune')
        )}
      </span>
      {stat.learned > 0 && <span>{t('{n} appris depuis', { n: num(stat.learned) })}</span>}
      <span>{t('{seen} lus sur {total}', { seen: num(stat.seen), total: num(stat.total) })}</span>
    </>
  );
}

/** The words of a band under its page: its gaps, or a taste of what waits in it; on Nation's list, what it opens up. */
function Detail({ stat }: { stat: BandStat }) {
  const { list, words, sheet, bandPages } = useFluo();
  const gapWords = bandGaps(words, sheet, stat.band) as string[];
  const milestone = list === 'nation' ? milestones[stat.band] : null;
  let body;
  if (gapWords.length) body = <ReviewWords words={gapWords} list={list} />;
  else if (stat.seen) body = <p className="text-muted">{stat.seen < stat.total ? t("Rien de surligné dans cette tranche pour l'instant.") : t('Rien de surligné dans cette tranche.')}</p>;
  else {
    const taste = bandTaste(bandPages(list, stat.band).pages.flat(), sheet) as string[];
    body = (
      <p className="text-muted">
        <RichText
          text={t('Pas encore lue. Des mots comme {words}…')}
          slots={{
            words: (
              <span lang="en" className="font-serif text-reading text-ink italic">
                {taste.join(', ')}
              </span>
            ),
          }}
        />
      </p>
    );
  }
  return (
    <div id={`band-detail-${stat.band}`} className="area-detail mt-3 @wide:mt-5">
      {body}
      {milestone && (
        <>
          <p className="mt-3.5 max-w-160">{t(milestone.text)}</p>
          <p className="mt-1.5 text-caption text-muted">
            {milestone.sources.map((key, i) => (
              <span key={key}>
                {i > 0 && ', '}
                <a className="underline underline-offset-2" href={sources[key]?.url} target="_blank" rel="noopener">
                  {t(sources[key]?.label ?? '')}
                </a>
              </span>
            ))}
          </p>
        </>
      )}
    </div>
  );
}

/** A band: its name, its page, its way in, its figures and, unfolded, its words. */
export function BandRow({ stat, open, onToggle }: { stat: BandStat; open: boolean; onToggle: () => void }) {
  const { list, sheet, bandPages } = useFluo();
  const { band, seen, total } = stat;
  const { pages, index } = bandPages(list, band);
  const href = formatRoute({ view: 'exercise', list, band });
  let action = t('Continuer, page {page} sur {pages}', { page: index + 1, pages: pages.length });
  if (seen === 0) action = t('Commencer');
  else if (seen === total) action = t('Revoir');
  const state = seen ? t("{rate} connus d'emblée, {seen} mots lus sur {total}, {gaps}", { rate: pct(stat.knownRate), seen: num(seen), total: num(total), gaps: plural(stat.unknown, 'lacune', 'lacunes') }) : t('pas encore lue');
  const going = seen > 0 && seen < total;
  const tag = list === 'nation' ? tagOf(band) : null;
  return (
    <li className="row-band border-t border-rule pt-4.5 pb-3.5 @wide:pt-5.5 @wide:pb-6">
      <div className="area-name flex items-baseline gap-3 @wide:flex-col @wide:items-start @wide:gap-2">
        <span className={cn('text-title font-title tabular-nums @wide:text-headline', seen === 0 && 'text-muted')}>{band}k</span>
        {tag && <span className={cn('font-semibold', seen === 0 && 'text-muted')}>{tag}</span>}
        <span className={cn('text-caption whitespace-nowrap text-muted', tag && 'hidden @wide:inline')}>{bandRange(band)}</span>
      </div>
      <a className="area-page block pt-3.5 @wide:pt-0.5" href={href} tabIndex={-1} aria-hidden="true">
        <PageDrawing marks={bandMarks(pages.flat(), sheet)} size={PAGE.large} />
      </a>
      <a
        className={cn('area-go justify-self-end', buttonVariants({ variant: going ? 'primary' : 'quiet', size: 'sm' }))}
        href={href}
        aria-label={t('Tranche {band}k, {range} : {state}. {action}', { band, range: bandRange(band), state, action })}
      >
        {action}
      </a>
      <p className="area-figs mt-3 flex flex-wrap gap-x-3.5 text-muted tabular-nums @wide:mt-1.5 @wide:flex-col @wide:items-end @wide:justify-self-end @wide:text-right">
        <Figures stat={stat} />
      </p>
      <button
        type="button"
        className="area-more mt-3 inline-flex h-8 items-center gap-1 justify-self-end text-muted hover:text-ink @wide:mt-1.5"
        aria-expanded={open}
        aria-controls={open ? `band-detail-${band}` : undefined}
        aria-label={t('Détail de la tranche {band}k', { band })}
        onClick={onToggle}
      >
        {t('Détail')}
        <Icon name="down" className={cn('transition', open && 'rotate-180')} />
      </button>
      {open && <Detail stat={stat} />}
    </li>
  );
}
