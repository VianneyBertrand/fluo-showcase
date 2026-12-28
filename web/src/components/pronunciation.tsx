import { t } from '../../../lib/i18n.js';
import { openSounds } from '@/data/sounds-word';
import { SayButton } from './say-button';

/** How a word is said: its written pronunciation, which opens the lesson that reads it, and the button that says it. */
export function Pronunciation({ word, ipa, onSay, onOpenSounds = () => openSounds(word) }: { word: string; ipa?: string; onSay?: (text: string) => void; onOpenSounds?: () => void }) {
  return (
    <div className="flex items-center gap-1">
      {ipa && (
        <button type="button" className="font-phonetic text-muted underline decoration-dotted underline-offset-3 hover:text-ink" title={t('Lire cette prononciation son par son')} onClick={onOpenSounds}>
          {ipa}
        </button>
      )}
      {onSay && <SayButton text={word} onSay={onSay} className={ipa ? undefined : '-ml-3 sm:-ml-2'} />}
    </div>
  );
}
