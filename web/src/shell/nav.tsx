import { t, tx } from '../../../lib/i18n.js';
import { formatRoute } from '../../../lib/route.js';
import { Icon, type IconName } from '@/components/ui/icon';
import { cn } from '@/lib/utils';

interface Entry {
  icon: IconName;
  label: string;
  /** The word under the drawing in the bar of a phone. */
  short: string;
  view: string;
  /** The title above it in the sidebar, when it opens a group. */
  group?: string;
}

const ENTRIES: Entry[] = [
  { icon: 'home', label: tx('Tableau de bord'), short: tx('Accueil'), view: 'home' },
  { icon: 'words', label: tx('Mots'), short: tx('Mots'), view: 'words', group: tx('Repérer') },
  { icon: 'phrases', label: tx('Phrases'), short: tx('Phrases'), view: 'phrases' },
  { icon: 'gaps', label: tx('Lacunes'), short: tx('Lacunes'), view: 'gaps', group: tx('Réviser') },
  { icon: 'sounds', label: tx('Prononciation'), short: tx('Sons'), view: 'sounds', group: tx('Comprendre') },
  { icon: 'tests', label: tx('Tests'), short: tx('Tests'), view: 'levels', group: tx("S'évaluer") },
];

/** One navigation, three shapes: a bar of tabs at the bottom of a phone, a rail of icons, then a sidebar. */
export function Nav({ current, count, countLabel }: { current: string; count: string; countLabel: string }) {
  return (
    <nav
      aria-label={t('Écrans')}
      className="bar-safe fixed inset-x-0 bottom-0 z-10 flex border-t border-rule bg-paper px-1 pt-1.5 sm:static sm:flex-col sm:items-center sm:gap-0.5 sm:border-0 sm:bg-transparent sm:p-0 lg:items-stretch"
    >
      {ENTRIES.map((entry) => {
        const open = entry.view === current;
        return (
          <div key={entry.view} className="contents">
            {entry.group && (
              <p className="hidden sm:my-2.5 sm:block sm:h-px sm:w-6 sm:overflow-hidden sm:bg-rule-strong sm:text-transparent lg:mt-4.5 lg:mb-1 lg:h-auto lg:w-auto lg:bg-transparent lg:px-2.5 lg:text-caption lg:font-medium lg:text-muted">
                {t(entry.group)}
              </p>
            )}
            <a
              href={formatRoute({ view: entry.view })}
              aria-current={open ? 'page' : undefined}
              className={cn(
                'relative flex h-12 min-w-0 flex-1 flex-col items-center justify-center gap-0.5 rounded-button text-caption font-medium text-muted transition sm:size-10 sm:flex-none lg:h-8.5 lg:w-auto lg:flex-row lg:justify-start lg:gap-2.5 lg:rounded-control lg:px-2.5 lg:text-body lg:text-ink lg:hover:bg-hover',
                open && 'text-ink sm:max-lg:bg-press lg:bg-press lg:font-title lg:hover:bg-press',
              )}
            >
              <Icon name={entry.icon} className={cn(!open && 'lg:text-muted', 'sm:text-muted', open && 'sm:text-ink')} />
              <span className="sr-only lg:not-sr-only">{t(entry.label)}</span>
              <span className="sm:hidden" aria-hidden="true">
                {t(entry.short)}
              </span>
              {entry.view === 'gaps' && count && (
                <span className="absolute top-0.5 right-1/2 -mr-8 sm:-top-px sm:right-0 sm:-mr-2 lg:static lg:mr-1 lg:ml-auto">
                  <mark title={countLabel} className="stroke bg-transparent text-caption font-title text-fluo-ink tabular-nums">
                    {count}
                  </mark>
                </span>
              )}
            </a>
          </div>
        );
      })}
    </nav>
  );
}
