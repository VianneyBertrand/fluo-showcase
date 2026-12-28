import { useEffect, useState } from 'react';

/** A message over the screen, for three seconds, each time `count` goes up. */
export function Toast({ count, children }: { count: number; children: string }) {
  const [hidden, setHidden] = useState(0);
  useEffect(() => {
    const timer = setTimeout(() => setHidden(count), 3000);
    return () => clearTimeout(timer);
  }, [count]);
  return (
    <output className="above-bar fixed inset-x-4 z-30 mx-auto block w-fit sm:bottom-6">
      {count > hidden && <span className="block rounded-button bg-ink px-4 py-2.5 text-paper">{children}</span>}
    </output>
  );
}
