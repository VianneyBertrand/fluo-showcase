import { t } from '../../../../lib/i18n.js';
import { bySense } from '../../../../lib/word-detail.js';
import type { Example } from '@/lib/word-details';
import { SayButton } from '../say-button';
import { Highlight } from '../ui/highlight';

/**
 * The sentence, with the word only heavier: the yellow is kept for what is not known yet. `marked`: the word is the one
 * being learned, and takes it.
 */
function Sentence({ en, at, marked }: Example & { marked: boolean }) {
  const [start, end] = at ?? [];
  if (start === undefined || end === undefined) return en;
  return (
    <>
      {en.slice(0, start)}
      {marked ? <Highlight lines>{en.slice(start, end)}</Highlight> : <strong className="font-semibold">{en.slice(start, end)}</strong>}
      {en.slice(end)}
    </>
  );
}

function ExampleItem({ example, marked, onSay }: { example: Example; marked: boolean; onSay?: (text: string) => void }) {
  return (
    <li>
      <div className="flex items-start gap-1">
        <p lang="en" className="flex-1 font-serif text-reading">
          <Sentence {...example} marked={marked} />
        </p>
        {onSay && <SayButton text={example.en} label={t('Écouter la phrase')} onSay={onSay} className="-mt-1.5 -mr-2.5 sm:-mt-0.5 sm:-mr-1.5" />}
      </div>
      {example.fr && <p className="text-muted">{example.fr}</p>}
      {example.source === 'claude' && <p className="text-caption text-muted">{t('Phrase rédigée par Claude')}</p>}
    </li>
  );
}

/** The sentences of a word, under the French sense each belongs to. */
export function WordExamples({ examples, marked = false, onSay }: { examples: Example[]; marked?: boolean; onSay?: (text: string) => void }) {
  const groups: { meaning: string | null; sentences: Example[] }[] = bySense(examples);
  return groups.map(({ meaning, sentences }) => (
    <section key={sentences[0]?.en} className="mt-5">
      {meaning && <p className="mb-1.5 font-medium text-muted">{meaning}</p>}
      <ol className="grid gap-4 border-t border-rule pt-3">
        {sentences.map((example) => (
          <ExampleItem key={example.en} example={example} marked={marked} onSay={onSay} />
        ))}
      </ol>
    </section>
  ));
}
