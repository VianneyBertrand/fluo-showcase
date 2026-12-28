import { cn } from '@/lib/utils';

/** Where a round stands: one mark per step, the ones behind filled. `label` says it in words. */
export function StepMarks({ total, index, label }: { total: number; index: number; label: string }) {
  return (
    <ol aria-label={label} className="flex w-42 shrink-0 gap-1">
      {Array.from({ length: total }, (_, i) => (
        <li
          key={i}
          data-state={i < index ? 'done' : i === index ? 'open' : 'todo'}
          className={cn('h-1.5 flex-1 rounded-full', i < index ? 'bg-ink' : 'bg-rule-strong', i === index && 'outline-2 outline-offset-2 outline-ink')}
        />
      ))}
    </ol>
  );
}
