import { t } from '../../../lib/i18n.js';
import { AnswerChoices } from '@/components/answer-choices';
import { Pronunciation } from '@/components/pronunciation';
import { SayButton } from '@/components/say-button';
import { WordExamples } from '@/components/word-card/word-examples';
import { WordMeaning } from '@/components/word-card/word-meaning';
import type { StatusOf } from '@/components/word-card/related-words';
import { RichText } from '@/lib/rich-text';
import type { Example, WordDetails } from '@/lib/word-details';
import { Prompt, SentenceContext, TypedAnswer, WordFeedback, type Say } from './parts';
import type { Answered, Step } from './types';

export interface StepProps {
  step: Step;
  answered: Answered | null;
  onAnswer: (value: string | number) => void;
  onSay: Say;
  formId: string;
}

/** The reading step of a word: what its card says, before any question. */
function Read({ step, details, statusOf, onSay }: { step: Step; details: WordDetails; statusOf?: StatusOf; onSay: Say }) {
  const natures = details.natures ?? [];
  // A word with natures shows them alone; else the senses of the dictionaries, without the rest of the card.
  const meaning: WordDetails = natures.length ? { ...details, senses: [] } : { word: details.word, senses: details.senses };
  return (
    <>
      <h1 lang="en" className="font-serif text-display font-medium">
        {step.word}
      </h1>
      <Pronunciation word={step.word} ipa={details.ipa} onSay={onSay} />
      <div className="mt-5">
        <WordMeaning details={meaning} statusOf={statusOf} />
      </div>
      <WordExamples examples={(step.sentences ?? []) as Example[]} marked onSay={onSay} />
    </>
  );
}

/** The body of a step of a word. A step never shows its answer before it is answered. */
export function WordStep({ step, answered, onAnswer, onSay, formId, details, statusOf }: StepProps & { details: WordDetails; statusOf?: StatusOf }) {
  if (step.kind === 'read') return <Read step={step} details={details} statusOf={statusOf} onSay={onSay} />;
  const chosen = answered ? Number(answered.value) : null;
  const choices = (english: boolean) => (
    <div className="mt-5">
      <AnswerChoices options={step.options ?? []} answer={step.answer ?? 0} chosen={chosen} onChoose={onAnswer} english={english} />
    </div>
  );
  const feedback = answered && (
    <WordFeedback word={step.word} correct={answered.correct} meaning={step.kind === 'meaning' ? step.options?.[step.answer ?? 0] : undefined} onSay={onSay} />
  );
  const meaning = step.meaning ?? '';
  if (step.kind === 'meaning') {
    return (
      <>
        <Prompt>
          <RichText
            text={t('Que veut dire {word}\u00a0?', { word: '{word}' })}
            slots={{
              word: (
                <span lang="en" className="font-serif text-headline font-medium">
                  {step.word}
                </span>
              ),
            }}
          />
        </Prompt>
        <SentenceContext sentence={step.sentence} hole={false} french={Boolean(answered)} onSay={onSay} />
        {choices(false)}
        {feedback}
      </>
    );
  }
  if (step.kind === 'reverse' || step.kind === 'pick') {
    return (
      <>
        <Prompt>{step.kind === 'pick' ? t('Quel mot manque\u00a0?') : t('Quel mot veut dire «\u00a0{meaning}\u00a0»\u00a0?', { meaning })}</Prompt>
        {step.kind === 'pick' && <SentenceContext sentence={step.sentence} hole={!answered} onSay={onSay} />}
        {choices(true)}
        {feedback}
      </>
    );
  }
  if (step.kind === 'type') {
    return (
      <>
        <Prompt>{step.sentence ? t('Écris le mot qui manque.') : t('Écris le mot anglais pour «\u00a0{meaning}\u00a0».', { meaning })}</Prompt>
        <SentenceContext sentence={step.sentence} hole={!answered} onSay={onSay} />
        <TypedAnswer answered={answered} onAnswer={onAnswer} formId={formId} />
        {feedback}
      </>
    );
  }
  return (
    <>
      <Prompt>{t('Écoute, puis écris le mot.')}</Prompt>
      <div className="mt-5 flex items-center gap-4">
        {onSay && <SayButton text={step.word} label={t('Écouter le mot')} onSay={onSay} className="size-14 bg-soft text-ink sm:size-14" />}
        <p className="text-lead text-muted">{t('Il veut dire «\u00a0{meaning}\u00a0».', { meaning })}</p>
      </div>
      <TypedAnswer answered={answered} onAnswer={onAnswer} formId={formId} />
      {feedback}
    </>
  );
}
