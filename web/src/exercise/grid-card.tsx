import { t } from '../../../lib/i18n.js';
import { AnchoredWordCard } from '@/components/word-card/anchored-word-card';
import { Button } from '@/components/ui/button';
import type { Word } from '@/data/types';
import type { useWordCard } from './use-word-card';

/** The card next to a word of the grid: what it means, and the other way to mark it. */
export function GridCard({ words, unknown, card: { card, close, stay, leave, show }, onToggle }: { words: Word[]; unknown: boolean; card: ReturnType<typeof useWordCard>; onToggle: () => void }) {
  if (!card) return null;
  return (
    <AnchoredWordCard
      word={card.word}
      rank={words.find((word) => word.word === card.word)?.rank}
      anchor={card.anchor}
      keyboard={card.keyboard}
      onClose={close}
      onPointerEnter={stay}
      onPointerLeave={card.pinned ? undefined : leave}
    >
      {unknown && <p className="text-muted">{t('Marqué inconnu')}</p>}
      <Button
        variant="outline"
        size="sm"
        className="ml-auto"
        onClick={() => {
          onToggle();
          // A card opened by hovering stays once it has been used.
          show({ ...card, pinned: true });
        }}
      >
        {unknown ? t('Je le connais finalement') : t('Je ne le connais pas')}
      </Button>
    </AnchoredWordCard>
  );
}
