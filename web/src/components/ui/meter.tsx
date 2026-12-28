/** A thin line that fills: how much of something is done, from 0 to 1. Said in figures next to it, so hidden here. */
export function Meter({ value, className }: { value: number; className?: string }) {
  return (
    <svg aria-hidden="true" focusable="false" preserveAspectRatio="none" viewBox="0 0 100 4" className={`block h-1 overflow-hidden rounded-full ${className ?? ''}`}>
      <rect width="100" height="4" className="fill-rule" />
      <rect width={(value * 100).toFixed(2)} height="4" className="fill-ink" />
    </svg>
  );
}
