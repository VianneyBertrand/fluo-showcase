import type { ReactNode } from 'react';

/** The foot of a page being swept: its score and the button that validates it, always at hand. */
export function PageActions({ score, children }: { score: ReactNode; children: ReactNode }) {
  return (
    <div className="sticky bottom-0 mt-6 flex items-center justify-between gap-4 border-t border-rule bg-paper py-3">
      <span className="text-muted tabular-nums">{score}</span>
      {children}
    </div>
  );
}
