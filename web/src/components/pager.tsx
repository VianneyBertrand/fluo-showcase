import type { ReactNode } from 'react';
import { t } from '../../../lib/i18n.js';
import { Button } from './ui/button';
import { Icon } from './ui/icon';

/** The arrows around the place in a run of pages. `index` counts from 0. */
export function Pager({ label, index, total, onGo, children }: { label: string; index: number; total: number; onGo: (index: number) => void; children: ReactNode }) {
  return (
    <nav aria-label={label} className="flex items-center gap-1">
      <Button variant="quiet" size="icon" className="h-11 w-9 text-ink sm:h-11 sm:w-11" disabled={index === 0} aria-label={t('Page précédente')} onClick={() => onGo(index - 1)}>
        <Icon name="back" />
      </Button>
      {children}
      <Button variant="quiet" size="icon" className="h-11 w-9 text-ink sm:h-11 sm:w-11" disabled={index === total - 1} aria-label={t('Page suivante')} onClick={() => onGo(index + 1)}>
        <Icon name="right" />
      </Button>
    </nav>
  );
}
