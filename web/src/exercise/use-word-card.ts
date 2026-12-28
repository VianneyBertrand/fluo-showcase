import { useCallback, useEffect, useRef, useState } from 'react';
import { hoverMayOpen } from '../../../lib/word-detail.js';

export interface OpenCard {
  word: string;
  anchor: HTMLElement;
  keyboard: boolean;
  /** Opened by a long press or the keyboard: it stays. Opened by the mouse over the word: it leaves with the mouse. */
  pinned: boolean;
}

/**
 * The card of a word of the grid, opened without marking it: a mouse resting on the letters of a word, or a long
 * press (decision of 28/12/2026). Closed on purpose, it does not come back until the mouse moves.
 */
export function useWordCard() {
  const [card, setCard] = useState<OpenCard | null>(null);
  const pinned = useRef(false);
  const timers = useRef<{ open?: number; close?: number }>({});
  const pointer = useRef({ x: 0, y: 0 });
  const closedAt = useRef<{ x: number; y: number } | null>(null);

  const stop = useCallback(() => {
    window.clearTimeout(timers.current.open);
    window.clearTimeout(timers.current.close);
  }, []);

  const show = useCallback(
    (next: OpenCard) => {
      stop();
      pinned.current = next.pinned;
      setCard(next);
    },
    [stop],
  );

  const close = useCallback(() => {
    stop();
    closedAt.current = { ...pointer.current };
    pinned.current = false;
    setCard(null);
  }, [stop]);

  const hover = useCallback(
    (word: string, anchor: HTMLElement) => {
      window.clearTimeout(timers.current.open);
      const may = () => hoverMayOpen({ pinned: pinned.current, closedAt: closedAt.current }, pointer.current);
      timers.current.open = window.setTimeout(() => {
        if (may()) show({ word, anchor, keyboard: false, pinned: false });
      // Long enough for a click on its way not to meet a card.
      }, 700);
    },
    [show],
  );

  const leave = useCallback(() => {
    window.clearTimeout(timers.current.open);
    // One closing at a time: a second word left on the way to the card must not orphan the first timer.
    window.clearTimeout(timers.current.close);
    if (!pinned.current) timers.current.close = window.setTimeout(() => setCard(null), 200);
  }, []);

  const stay = useCallback(() => window.clearTimeout(timers.current.close), []);

  useEffect(() => {
    const onMove = (event: PointerEvent) => {
      pointer.current = { x: event.clientX, y: event.clientY };
      if (closedAt.current && hoverMayOpen({ pinned: false, closedAt: closedAt.current }, pointer.current)) closedAt.current = null;
    };
    document.addEventListener('pointermove', onMove);
    return () => {
      document.removeEventListener('pointermove', onMove);
      stop();
    };
  }, [stop]);

  return { card, show, close, hover, leave, stay };
}
