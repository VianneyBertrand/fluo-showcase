import type { ReactNode } from 'react';
import { Link } from 'react-router';
import { cn } from '@/lib/utils';

export interface LinkTab {
  to: string;
  label: ReactNode;
  count: string;
  current: boolean;
}

/** Tabs that are links: each has its address, so Back moves between them and a reload keeps the one open. */
export function LinkTabs({ label, tabs }: { label: string; tabs: LinkTab[] }) {
  return (
    <nav aria-label={label} className="flex gap-6 border-b border-rule">
      {tabs.map((tab) => (
        <Link
          key={tab.to}
          to={tab.to}
          aria-current={tab.current ? 'page' : undefined}
          className={cn('-mb-px inline-flex h-11 items-center gap-2 border-b-2 border-transparent font-medium text-muted transition hover:text-ink', tab.current && 'border-ink font-title text-ink')}
        >
          {tab.label}
          <span className="font-medium text-muted tabular-nums">{tab.count}</span>
        </Link>
      ))}
    </nav>
  );
}
