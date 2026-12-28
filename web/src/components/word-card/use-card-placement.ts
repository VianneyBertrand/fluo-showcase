import { useEffect, useLayoutEffect, useRef, type RefObject } from 'react';
import { cardPosition, revealScroll } from '../../../../lib/word-detail.js';

/** A phone: the card is a sheet at the bottom (CSS), over a list that stays in use. */
const isSheet = () => window.matchMedia('(max-width: 640px)').matches;

/** How far the sheet is pulled down before it closes. */
const CLOSE_DRAG = 56;

/**
 * Where the card of a word goes and how it is closed:
 * beside the word on a large screen; on a phone a sheet that brings the word into view once, scrolls only inside
 * itself, and closes when its head is pulled down.
 */
export function useCardPlacement(ref: RefObject<HTMLElement | null>, anchor: HTMLElement, onClose: () => void) {
  const revealed = useRef<HTMLElement>(null);

  // Placed at every render: the card grows when its dictionaries arrive.
  useLayoutEffect(() => {
    const card = ref.current;
    if (!card) return undefined;
    const place = () => {
      if (isSheet()) {
        Object.assign(card.style, { left: '', top: '', width: '', maxHeight: '' });
        // The list gets as much room below as the sheet takes, so that its last words can come above it.
        document.body.style.setProperty('--sheet', `${card.offsetHeight}px`);
        if (revealed.current !== anchor) {
          revealed.current = anchor;
          const top = document.querySelector('[data-sticky-head]')?.getBoundingClientRect().bottom ?? 0;
          const delta = revealScroll(anchor.getBoundingClientRect(), { top, bottom: window.innerHeight - card.offsetHeight });
          if (delta) window.scrollBy({ top: delta, behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
        }
        return;
      }
      document.body.style.removeProperty('--sheet');
      // Measured at its full height, which would bring the text being read back to the top.
      const scroller = card.querySelector('[data-card-scroll]');
      const scrolled = scroller?.scrollTop ?? 0;
      Object.assign(card.style, { width: '360px', maxHeight: 'none' });
      const position = cardPosition(
        anchor.getBoundingClientRect(),
        { width: 360, height: card.offsetHeight },
        { width: document.documentElement.clientWidth, height: window.innerHeight },
      );
      Object.assign(card.style, { left: `${position.left}px`, top: `${position.top}px`, width: `${position.width}px`, maxHeight: `${position.maxHeight}px` });
      if (scroller) scroller.scrollTop = scrolled;
    };
    place();
    window.addEventListener('resize', place);
    window.addEventListener('scroll', place, { passive: true });
    return () => {
      window.removeEventListener('resize', place);
      window.removeEventListener('scroll', place);
    };
  });

  useEffect(() => () => void document.body.style.removeProperty('--sheet'), []);

  // Escape, or a click elsewhere than on the card or a button. Not the sheet of a phone: it stays open while the list
  // behind is scrolled and touched.
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose();
    };
    const onClick = (event: MouseEvent) => {
      const target = event.target as Element;
      if (!isSheet() && !target.closest('button') && !ref.current?.contains(target)) onClose();
    };
    document.addEventListener('keydown', onKey);
    document.addEventListener('click', onClick);
    return () => {
      document.removeEventListener('keydown', onKey);
      document.removeEventListener('click', onClick);
    };
  }, [ref, onClose]);

  // The finger on the sheet: it never scrolls the page behind, and pulling the head down closes it.
  useEffect(() => {
    const card = ref.current;
    if (!card) return undefined;
    let drag: { id: number; from: number; by: number } | null = null;
    const onTouchMove = (event: TouchEvent) => {
      const scroller = (event.target as Element).closest('[data-card-scroll]');
      if (isSheet() && (!scroller || scroller.scrollHeight <= scroller.clientHeight)) event.preventDefault();
    };
    const onDown = (event: PointerEvent) => {
      const target = event.target as Element;
      if (isSheet() && target.closest('[data-card-head]') && !target.closest('button')) drag = { id: event.pointerId, from: event.clientY, by: 0 };
    };
    const onMove = (event: PointerEvent) => {
      if (drag?.id !== event.pointerId) return;
      drag.by = Math.max(0, event.clientY - drag.from);
      card.style.transform = `translateY(${drag.by}px)`;
    };
    const onUp = (event: PointerEvent) => {
      if (drag?.id !== event.pointerId) return;
      const pulled = event.type === 'pointerup' && drag.by > CLOSE_DRAG;
      drag = null;
      card.style.transform = '';
      if (pulled) onClose();
    };
    card.addEventListener('touchmove', onTouchMove, { passive: false });
    card.addEventListener('pointerdown', onDown);
    document.addEventListener('pointermove', onMove);
    document.addEventListener('pointerup', onUp);
    document.addEventListener('pointercancel', onUp);
    return () => {
      card.removeEventListener('touchmove', onTouchMove);
      card.removeEventListener('pointerdown', onDown);
      document.removeEventListener('pointermove', onMove);
      document.removeEventListener('pointerup', onUp);
      document.removeEventListener('pointercancel', onUp);
    };
  }, [ref, onClose]);
}
