import { t } from '../../../lib/i18n.js';
import { REGISTER_LABELS } from '../../../lib/phrases.js';
import { AnswerChoices } from '@/components/answer-choices';
import { Blank } from '@/components/blank';
import { SayButton } from '@/components/say-button';
import { Button } from '@/components/ui/button';
import { Highlight } from '@/components/ui/highlight';
import { Tag } from '@/components/ui/tag';
import { ContextBox, English, French, PhraseFeedback, Prompt, SayInline, TypedAnswer } from './parts';
import { Tiles } from './tiles';
import type { Step } from './types';
import type { StepProps } from './word-step';

interface PhraseStepProps extends StepProps {
  picked: number[];
  onPick: (picked: number[]) => void;
  /** Said known from its reading step. */
  onLearned: () => void;
}

/** The reading step of a phrase: the phrase, its French, what it is for. */
function Read({ step, onSay, onLearned }: Pick<PhraseStepProps, 'step' | 'onSay' | 'onLearned'>) {
  const register = REGISTER_LABELS[step.register as keyof typeof REGISTER_LABELS];
  return (
    <>
      <h1 lang="en" className="font-serif text-headline font-medium text-balance">
        {step.phrase.en}
        <SayInline text={step.phrase.en} label={t('Écouter la phrase')} onSay={onSay} />
      </h1>
      <p className="mt-2.5 text-lead text-muted">{step.phrase.fr}</p>
      <div className="mt-4 flex flex-wrap gap-1.5">
        {step.act && <Tag>{step.act}</Tag>}
        {step.frame && (
          <Tag>
            <span lang="en">{step.frame}</span>
          </Tag>
        )}
        {register && <Tag>{t(register)}</Tag>}
      </div>
      {step.serves && step.serves.length > 0 && <p className="mt-2.5 text-muted">{t('Sert en situation\u00a0: {lists}.', { lists: step.serves.join(', ') })}</p>}
      <Button variant="quiet" className="mt-6 -ml-4 underline underline-offset-3" onClick={onLearned}>
        {t('Je la connais déjà')}
      </Button>
    </>
  );
}

/** A phrase with a hole where its key word is, or the word in place once the step is answered. */
function WithHole({ step, answered }: { step: Step; answered: boolean }) {
  const [start, end] = step.hole.at;
  return (
    <English>
      {step.phrase.en.slice(0, start)}
      {answered ? <Highlight lines>{step.hole.form}</Highlight> : <Blank />}
      {step.phrase.en.slice(end)}
    </English>
  );
}

/** The body of a step of a phrase. */
export function PhraseStep({ step, answered, onAnswer, onSay, formId, picked, onPick, onLearned }: PhraseStepProps) {
  if (step.kind === 'read') return <Read step={step} onSay={onSay} onLearned={onLearned} />;
  const { en, fr } = step.phrase;
  const choices = (english: boolean) => (
    <div className="mt-5">
      <AnswerChoices options={step.options ?? []} answer={step.answer ?? 0} chosen={answered ? Number(answered.value) : null} onChoose={onAnswer} english={english} long />
    </div>
  );
  const feedback = answered && <PhraseFeedback en={en} fr={fr} correct={answered.correct} onSay={onSay} />;
  const typed = (
    <>
      <TypedAnswer answered={answered} onAnswer={onAnswer} formId={formId} />
      {feedback}
    </>
  );
  const tiles = step.tiles && <Tiles tiles={step.tiles} picked={picked} answered={answered} onPick={onPick} />;
  if (step.kind === 'meaning' || step.kind === 'intention') {
    return (
      <>
        <Prompt>{step.kind === 'meaning' ? t('Que veut dire cette phrase\u00a0?') : t('À quoi sert cette phrase\u00a0?')}</Prompt>
        <ContextBox>
          <English>
            {en}
            <SayInline text={en} label={t('Écouter la phrase')} onSay={onSay} />
          </English>
        </ContextBox>
        {choices(false)}
        {feedback}
      </>
    );
  }
  if (step.kind === 'reverse') {
    return (
      <>
        <Prompt>{t('Comment dit-on «\u00a0{fr}\u00a0»\u00a0?', { fr })}</Prompt>
        {choices(true)}
        {feedback}
      </>
    );
  }
  if (step.kind === 'order') {
    return (
      <>
        <Prompt>{t("Remets les mots dans l'ordre.")}</Prompt>
        <French>{fr}</French>
        {tiles}
        {feedback}
      </>
    );
  }
  if (step.kind === 'hole') {
    return (
      <>
        <Prompt>{t('Écris le mot qui manque.')}</Prompt>
        <ContextBox>
          <WithHole step={step} answered={Boolean(answered)} />
          <French>{fr}</French>
        </ContextBox>
        {typed}
      </>
    );
  }
  // listen: put back in order what was heard, or pick it among four when it is too short to be put in order.
  return (
    <>
      <Prompt>{step.tiles ? t("Écoute, puis remets les mots dans l'ordre.") : t("Écoute\u00a0: qu'as-tu entendu\u00a0?")}</Prompt>
      {onSay && <SayButton text={en} label={t('Écouter la phrase')} onSay={onSay} className="mt-5 size-14 bg-soft text-ink sm:size-14" />}
      {tiles ?? choices(true)}
      {feedback}
    </>
  );
}
