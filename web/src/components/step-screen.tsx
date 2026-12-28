import type { ReactNode } from 'react';
import { BackLink } from './ui/back-link';

/** The top of a screen that goes one step at a time: back to where it came from, and where the round stands. */
export function StepTop({ href, back, marks }: { href: string; back: string; marks?: ReactNode }) {
  return (
    <div className="flex items-center justify-between gap-4">
      <BackLink href={href}>
        {/* On a phone the arrow alone; the name stays for a screen reader. */}
        <span className="max-sm:sr-only">{back}</span>
      </BackLink>
      {marks}
    </div>
  );
}

/** The choices at the end of a round: one put forward, the others beside it; one per line on a phone. */
export function EndChoices({ children }: { children: ReactNode }) {
  return <div className="mt-6 flex flex-wrap gap-2.5 max-sm:flex-col">{children}</div>;
}
