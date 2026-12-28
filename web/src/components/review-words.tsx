import { t } from '../../../lib/i18n.js';
import { formatRoute } from '../../../lib/route.js';
import { Highlight } from './ui/highlight';
import type { ListId } from '@/data/types';

/** Words still to learn, each under its stroke: touching one opens its exercise. */
export function ReviewWords({ words, list }: { words: string[]; list: ListId }) {
  return (
    <ul lang="en" className="mt-3.5 flex flex-wrap gap-x-6 gap-y-1.5 px-1.5 font-serif text-reading">
      {words.map((word) => (
        <li key={word}>
          <a href={formatRoute({ view: 'learn', list, word })} title={t('Apprendre {word}', { word })}>
            <Highlight english>{word}</Highlight>
          </a>
        </li>
      ))}
    </ul>
  );
}
