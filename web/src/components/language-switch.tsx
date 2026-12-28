import { useFluo } from '@/data/fluo';
import { cn } from '@/lib/utils';

/** Names the other language: « EN » on the French interface, « FR » on the English one. */
export function LanguageSwitch({ className }: { className?: string }) {
  const { lang, setLanguage } = useFluo();
  const other = lang === 'fr' ? 'en' : 'fr';
  return (
    <button
      type="button"
      lang={other}
      aria-label={other === 'en' ? 'EN, switch to English' : 'FR, passer en français'}
      className={cn('h-8 rounded-control px-2 text-caption font-title tracking-wide text-muted hover:bg-hover hover:text-ink', className)}
      onClick={() => setLanguage(other)}
    >
      {other.toUpperCase()}
    </button>
  );
}
