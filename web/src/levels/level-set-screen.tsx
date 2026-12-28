import { useEffect, useState } from 'react';
import { Navigate } from 'react-router';
import { answerRun, isFinished, nextQuestion, overview, resultOf, resumeRun, runAnswers, setOf, startRun } from '../../../lib/levels.js';
import { LoadError } from '@/components/load-error';
import { useFluo } from '@/data/fluo';
import { useLevels, type Exercise, type LevelData, type LevelId } from '@/data/levels';
import { remember } from '@/data/preferences';
import type { LevelResult } from '@/data/types';
import { LevelEnd } from './level-end';
import { LevelQuestion, type Run } from './level-question';

/** A set being played. A set left halfway picks up at its first question not answered (decision of 20/12/2026). */
function Play({ exercise, data }: { exercise: Exercise; data: LevelData }) {
  const { progress, saveLevelRun, saveLevelResult } = useFluo();
  const [run, setRun] = useState(() => resumeRun(exercise, progress.levelRuns, progress.levels) as Run);
  const [result, setResult] = useState<LevelResult | null>(null);
  const top = () => window.scrollTo({ top: 0 });

  if (result) {
    const { next } = overview(data, progress.levels, progress.levelRuns) as { next: Exercise | null };
    return (
      <LevelEnd
        exercise={exercise}
        run={run}
        result={result}
        next={next}
        data={data}
        onAgain={() => {
          setRun(startRun(exercise) as Run);
          setResult(null);
          top();
        }}
      />
    );
  }
  return (
    <LevelQuestion
      exercise={exercise}
      run={run}
      data={data}
      // Each answer is kept at once, saved with the others two seconds later or when the page is left.
      onAnswer={(pick) => {
        const answered = answerRun(run, exercise, pick) as Run;
        if (answered === run) return;
        setRun(answered);
        saveLevelRun(exercise.id, runAnswers(answered, exercise) as Record<string, number>);
      }}
      // After the last question, the result is shown and saved at once (only then: a run left halfway changes nothing).
      onNext={() => {
        const following = nextQuestion(run) as Run;
        setRun(following);
        top();
        if (!isFinished(following, exercise)) return;
        const finished = resultOf(following, exercise, new Date().toISOString()) as LevelResult;
        setResult(finished);
        saveLevelResult(exercise.id, finished);
      }}
    />
  );
}

export function LevelSetScreen({ level, number }: { level: string; number: number }) {
  const { levels, failed } = useLevels();
  useEffect(() => remember('level', level), [level]);
  if (failed) return <LoadError />;
  const data = levels?.[level as LevelId];
  if (!data) return null;
  const exercise = setOf(data, number) as Exercise | null;
  // A set that does not exist opens its level.
  if (!exercise) return <Navigate to={`/test/${level}`} replace />;
  return <Play exercise={exercise} data={data} />;
}
