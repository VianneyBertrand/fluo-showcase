import { Blank } from '@/components/blank';
import { Highlight } from '@/components/ui/highlight';
import type { Question } from '@/data/levels';

/**
 * The sentence with its hole, or with the right answer in place once answered. `missed`: highlighted, being what was not
 * known. The band, not the stroke: it stays off the letters beside it, which the dark mode would lose on the yellow.
 */
export function LevelSentence({ question, answered, missed = false }: { question: Question; answered: boolean; missed?: boolean }) {
  const [start, end = ''] = question.prompt.split('___');
  const right = question.options[question.answer];
  return (
    <>
      {start}
      {!answered && <Blank />}
      {answered && (missed ? <Highlight lines>
        <strong className="font-semibold">{right}</strong>
      </Highlight> : <strong className="font-medium underline decoration-1 underline-offset-4">{right}</strong>)}
      {end}
    </>
  );
}
