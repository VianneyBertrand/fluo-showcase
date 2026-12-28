import type { ReactNode } from 'react';

/**
 * One block of gaps: on the left its name and how many it holds, on the right its words or phrases. On a wide column the
 * name stays in sight while its words scroll; narrow, it sits on a line above them.
 */
export function GapBand({ id, name, count, children }: { id?: string; name: ReactNode; count: ReactNode; children: ReactNode }) {
  return (
    <section id={id} className="flex scroll-mt-4 flex-col border-t border-rule pb-7 @wide:flex-row @wide:gap-6 @wide:pb-9">
      <div className="flex items-baseline justify-between gap-4 py-3.5 @wide:sticky @wide:top-0 @wide:w-32 @wide:shrink-0 @wide:flex-col @wide:items-start @wide:justify-start @wide:gap-2.5 @wide:self-start @wide:pb-0">
        {name}
        <p className="whitespace-nowrap text-muted tabular-nums">{count}</p>
      </div>
      <div className="min-w-0 flex-1">{children}</div>
    </section>
  );
}
