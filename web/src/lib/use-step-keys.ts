import { useEffect, useEffectEvent } from 'react';

/**
 * The keyboard of a question: 1 to 4 choose, Entrée goes on. Never while typing, and never on a
 * button or a link under focus, which already answers Entrée itself.
 * Source: https://react.dev/reference/react/useEffectEvent
 */
export function useStepKeys({ onChoose, onNext }: { onChoose?: (index: number) => void; onNext?: () => void }) {
  const handle = useEffectEvent((event: KeyboardEvent) => {
    if (event.repeat || event.metaKey || event.ctrlKey || event.altKey) return;
    if ((event.target as Element).closest?.('input, button, a')) return;
    if (onChoose && /^[1-4]$/.test(event.key)) onChoose(Number(event.key) - 1);
    else if (onNext && event.key === 'Enter') onNext();
  });
  useEffect(() => {
    const listener = (event: KeyboardEvent) => handle(event);
    document.addEventListener('keydown', listener);
    return () => document.removeEventListener('keydown', listener);
  }, []);
}
