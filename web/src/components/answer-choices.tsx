import { cva } from 'class-variance-authority';
import { cn } from '@/lib/utils';

const choiceVariants = cva('flex min-h-13 w-full items-center gap-3 rounded-button border border-rule-strong bg-paper px-3.5 py-2.5 text-left transition', {
  variants: {
    state: {
      open: 'hover:border-ink hover:bg-hover',
      right: 'border-learned ring-1 ring-learned ring-inset',
      wrong: 'text-muted line-through decoration-1',
      off: 'opacity-45',
    },
    english: { true: 'font-serif text-reading', false: 'text-lead' },
  },
});

const keyVariants = cva('hidden size-5.5 shrink-0 place-items-center rounded-control border font-sans text-caption font-semibold sm:grid', {
  variants: { right: { true: 'border-learned bg-learned text-paper', false: 'border-rule-strong text-muted' } },
});

interface AnswerChoicesProps {
  /** Unique texts: two equal choices would have no right answer. */
  options: string[];
  /** Where the right one is. */
  answer: number;
  /** The one the reader took, null while the question is open. */
  chosen: number | null;
  onChoose: (index: number) => void;
  english?: boolean;
  /** Sentences rather than words: one per line, on a computer too. */
  long?: boolean;
}

/** The choices of a question. Once answered, the right one shows, and the one taken when it was wrong. */
export function AnswerChoices({ options, answer, chosen, onChoose, english = false, long = false }: AnswerChoicesProps) {
  const answered = chosen !== null;
  const stateOf = (i: number) => {
    if (!answered) return 'open';
    if (i === answer) return 'right';
    return i === chosen ? 'wrong' : 'off';
  };
  return (
    <ol className={cn('grid gap-2', english && !long && 'grid-cols-2')}>
      {options.map((option, i) => {
        const state = stateOf(i);
        return (
          <li key={option}>
            <button type="button" className={choiceVariants({ state, english })} data-state={state} disabled={answered} onClick={() => onChoose(i)}>
              {/* The number to type on a keyboard: of no use on a phone. */}
              <kbd className={keyVariants({ right: state === 'right' })} aria-hidden="true">
                {i + 1}
              </kbd>
              <span lang={english ? 'en' : undefined}>{option}</span>
            </button>
          </li>
        );
      })}
    </ol>
  );
}
