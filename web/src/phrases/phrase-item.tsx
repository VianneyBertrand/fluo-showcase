import { t, tx } from '../../../lib/i18n.js';
import { frIn, rankIn, whoIn } from '../../../lib/phrases.js';
import { REGISTER_LABELS } from '../../../lib/phrases.js';
import { formatRoute } from '../../../lib/route.js';
import { SayButton } from '@/components/say-button';
import { Highlight } from '@/components/ui/highlight';
import { Tag } from '@/components/ui/tag';
import type { Library, Phrase } from '@/data/types';

const WHO_LABELS: Record<string, string> = { say: tx('tu dis'), hear: tx('tu entends') };

interface PhraseItemProps {
  phrase: Phrase;
  library: Library;
  /** The list it is read in: its rank, its French and who says it depend on it. */
  kind: string;
  id: string;
  open: boolean;
  /** Just touched: the stroke is drawn once. */
  fresh: boolean;
  onTouch: () => void;
  onSay?: (text: string) => void;
}

/** One phrase of a list: touched, it is marked and unfolds its French. */
export function PhraseItem({ phrase, library, kind, id, open, fresh, onTouch, onSay }: PhraseItemProps) {
  const who = whoIn(phrase, kind, id) as string | null;
  // In the list of an act, the act is the title: its tag would only repeat it.
  const act = kind === 'act' ? undefined : (library.acts as { id: string; label: string }[]).find((a) => a.id === phrase.act);
  const frames = (library.frames ?? []) as { id: string; en: string }[];
  const frame = kind === 'frame' && id === phrase.frame ? undefined : frames.find((f) => f.id === phrase.frame);
  return (
    <li className="border-b border-rule">
      <button type="button" className="group flex min-h-12 w-full items-baseline gap-3 py-2.5 text-left" data-phrase={phrase.id} aria-pressed={open} onClick={onTouch}>
        <span className="w-7 shrink-0 text-caption text-muted tabular-nums">{rankIn(phrase, kind, id)}</span>
        <span lang="en" className="font-serif text-reading">
          {open ? (
            <Highlight lines fresh={fresh}>
              {phrase.en}
            </Highlight>
          ) : (
            <span className="decoration-rule-strong underline-offset-4 group-hover:underline">{phrase.en}</span>
          )}
        </span>
      </button>
      {open && (
        <div className="flex flex-wrap items-center gap-x-2 pb-3 pl-10">
          <p lang="fr" className="mb-1 basis-full text-muted">
            {frIn(phrase, kind, id)}
          </p>
          {onSay && <SayButton text={phrase.en} label={t('Écouter la phrase')} onSay={onSay} className="-my-1.5 -ml-3 sm:-ml-2" />}
          <p className="flex flex-wrap gap-x-1.5 gap-y-1">
            {act && <Tag>{act.label}</Tag>}
            {frame && (
              <a lang="en" className="py-1 underline underline-offset-3" href={formatRoute({ view: 'phrase-list', kind: 'frame', id: frame.id })}>
                {frame.en}
              </a>
            )}
            {who && WHO_LABELS[who] && <Tag>{t(WHO_LABELS[who])}</Tag>}
            {phrase.register && REGISTER_LABELS[phrase.register as keyof typeof REGISTER_LABELS] && <Tag>{t(REGISTER_LABELS[phrase.register as keyof typeof REGISTER_LABELS])}</Tag>}
          </p>
        </div>
      )}
    </li>
  );
}
