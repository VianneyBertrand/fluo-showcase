import { t, num } from '../../../lib/i18n.js';
import { mistakesText } from '../../../lib/levels-view.js';
import { EndChoices, StepTop } from '@/components/step-screen';
import { Button, buttonVariants } from '@/components/ui/button';
import type { Exercise, LevelData } from '@/data/levels';
import type { LevelResult } from '@/data/types';
import { RichText } from '@/lib/rich-text';
import { Explain } from './explain';
import { SetTitle, type Run } from './level-question';
import { LevelSentence } from './level-sentence';

interface LevelEndProps {
  exercise: Exercise;
  run: Run;
  result: LevelResult;
  /** The next set of the level never done. */
  next: Exercise | null;
  data: LevelData;
  onAgain: () => void;
}

/** The result of a run: the score, then each mistake with the right answer and why. */
export function LevelEnd({ exercise, run, result, next, data, onAgain }: LevelEndProps) {
  const back = `#/test/${exercise.level}`;
  const missed = exercise.questions.map((question, i) => ({ question, pick: run.picks[i] })).filter(({ question, pick }) => pick !== question.answer);
  // One choice is put forward: the next set never done; else this one again after mistakes; else the list.
  const primary = next ? 'next' : missed.length ? 'again' : 'all';
  const variant = (choice: string) => (choice === primary ? 'primary' : 'outline');
  const again = (
    <Button key="again" size="lg" variant={variant('again')} onClick={onAgain}>
      {t('Refaire')}
    </Button>
  );
  const all = (
    <a key="all" href={back} className={buttonVariants({ size: 'lg', variant: variant('all') })}>
      {t('Toutes les séries')}
    </a>
  );
  return (
    <>
      <StepTop href={back} back={t('Tests')} />
      <section className="mt-11 pb-8">
        <p className="font-semibold text-muted">
          <SetTitle exercise={exercise} />
        </p>
        <h1 className="mt-2 text-reading font-title text-balance sm:text-title">{t('{score} sur {total}, {mistakes}.', { score: num(result.score), total: num(result.total), mistakes: mistakesText(missed.length) })}</h1>
        {missed.length ? (
          <>
            <p className="mt-2 text-muted">{t('Tes erreurs, avec la bonne réponse :')}</p>
            <ol className="mt-4 border-b border-rule">
              {missed.map(({ question, pick }) => (
                <li key={question.id} className="border-t border-rule py-5">
                  <p lang="en" className="font-serif text-reading">
                    <LevelSentence question={question} answered missed />
                  </p>
                  <p className="mt-1 text-muted">
                    <RichText
                      text={t('Ta réponse : {pick}', { pick: '{pick}' })}
                      slots={{
                        pick: (
                          <span lang="en" className="font-serif text-lead line-through decoration-1">
                            {question.options[pick ?? -1] ?? '–'}
                          </span>
                        ),
                      }}
                    />
                  </p>
                  <Explain question={question} data={data} />
                </li>
              ))}
            </ol>
          </>
        ) : (
          <p className="mt-2 text-muted">{t('Rien à revoir dans cette série.')}</p>
        )}
        <EndChoices>
          {next && (
            <a href={`#/test/${next.level}/${next.number}`} className={buttonVariants({ size: 'lg' })}>
              {t('Série suivante')}
            </a>
          )}
          {!next && missed.length === 0 ? [all, again] : [again, all]}
        </EndChoices>
      </section>
    </>
  );
}
