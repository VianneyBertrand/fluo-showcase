import { t } from '../../../lib/i18n.js';
import { cn } from '@/lib/utils';
import { Button } from './ui/button';
import { Icon } from './ui/icon';

interface SayButtonProps {
  text: string;
  label?: string;
  onSay: (text: string) => void;
  className?: string;
}

/** Says a word or a sentence. The voice belongs to the screen (lib/speech.js): the button only asks for it. */
export function SayButton({ text, label, onSay, className }: SayButtonProps) {
  return (
    <Button variant="quiet" size="icon" className={cn('rounded-full', className)} aria-label={label ?? t('Écouter {word}', { word: text })} onClick={() => onSay(text)}>
      <Icon name="speaker" className="size-4.5" />
    </Button>
  );
}
