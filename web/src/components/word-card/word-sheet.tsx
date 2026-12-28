import { useEffect, useRef, type ReactNode } from 'react';
import { useCardPlacement } from './use-card-placement';

interface WordSheetProps {
  anchor: HTMLElement;
  keyboard: boolean;
  onClose: () => void;
  /** A card opened by hovering stays while the mouse is on it. */
  onPointerEnter?: () => void;
  onPointerLeave?: () => void;
  children: ReactNode;
}

/**
 * Holds a word card where it opens. `keyboard`: opened from the keyboard, so the focus goes into the card, and back to
 * the word when it closes.
 */
export function WordSheet({ anchor, keyboard, onClose, onPointerEnter, onPointerLeave, children }: WordSheetProps) {
  const ref = useRef<HTMLDialogElement>(null);
  useCardPlacement(ref, anchor, onClose);
  useEffect(() => {
    if (!keyboard) return undefined;
    const card = ref.current;
    card?.querySelector('button')?.focus();
    return () => {
      if (!document.activeElement || document.activeElement === document.body || card?.contains(document.activeElement)) anchor.closest('button')?.focus();
    };
  }, [anchor, keyboard]);
  return (
    <dialog open ref={ref} onPointerEnter={onPointerEnter} onPointerLeave={onPointerLeave} className="max-sm:sheet-half fixed right-auto z-20 m-0 flex flex-col border-0 bg-transparent p-0 text-ink max-sm:inset-x-0 max-sm:top-auto max-sm:bottom-0 max-sm:w-full">
      <span aria-hidden="true" className="pointer-events-none absolute top-2 left-1/2 z-10 -ml-4.5 h-1 w-9 rounded-full bg-rule-strong sm:hidden" />
      {children}
    </dialog>
  );
}
