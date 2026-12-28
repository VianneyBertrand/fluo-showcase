import { t } from '../../../lib/i18n.js';
import { Written } from './parts';
import type { Answered } from './types';

const TILE = 'inline-flex h-11 items-center rounded-button border border-rule-strong px-3.5 font-serif text-reading';

interface TilesProps {
  tiles: string[];
  /** The places of the tiles put in the line, in order. */
  picked: number[];
  answered: Answered | null;
  onPick: (picked: number[]) => void;
}

/**
 * A phrase to put back in order: the line being built, ruled like a line of a notebook, then the words left. A tile
 * placed leaves its place empty in the bank and is put back by touching it in the line.
 */
export function Tiles({ tiles, picked, answered, onPick }: TilesProps) {
  if (answered) return <Written correct={answered.correct}>{String(answered.value) || '–'}</Written>;
  return (
    <>
      <fieldset aria-label={t('Ta phrase')} className="mt-5.5 flex min-h-16 flex-wrap content-start gap-2 border-b border-rule-strong pt-2 pb-3">
        {picked.length === 0 && <span className="self-center text-muted">{t("Touche les mots dans l'ordre.")}</span>}
        {picked.map((i) => (
          <button key={i} type="button" lang="en" className={`${TILE} hover:border-ink`} onClick={() => onPick(picked.filter((other) => other !== i))}>
            {tiles[i]}
          </button>
        ))}
      </fieldset>
      <div className="mt-4.5 flex flex-wrap gap-2">
        {tiles.map((tile, i) =>
          picked.includes(i) ? (
            <span key={i} aria-hidden="true" className={`${TILE} border-dashed bg-soft text-transparent`}>
              {tile}
            </span>
          ) : (
            <button key={i} type="button" lang="en" className={`${TILE} hover:border-ink`} onClick={() => onPick([...picked, i])}>
              {tile}
            </button>
          ),
        )}
      </div>
    </>
  );
}
