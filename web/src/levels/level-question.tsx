import { t } from '../../../lib/i18n.js';
import { LEVEL_NAME, setName } from '../../../lib/levels-view.js';
import { isAnswered, questionOf } from '../../../lib/levels.js';
import { AnswerChoices } from '@/components/answer-choices';
import { PageActions } from '@/components/page-actions';
import { StepTop } from '@/components/step-screen';
import { Button } from '@/components/ui/button';
import { StepMarks } from '@/components/ui/step-marks';
import type { Exercise, LevelData, Question } from '@/data/levels';
import { RichText } from '@/lib/rich-text';
import { useStepKeys } from '@/lib/use-step-keys';
import { Verdict } from '@/learn/parts';
import { Explain } from './explain';
import { LevelSentence } from './level-sentence';

export interface Run {
  exerciseId: string;
  index: number;
  picks: number[];
}

/** The name of a set, small above its sentence: the sentence is the subject of the screen. */
export function SetTitle({ exercise }: { exercise: Exercise }) {
  return `${LEVEL_NAME[exercise.level]} · ${setName(exercise)}`;
}

interface LevelQuestionProps {
  exercise: Exercise;
  run: Run;
  data: LevelData;
  onAnswer: (pick: number) => void;
  onNext: () => void;
}

/** One question of a set, and once answered what it was about. */
export function LevelQuestion({ exercise, run, data, onAnswer, onNext }: LevelQuestionProps) {
  const question = questionOf(run, exercise) as Question;
  const answered = isAnswered(run);
  const pick = run.picks[run.index];
  const total = exercise.questions.length;
  const position = t('Question {n} sur {total}', { n: run.index + 1, total });
  useStepKeys({ onChoose: answered ? undefined : onAnswer, onNext: answered ? onNext : undefined });
  // Options of several words read better one per line.
  const long = question.options.some((option) => option.includes(' '));
  const right = pick === question.answer;
  return (
    <>
      <StepTop href={`#/test/${exercise.level}`} back={t('Tests')} marks={<StepMarks total={total} index={run.index} label={position} />} />
      <section className="mt-7 pb-8">
        <h1 className="font-semibold text-muted">
          <SetTitle exercise={exercise} />
        </h1>
        <p lang="en" className="mt-2.5 font-serif text-reading text-pretty sm:text-title">
          <LevelSentence question={question} answered={answered} />
        </p>
        <div className="mt-5">
          <AnswerChoices key={question.id} options={question.options} answer={question.answer} chosen={pick ?? null} onChoose={onAnswer} english long={long} />
        </div>
        {answered && (
          <output className="mt-4.5 block text-lead">
            <p>
              <Verdict correct={right} />
              {!right && (
                <>
                  {' '}
                  <RichText
                    text={t('La réponse : {answer}.', { answer: '{answer}' })}
                    slots={{
                      answer: (
                        <strong lang="en" className="font-serif text-reading font-medium">
                          {question.options[question.answer]}
                        </strong>
                      ),
                    }}
                  />
                </>
              )}
            </p>
            <Explain key={question.id} question={question} data={data} />
          </output>
        )}
      </section>
      <PageActions score={position}>
        {answered && (
          <Button size="lg" onClick={onNext}>
            {run.index === total - 1 ? t('Voir le résultat') : t('Continuer')}
          </Button>
        )}
      </PageActions>
    </>
  );
}
