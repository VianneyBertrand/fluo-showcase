import type { ReactNode } from 'react';
import { t, plural } from '../../../lib/i18n.js';
import { EndChoices, StepTop } from '@/components/step-screen';
import { Button, buttonVariants } from '@/components/ui/button';
import { RichText } from '@/lib/rich-text';
import { cn } from '@/lib/utils';
import { BACK_HREF } from './learn-view';

/** The end of a round, the word once learned, or a word with nothing to be tested on. */
function End({ children }: { children: ReactNode }) {
  return (
    <>
      <StepTop href={BACK_HREF} back={t('Lacunes')} />
      <section className="mt-11 pb-8">{children}</section>
    </>
  );
}

const Title = ({ children }: { children: ReactNode }) => <h1 className="mt-9 text-reading font-title text-balance sm:text-title">{children}</h1>;
const Hint = ({ children }: { children: ReactNode }) => <p className="mt-2 text-muted">{children}</p>;

/** The word or the phrase the screen is about, with what goes with it (its sound, its sense). */
export function Subject({ english, phrase = false, done = false, children }: { english: string; phrase?: boolean; done?: boolean; children?: ReactNode }) {
  return (
    <>
      <p
        lang="en"
        className={cn('font-serif font-medium text-balance', phrase ? 'text-headline' : 'text-display', done && 'text-learned underline decoration-2 underline-offset-8')}
      >
        {english}
      </p>
      {children}
    </>
  );
}

interface LearnVerdictProps {
  /** A round without a wrong answer puts « learned » forward; otherwise another round. */
  mistakes: number;
  phrase: boolean;
  subject: ReactNode;
  onLearned: () => void;
  onAgain: () => void;
}

/** The end of a round. The reader decides: learned, or another round. */
export function LearnVerdict({ mistakes, phrase, subject, onLearned, onAgain }: LearnVerdictProps) {
  const flawless = mistakes === 0;
  const learned = (
    <Button key="learned" size="lg" variant={flawless ? 'primary' : 'outline'} onClick={onLearned}>
      {phrase ? t("Je l'ai apprise") : t("Je l'ai appris")}
    </Button>
  );
  const again = (
    <Button key="again" size="lg" variant={flawless ? 'outline' : 'primary'} onClick={onAgain}>
      {t('Encore un exercice')}
    </Button>
  );
  return (
    <End>
      {subject}
      <Title>{flawless ? t('Test réussi, sans faute.') : t('Test terminé, avec {mistakes} en route.', { mistakes: plural(mistakes, 'erreur', 'erreurs') })}</Title>
      <Hint>{phrase ? t('À toi de dire si elle est assimilée. Sinon, un autre exercice reprend la phrase autrement.') : t("À toi de dire s'il est assimilé. Sinon, un autre exercice reprend le mot autrement.")}</Hint>
      <EndChoices>{flawless ? [learned, again] : [again, learned]}</EndChoices>
    </End>
  );
}

interface LearnDoneProps {
  english: string;
  phrase: boolean;
  /** The gaps still to learn. */
  left: number;
  next: { english: string; href: string } | null;
}

/** Once learned: it left the gaps, and the next one is a touch away. */
export function LearnDone({ english, phrase, left, next }: LearnDoneProps) {
  const where = () => {
    if (phrase) return left ? t("Elle sort de tes lacunes\u00a0: il t'en reste {left} parmi les phrases.", { left }) : t("C'était ta dernière phrase à revoir.");
    return left ? t('Il sort de tes lacunes\u00a0: il en reste {left} dans cette liste.', { left }) : t("C'était ta dernière lacune de cette liste.");
  };
  return (
    <End>
      <Subject english={english} phrase={phrase} done />
      <Title>{phrase ? t('Apprise.') : t('Appris.')}</Title>
      <Hint>{where()}</Hint>
      <EndChoices>
        {next && (
          <a href={next.href} className={buttonVariants({ size: 'lg' })}>
            <span>
              <RichText
                text={phrase ? t('Phrase suivante\u00a0: {next}', { next: '{next}' }) : t('Mot suivant\u00a0: {next}', { next: '{next}' })}
                slots={{ next: <span lang="en">{next.english}</span> }}
              />
            </span>
          </a>
        )}
        <a href={BACK_HREF} className={buttonVariants({ size: 'lg', variant: next ? 'outline' : 'primary' })}>
          {t('Retour aux lacunes')}
        </a>
      </EndChoices>
    </End>
  );
}

/** A word with neither a sense nor a sentence cannot be tested: the reader can still say it is learned. */
export function LearnEmpty({ word, onLearned }: { word: string; onLearned: () => void }) {
  return (
    <End>
      <Subject english={word} />
      <Title>{t("Pas d'exercice pour ce mot.")}</Title>
      <Hint>{t("Sa fiche n'a ni sens ni phrase d'exemple\u00a0: rien sur quoi te tester. Tu peux quand même dire que tu l'as appris.")}</Hint>
      <EndChoices>
        <Button size="lg" onClick={onLearned}>
          {t("Je l'ai appris")}
        </Button>
        <a href={BACK_HREF} className={buttonVariants({ size: 'lg', variant: 'outline' })}>
          {t('Retour aux lacunes')}
        </a>
      </EndChoices>
    </End>
  );
}
