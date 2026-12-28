import { gapCounts, level, sweepProgress } from '../../../lib/dashboard.js';
import { readHeadline } from '../../../lib/band-page.js';
import { num, t } from '../../../lib/i18n.js';
import { standing } from '../../../lib/milestones.js';
import { bandStats, resumeBand } from '../../../lib/vocab.js';
import { Credit } from '@/components/credit';
import { Headline } from '@/components/headline';
import { WordLegend } from '@/components/legend';
import { ListChoice } from '@/components/list-choice';
import type { BandStat } from '@/dashboard/dashboard-screen';
import { useFluo } from '@/data/fluo';
import { LIST_INFO, METHOD, nextMilestoneText, roundTo, type Level } from '@/data/lists';
import { RichText } from '@/lib/rich-text';
import { BandRow } from './band-row';

/**
 * Mots: what was read and highlighted in the chosen list, then one band after the other, each drawn as its page. A band
 * opens its exercise.
 */
export function WordsScreen() {
  const { list, setList, words, sheet, library, phrases, unfolded, unfold } = useFluo();
  const stats = bandStats(words, sheet) as unknown as BandStat[];
  const nation = list === 'nation';
  const progress = sweepProgress(stats) as { seen: number; total: number; started: boolean };
  const head = readHeadline({ seen: progress.seen, total: progress.total, gaps: (gapCounts({ words, sheet, library, phrases }) as { words: number }).words }) as {
    lead: string;
    count: string | null;
    rest: string | null;
  };
  const at = nation ? (level(stats) as Level | null) : null;
  // The band open by default is the one where the sweep resumes.
  const chosen = unfolded(list);
  const open = chosen === undefined ? (resumeBand(stats) as number) : chosen;
  return (
    <>
      <div className="flex flex-wrap items-start justify-between gap-x-6 gap-y-4">
        <Headline {...head} />
        <ListChoice value={list} onChange={setList} />
      </div>
      <p className="mt-4 max-w-160 text-lead text-muted">
        {at ? (
          <>
            <RichText
              text={t('Tu connais environ <strong>{n} familles de mots</strong> sur les {total} premières.', { total: num((standing(stats) as { total: number }).total) })}
              slots={{ n: num(roundTo(at.known, 50)) }}
            />{' '}
            {nextMilestoneText(at)}
          </>
        ) : (
          [LIST_INFO[list].about && t(LIST_INFO[list].about), progress.started ? '' : t(METHOD)].filter(Boolean).join(' ')
        )}
      </p>
      <ol className="mt-9 border-b border-rule">
        {stats.map((s) => (
          <BandRow key={s.band} stat={s} open={open === s.band} onToggle={() => unfold(list, open === s.band ? null : s.band)} />
        ))}
      </ol>
      <WordLegend note={t(LIST_INFO[list].note)} />
      <Credit />
    </>
  );
}
