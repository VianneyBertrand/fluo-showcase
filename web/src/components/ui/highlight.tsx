import type { ReactNode } from 'react';
import { cn } from '@/lib/utils';

/**
 * The yellow means one thing: what you do not know yet (docs/DESIGN.md). Never a decoration.
 * One word or one figure gets a stroke of the marker; `lines` is for a text that can run over several lines.
 * `english`: a word to learn, set in the serif. `fresh`: just made, the stroke is drawn once.
 */
export function Highlight({ children, lines = false, english = false, fresh = false, title }: { children: ReactNode; lines?: boolean; english?: boolean; fresh?: boolean; title?: string }) {
  return (
    <mark lang={english ? 'en' : undefined} title={title} className={cn('text-fluo-ink', lines ? 'band' : 'stroke bg-transparent', !lines && english && 'stroke-serif', fresh && (lines ? 'band-drawn' : 'drawn-once'))}>
      {children}
    </mark>
  );
}
