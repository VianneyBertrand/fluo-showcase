import { cn } from '@/lib/utils';

// The drawings of Fluo, on a 16 px grid. One weight of line for all.
const PATHS = {
  back: 'M10 3 5 8l5 5',
  right: 'M6 3l5 5-5 5',
  down: 'M3.5 6 8 10.5 12.5 6',
  close: 'm4 4 8 8M12 4l-8 8',
  speaker: 'M7.3 3.3 4 6H2v4h2l3.3 2.7zM10.3 5.7a3.3 3.3 0 0 1 0 4.6M12.3 3.7a6 6 0 0 1 0 8.6',
  home: 'M4.75 2.25h6.5a2.5 2.5 0 0 1 2.5 2.5v6.5a2.5 2.5 0 0 1-2.5 2.5h-6.5a2.5 2.5 0 0 1-2.5-2.5v-6.5a2.5 2.5 0 0 1 2.5-2.5zM2.25 6.5h11.5M6.5 6.5v7.25',
  words: 'M3.25 12.75 8 2.75l4.75 10M5 9.25h6',
  phrases: 'M13.75 9.25a1.5 1.5 0 0 1-1.5 1.5H6.5l-3.25 2.75V4.25a1.5 1.5 0 0 1 1.5-1.5h7.5a1.5 1.5 0 0 1 1.5 1.5z',
  gaps: 'M2.5 3h11M2.5 8h7M2.5 13h8.5',
  sounds: 'M2.75 6.25h2L8 3.5v9L4.75 9.75h-2zM10.6 6.1a2.7 2.7 0 0 1 0 3.8M12.4 4.3a5.2 5.2 0 0 1 0 7.4',
  tests: 'M2.25 8a5.75 5.75 0 1 0 11.5 0a5.75 5.75 0 1 0-11.5 0M5.6 8.2l1.7 1.7 3.2-3.6',
  person: 'M5.5 5.5a2.5 2.5 0 1 0 5 0a2.5 2.5 0 1 0-5 0M3 13.5c.6-2.4 2.5-3.5 5-3.5s4.4 1.1 5 3.5',
};

export type IconName = keyof typeof PATHS;

/** Always beside a text, or inside a button that carries its own name: a screen reader skips the drawing. */
export function Icon({ name, className }: { name: IconName; className?: string }) {
  return (
    <svg
      viewBox="0 0 16 16"
      className={cn('size-4 shrink-0', className)}
      fill="none"
      stroke="currentColor"
      strokeWidth="1.5"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      {/* The gaps screen wears a stroke of the highlighter behind its lines. */}
      {name === 'gaps' && <rect x="2" y="5.75" width="9.5" height="4.5" rx="1" className="fill-fluo stroke-none" />}
      <path d={PATHS[name]} />
    </svg>
  );
}
