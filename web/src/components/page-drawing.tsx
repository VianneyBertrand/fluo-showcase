import { useCallback, useState } from 'react';
import { pageLayout, pageShapes } from '../../../lib/band-page.js';
import { cn } from '@/lib/utils';

export interface Mark {
  length: number;
  status: string | null;
}

/** The sizes of a drawing: PAGE.large, PAGE.small (lib/band-page.js) or PHRASE_PAGE (lib/phrase-page.js). */
export interface DashSize {
  unit: number;
  min: number;
  gap: number;
  pitch: number;
  thick: number;
  mark: number;
  reach: number;
}

const PAINT: Record<string, string> = {
  unseen: 'stroke-rule-strong',
  known: 'stroke-ink',
  learned: 'stroke-learned',
  stroke: 'fill-fluo stroke-transparent',
  gap: 'stroke-fluo-ink',
};

/**
 * A band or a list drawn as the text it is, one dash per word or phrase (decision of 27/11/2026). Set like text: the
 * place it has decides where its lines break, and a place that changes width sets it again.
 */
export function PageDrawing({ marks, size, className }: { marks: Mark[]; size: DashSize; className?: string }) {
  const [width, setWidth] = useState(0);
  const measure = useCallback((holder: HTMLSpanElement | null) => {
    if (!holder) return undefined;
    const read = () => setWidth(Math.floor(holder.getBoundingClientRect().width));
    read();
    if (typeof ResizeObserver === 'undefined') return undefined;
    const observer = new ResizeObserver(read);
    observer.observe(holder);
    return () => observer.disconnect();
  }, []);
  const layout = width ? pageLayout(marks, width, size) : null;
  return (
    <span ref={measure} data-drawing className={cn('block', className)}>
      {layout && (
        <svg width={layout.width} height={layout.height} viewBox={`0 0 ${layout.width} ${layout.height}`} fill="none" strokeWidth={size.thick} aria-hidden="true" focusable="false" className="block max-w-full overflow-visible">
          {(pageShapes(layout, size) as { name: string; d: string }[]).map((shape) => (
            <path key={shape.name} className={PAINT[shape.name]} d={shape.d} />
          ))}
        </svg>
      )}
    </span>
  );
}
