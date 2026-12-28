import type { ReactNode } from 'react';
import { cn } from '@/lib/utils';

/** A small grey label: the nature of a word, where a phrase serves. */
export function Tag({ children, title, strong = false }: { children: ReactNode; title?: string; strong?: boolean }) {
  return (
    <span title={title} className={cn('inline-block rounded-tag bg-soft px-1.5 font-sans text-caption font-medium text-muted', strong && 'border border-rule-strong py-0.5 font-semibold text-ink')}>
      {children}
    </span>
  );
}
