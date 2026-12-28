import { t } from '../../../lib/i18n.js';
import { formatRoute } from '../../../lib/route.js';
import { Pager } from '@/components/pager';
import { BackLink } from '@/components/ui/back-link';
import { cn } from '@/lib/utils';

export interface Step {
  index: number;
  done: boolean;
  open: boolean;
}

interface ExerciseHeadProps {
  band: number;
  subtitle: string;
  steps: Step[];
  onGo: (index: number) => void;
}

/**
 * Where you are and the pages, nothing else (decisions of 15 and 16/11/2026): a bar per page, filled once validated,
 * ringed when open. It stays on screen while the words scroll.
 */
export function ExerciseHead({ band, subtitle, steps, onGo }: ExerciseHeadProps) {
  const index = steps.findIndex((step) => step.open);
  return (
    <div data-sticky-head className="sticky rule-bleed top-0 z-10 -mx-4 -mt-5.5 bg-paper px-4 py-1 sm:-mx-8 sm:-mt-9 sm:px-8 lg:-mx-10 lg:px-10 @wide:flex @wide:items-center @wide:gap-6">
      <div className="flex min-w-0 flex-1 items-center gap-2">
        <BackLink href={formatRoute({ view: 'words' })}>
          <span className="max-sm:sr-only">{t('Mots')}</span>
        </BackLink>
        <h1 className="truncate text-lead font-title">
          {t('Tranche {band}k', { band })} <span className="ml-1.5 text-body font-normal text-muted">{subtitle}</span>
        </h1>
      </div>
      <div className="flex items-center gap-1 max-sm:-ml-2.5 @wide:w-95 @wide:shrink-0">
        <div className="min-w-0 flex-1">
          <Pager label={t('Pages de la tranche')} index={index} total={steps.length} onGo={onGo}>
            {/* The bars stand apart by the padding of their buttons, so each target stays 24 px wide with ten pages on a phone. */}
            <ol className="flex flex-1 sm:px-1">
              {steps.map((step) => (
                <li key={step.index} className="flex-1">
                  <button
                    type="button"
                    className="group flex h-11 w-full items-center px-0.5"
                    aria-current={step.open ? 'page' : undefined}
                    aria-label={t(step.done ? 'Page {n}, validée' : 'Page {n}', { n: step.index + 1 })}
                    onClick={() => onGo(step.index)}
                  >
                    <span className={cn('block h-1.5 w-full rounded-full group-hover:bg-muted', step.done ? 'bg-ink group-hover:bg-ink' : 'bg-rule-strong', step.open && 'outline-2 outline-offset-2 outline-ink')} />
                  </button>
                </li>
              ))}
            </ol>
          </Pager>
        </div>
        <span className="min-w-10 text-right whitespace-nowrap text-muted tabular-nums" aria-label={t('Page {n} sur {total}', { n: index + 1, total: steps.length })}>
          {index + 1}/{steps.length}
        </span>
      </div>
    </div>
  );
}
