import type { ReactNode } from 'react';
import { num, t } from '../../../lib/i18n.js';
import { Meter } from '@/components/ui/meter';
import { cn } from '@/lib/utils';

export interface WorkRow {
  name: string;
  where: ReactNode;
  seen: number;
  total: number;
  unit: string;
  href: string;
  action: string;
}

/** A figure out of a whole: « 2 400 sur 9 998 mots ». */
export function Count({ seen, total, unit = '' }: { seen: number; total: number; unit?: string }) {
  return (
    <>
      {num(seen)}
      <small className="text-body font-normal text-muted"> {t('sur {total} {unit}', { total: num(total), unit }).trim()}</small>
    </>
  );
}

interface RowProps {
  name: string;
  where: ReactNode;
  figure: ReactNode;
  /** From 0 to 1. */
  value: number;
  /** Where the whole row leads, and the word of its button; absent for a row that only says where you stand. */
  href?: string;
  action?: string;
}

const LAYOUT = 'flex items-center gap-5 py-3.5';

/** A row of work: its name and figure, what is left of it, how far it went. */
export function Row({ name, where, figure, value, href, action }: RowProps) {
  const body = (
    <>
      <span className="min-w-0 flex-1">
        <span className="flex items-baseline justify-between gap-3">
          <span className="text-lead font-semibold">{name}</span>
          <span className="font-semibold whitespace-nowrap tabular-nums">{figure}</span>
        </span>
        <span className="flex items-center justify-between gap-3 max-sm:flex-col max-sm:items-stretch max-sm:gap-2.5">
          <span className="min-w-0 text-muted">{where}</span>
          <Meter value={value} className="w-full sm:w-37 sm:shrink-0" />
        </span>
      </span>
      <span
        className={cn(
          'hidden h-8 w-26 shrink-0 items-center justify-center rounded-control font-medium transition sm:inline-flex',
          action && 'border border-rule-strong group-hover:border-ink group-hover:bg-ink group-hover:text-paper',
        )}
      >
        {action}
      </span>
    </>
  );
  return (
    <li className="border-t border-rule">
      {href ? (
        <a className={cn('group', LAYOUT)} href={href}>
          {body}
        </a>
      ) : (
        <div className={LAYOUT}>{body}</div>
      )}
    </li>
  );
}

/** Something in progress: the whole row leads back into it. */
export function Work({ seen, total, unit, ...row }: WorkRow) {
  return <Row {...row} figure={<Count seen={seen} total={total} unit={unit} />} value={total ? seen / total : 0} />;
}
