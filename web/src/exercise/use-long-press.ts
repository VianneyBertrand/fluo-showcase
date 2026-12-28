import { useEffect, useRef, type PointerEvent } from 'react';

const HOLD = 450; // ms
/** A finger that moved further than this is scrolling the page. */
const SLACK = 10; // px

/**
 * A finger or a pen resting on a button. `swallowed()` says, at the click that follows, that the press has already
 * done its work.
 */
export function useLongPress() {
  const press = useRef<{ timer?: number; x: number; y: number; done: boolean }>({ x: 0, y: 0, done: false });
  const cancel = () => window.clearTimeout(press.current.timer);
  useEffect(() => cancel, []);

  return {
    /** `detail`: the click's. A click of the keyboard or of a screen reader (0) is never the end of a press. */
    swallowed: (detail: number) => {
      const { done } = press.current;
      press.current.done = false;
      return done && detail !== 0;
    },
    /** The phone said it first that the button is held (its menu): the timer must not say it again. */
    held: () => {
      cancel();
      press.current.done = true;
    },
    handlers: (onHold: (target: HTMLButtonElement) => void) => ({
      onPointerDown: (event: PointerEvent<HTMLButtonElement>) => {
        cancel();
        press.current = { x: event.clientX, y: event.clientY, done: false };
        if (event.pointerType === 'mouse') return;
        const target = event.currentTarget;
        press.current.timer = window.setTimeout(() => {
          press.current.done = true;
          onHold(target);
        }, HOLD);
      },
      onPointerMove: (event: PointerEvent) => {
        if (Math.hypot(event.clientX - press.current.x, event.clientY - press.current.y) > SLACK) cancel();
      },
      onPointerUp: cancel,
      onPointerCancel: cancel,
    }),
  };
}
