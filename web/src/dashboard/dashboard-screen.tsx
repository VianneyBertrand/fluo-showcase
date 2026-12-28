import { PAGE, bandMarks } from '../../../lib/band-page.js';
import { gapCounts, level, phraseProgress, sweepProgress, topGaps } from '../../../lib/dashboard.js';
import { num, pct, plural, t } from '../../../lib/i18n.js';
import { formatRoute } from '../../../lib/route.js';
import { LISTS, bandStats } from '../../../lib/vocab.js';
import { Credit } from '@/components/credit';
import { WordLegend } from '@/components/legend';
import { PageDrawing } from '@/components/page-drawing';
import { ReviewWords } from '@/components/review-words';
import { buttonVariants } from '@/components/ui/button';
import { useFluo } from '@/data/fluo';
import { LIST_INFO, METHOD, milestones, nextMilestoneText, roundTo, tagOf, type Level } from '@/data/lists';
import type { ListId } from '@/data/types';
import { Work, type WorkRow } from '@/components/work';

export interface BandStat {
  band: number;
  seen: number;
  total: number;
  unknown: number;
  learned: number;
  knownRate: number;
}

/** One list as the dashboard needs it: its bands, how far its sweep went, and the page where it resumes. */
function useStanding(list: ListId) {
  const { lists, sheetOfList, bandPages } = useFluo();
  const stats = bandStats(lists[list], sheetOfList(list)) as unknown as BandStat[];
  const progress = sweepProgress(stats) as { seen: number; total: number; started: boolean; finished: boolean; band: number };
  const { pages, index } = bandPages(list, progress.band);
  return { list, stats, progress, page: index + 1, pages: pages.length };
}

/** The level: the estimate of known word families, what it opens up, and the ten bands of Nation's list, each as its page. */
function LevelSection({ stats }: { stats: BandStat[] }) {
  const { sheetOfList, bandPages } = useFluo();
  const at = level(stats) as Level | null;
  const reached = at?.reached ? milestones[at.reached] : null;
  return (
    <section className="mt-7" aria-label={t('Ton niveau')}>
      <p className="max-w-120 text-headline font-title text-balance">
        {at ? t('Tu connais environ {n} familles de mots.', { n: num(roundTo(at.known, 50)) }) : t('Passe en revue les mots les plus fréquents pour situer ton niveau.')}
      </p>
      <p className="mt-3.5 max-w-160 text-lead text-muted">{at ? `${reached ? `${t(reached.text)} ` : ''}${nextMilestoneText(at)}` : t(METHOD)}</p>
      <ol className="mt-8 grid grid-cols-5 gap-x-3 gap-y-5.5 sm:grid-cols-10 sm:gap-x-4 sm:gap-y-0">
        {stats.map((s) => {
          const tag = tagOf(s.band);
          const state = s.seen ? t('{rate} connus, {gaps}', { rate: pct(s.knownRate), gaps: plural(s.unknown, 'lacune', 'lacunes') }) : t('pas encore lue');
          const within = Boolean(at && s.band <= at.reached);
          const marks = bandMarks(bandPages('nation', s.band).pages.flat(), sheetOfList('nation'));
          return (
            <li key={s.band}>
              {/* Named by what it shows, then what the drawing says: the words seen on it are in its name. */}
              <a className="group block pb-1" href={formatRoute({ view: 'exercise', list: 'nation', band: s.band })}>
                <span className="block font-title tabular-nums">{s.band}k</span>{' '}
                <span className={`min-h-9 text-caption max-sm:sr-only sm:block ${within ? 'text-ink' : 'text-muted'}`}>{tag}</span>
                <span className="sr-only">, {state}</span>
                <span className="mt-2.5 block border-t border-rule pt-2.5 group-hover:border-muted">
                  <PageDrawing marks={marks} size={PAGE.small} />
                </span>
              </a>
            </li>
          );
        })}
      </ol>
      <WordLegend note={t("Liste de Nation, par tranche de 1\u202f000 familles. Estimation d'après les tranches commencées.")} />
    </section>
  );
}

function phraseHref(next: { kind: string; id: string } | null) {
  if (!next) return formatRoute({ view: 'phrases' });
  if (next.kind === 'situation') return formatRoute({ view: 'phrase-list', kind: 'situation', id: next.id });
  return formatRoute({ view: 'phrase-family', id: next.id });
}

const action = (finished: boolean, started: boolean) => {
  if (finished) return t('Revoir');
  return started ? t('Reprendre') : t('Commencer');
};

/** What is in progress: the two word lists and the phrases, each with how far it went and the way back in. */
function Works({ standings }: { standings: Record<ListId, ReturnType<typeof useStanding>> }) {
  const { library, phrases } = useFluo();
  const rows: WorkRow[] = (LISTS as ListId[]).map((list) => {
    const { progress, page, pages } = standings[list];
    return {
      name: t(LIST_INFO[list].label),
      where: progress.finished ? t('Tous les mots lus') : t('Tranche {band}k, page {page} sur {pages}', { band: progress.band, page, pages }),
      seen: progress.seen,
      total: progress.total,
      unit: t('mots'),
      href: formatRoute({ view: 'exercise', list, band: progress.band }),
      action: action(progress.finished, progress.started),
    };
  });
  const told = phraseProgress(library, phrases) as { seen: number; total: number; started: boolean; finished: boolean; next: { kind: string; id: string; label: string } | null };
  if (told.total) {
    rows.push({
      name: t('Phrases'),
      where: told.next ? told.next.label : t('Toutes les phrases lues'),
      seen: told.seen,
      total: told.total,
      unit: t('phrases'),
      href: phraseHref(told.next),
      action: action(told.finished, told.started),
    });
  }
  return (
    <section className="@wide:col-span-3">
      <h2 className="text-lead font-title">{t('En cours')}</h2>
      <ul className="mt-3 border-b border-rule">
        {rows.map((row) => (
          <Work key={row.name} {...row} />
        ))}
      </ul>
    </section>
  );
}

/** What is left to review: the count, and the first gaps of the chosen list, the ones met most often. */
function Review() {
  const { list, words, sheet, library, phrases } = useFluo();
  const counts = gapCounts({ words, sheet, library, phrases }) as { words: number; phrases: number; total: number };
  const top = topGaps(words, sheet, 12) as string[];
  return (
    <section className="@wide:col-span-2">
      <h2 className="text-lead font-title">{t('À revoir')}</h2>
      {counts.total ? (
        <>
          <p className="mt-3 border-t border-rule pt-3.5 text-muted">
            {t('{words} de {list}, {phrases}.', { words: plural(counts.words, 'mot', 'mots'), list: t(LIST_INFO[list].inText), phrases: counts.phrases ? plural(counts.phrases, 'phrase', 'phrases') : t('aucune phrase') })}
          </p>
          {top.length > 0 && <ReviewWords words={top} list={list} />}
          <a className="mt-4.5 inline-block font-semibold underline decoration-rule-strong underline-offset-4 hover:decoration-ink" href={formatRoute({ view: 'gaps' })}>
            {counts.total > 1 ? t('Voir les {n} lacunes', { n: num(counts.total) }) : t('Voir la lacune')}
          </a>
        </>
      ) : (
        <p className="mt-3 max-w-120 border-t border-rule pt-3.5 text-muted">{t("Rien à revoir pour l'instant. Ce que tu surlignes en passant une page en revue arrive ici.")}</p>
      )}
    </section>
  );
}

/** Home (decision of 26/11/2026): where the reader stands, what is in progress, what is left to review. */
export function DashboardScreen() {
  const { list } = useFluo();
  const standings = { nation: useStanding('nation'), subtitles: useStanding('subtitles') };
  const mine = standings[list].progress;
  const cta = buttonVariants({ className: 'max-sm:h-11 max-sm:w-full' });
  return (
    <>
      <div className="flex min-h-9 flex-wrap items-center justify-between gap-x-4 gap-y-3">
        <h1 className="text-title font-title">{t('Tableau de bord')}</h1>
        {mine.finished ? (
          <a className={cta} href={formatRoute({ view: 'gaps' })}>
            {t('Voir les lacunes')}
          </a>
        ) : (
          <a className={cta} href={formatRoute({ view: 'exercise', list, band: mine.band })}>
            {mine.started ? t('Reprendre la tranche {band}k', { band: mine.band }) : t('Commencer')}
          </a>
        )}
      </div>
      <LevelSection stats={standings.nation.stats} />
      <div className="mt-9 grid gap-10 @wide:mt-12 @wide:grid-cols-5 @wide:gap-14">
        <Works standings={standings} />
        <Review />
      </div>
      <Credit />
    </>
  );
}
