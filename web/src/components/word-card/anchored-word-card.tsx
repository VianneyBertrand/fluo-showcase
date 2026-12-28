import type { ReactNode } from 'react';
import { statusAcross } from '../../../../lib/vocab.js';
import { useDictionaries, wordDetails } from '@/data/dictionaries';
import { useFluo } from '@/data/fluo';
import { useSay } from '@/data/speech';
import type { Answer } from '@/data/types';
import { WordCard } from './word-card';
import { WordSheet } from './word-sheet';

interface AnchoredWordCardProps {
  word: string;
  rank?: number;
  anchor: HTMLElement;
  keyboard: boolean;
  onClose: () => void;
  onPointerEnter?: () => void;
  onPointerLeave?: () => void;
  /** The buttons of its foot. */
  children?: ReactNode;
}

/** The card of a word next to the word on the screen, with what the reader knows and the voice of the browser. */
export function AnchoredWordCard({ word, rank, anchor, keyboard, onClose, onPointerEnter, onPointerLeave, children }: AnchoredWordCardProps) {
  const { progress } = useFluo();
  const dictionaries = useDictionaries();
  const say = useSay();
  return (
    <WordSheet anchor={anchor} keyboard={keyboard} onClose={onClose} onPointerEnter={onPointerEnter} onPointerLeave={onPointerLeave}>
      <WordCard
        details={wordDetails(word, rank, dictionaries)}
        loading={!dictionaries}
        statusOf={(other) => statusAcross(progress, other) as Answer['status'] | null}
        onClose={onClose}
        onSay={say}
        className="max-sm:rounded-t-sheet max-sm:rounded-b-none max-sm:border-x-0 max-sm:border-b-0"
      >
        {children}
      </WordCard>
    </WordSheet>
  );
}
