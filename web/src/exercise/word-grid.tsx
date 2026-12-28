import type { PointerEvent } from 'react';
import { Highlight } from '@/components/ui/highlight';
import { cn } from '@/lib/utils';
import { useLongPress } from './use-long-press';

export interface GridWord {
  word: string;
  /** 'pending': not answered yet. */
  status: string;
}

interface WordGridProps {
  words: GridWord[];
  /** The word just marked: its stroke is drawn once, the others stay still. */
  fresh: string | null;
  onTouch: (word: string) => void;
  /** Its card asked for, without marking it: a long press, or Shift and Enter. */
  onOpen: (word: string, anchor: HTMLElement, keyboard: boolean) => void;
  /** The pointer of a mouse on the letters of a word, and off them. */
  onHover: (word: string, anchor: HTMLElement) => void;
  onLeave: () => void;
}

const TONE: Record<string, string> = {
  known: 'text-muted',
  learned: 'text-learned underline underline-offset-4',
};

/** Words set like a page of text: you mark the ones you don't know, with the highlighter. */
export function WordGrid({ words, fresh, onTouch, onOpen, onHover, onLeave }: WordGridProps) {
  const longPress = useLongPress();
  const open = (word: string, button: HTMLElement, keyboard: boolean) => {
    const anchor = button.firstElementChild;
    if (anchor instanceof HTMLElement) onOpen(word, anchor, keyboard);
  };
  const over = (word: string) => (event: PointerEvent<HTMLSpanElement>) => {
    if (event.pointerType === 'mouse') onHover(word, event.currentTarget);
  };
  return (
    <ul lang="en" className="word-grid mt-4.5">
      {words.map(({ word, status }) => (
        <li key={word}>
          <button
            type="button"
            className="group w-full py-1.5 text-left font-serif text-reading no-callout pointer-coarse:select-none"
            data-word={word}
            aria-pressed={status === 'unknown'}
            aria-keyshortcuts="Shift+Enter"
            onClick={(event) => {
              if (!longPress.swallowed(event.detail)) onTouch(word);
            }}
            onKeyDown={(event) => {
              if (event.key !== 'Enter' || !event.shiftKey) return;
              event.preventDefault();
              open(word, event.currentTarget, true);
            }}
            // In place of the phone's own menu. A screen reader's "touch and hold" comes here too, with no press to time.
            onContextMenu={(event) => {
              event.preventDefault();
              longPress.held();
              open(word, event.currentTarget, false);
            }}
            {...longPress.handlers((button) => open(word, button, false))}
          >
            <span
              className={cn(TONE[status], status !== 'unknown' && 'decoration-rule-strong underline-offset-4 group-hover:underline')}
              onPointerEnter={over(word)}
              onPointerLeave={onLeave}
            >
              {status === 'unknown' ? <Highlight english fresh={word === fresh}>{word}</Highlight> : word}
            </span>
          </button>
        </li>
      ))}
    </ul>
  );
}
