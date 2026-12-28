import { useState } from 'react';
import { Navigate } from 'react-router';
import { plural, t } from '../../../lib/i18n.js';
import { frameInfo, frameLists, listInfo, openList, SLOT_LABELS } from '../../../lib/phrases.js';
import { formatRoute } from '../../../lib/route.js';
import { pageTally, selectionFor, toggleWord, toggled, validatePage } from '../../../lib/vocab.js';
import { PageActions } from '@/components/page-actions';
import { Pager } from '@/components/pager';
import { BackLink } from '@/components/ui/back-link';
import { Button, buttonVariants } from '@/components/ui/button';
import { Highlight } from '@/components/ui/highlight';
import { useFluo } from '@/data/fluo';
import { useSay } from '@/data/speech';
import type { Phrase, Sheet } from '@/data/types';
import { SOURCE } from './library-screens';
import { PhraseItem } from './phrase-item';

interface Opened {
  pages: string[][];
  pageIndex: number;
  selected: Set<string>;
}

interface Info {
  label: string;
  description?: string;
  back: { route: { view: string; id?: string }; label: string };
}

/** What goes in the hole of a frame, in words: « une phrase ou un nom ». */
function slotsText(slots: string[]) {
  const words = slots.map((slot) => {
    const label = (SLOT_LABELS as Record<string, string>)[slot];
    return label ? t(label) : slot;
  });
  return words.length > 1 ? t('{some} ou {last}', { some: words.slice(0, -1).join(', '), last: words.at(-1) ?? '' }) : words.join('');
}

function Sweep({ kind, id, opened }: { kind: string; id: string; opened: Opened }) {
  const { library, phrases, savePhrases } = useFluo();
  const say = useSay();
  const [index, setIndex] = useState(opened.pageIndex);
  const [selected, setSelected] = useState(opened.selected);
  const [fresh, setFresh] = useState<string | null>(null);
  const ids = opened.pages[index] ?? [];
  const byId = new Map(library.phrases.map((phrase) => [phrase.id, phrase]));
  const sheet: Sheet = phrases;
  const tally = pageTally(sheet, ids, selected) as { done: boolean; unknown: number; known: number };
  const marked = tally.done ? (selectionFor(sheet, ids) as Set<string>) : selected;
  const info = listInfo(library, kind, id) as Info;
  const frame = kind === 'frame' ? (frameInfo(library, id) as { fr: string; slots: string[] } | null) : null;
  const subtitle = frame ? t('{fr} · suivi de : {slots}', { fr: frame.fr, slots: slotsText(frame.slots) }) : info.description;
  const last = index === opened.pages.length - 1;
  const backHref = formatRoute(info.back.route);

  const go = (next: number) => {
    const page = Math.min(opened.pages.length - 1, Math.max(0, next));
    setIndex(page);
    setSelected(selectionFor(sheet, opened.pages[page]) as Set<string>);
    window.scrollTo({ top: 0 });
  };

  const touch = (phrase: string) => {
    setFresh(phrase);
    // Validated page: the touch changes the answer and is saved (grouped). Otherwise it only marks the phrase.
    if (tally.done) savePhrases(toggleWord(sheet, phrase, new Date().toISOString()));
    else setSelected(toggled(selected, phrase) as Set<string>);
  };

  // The page stays open, now shown as validated.
  const validate = () => {
    const answers = validatePage(sheet, ids, [...selected], new Date().toISOString()) as Sheet;
    setSelected(selectionFor(answers, ids) as Set<string>);
    savePhrases(answers, { now: true });
  };

  let action = (
    <Button className="max-sm:h-11 max-sm:px-5" onClick={validate}>
      {t('Valider la page')}
    </Button>
  );
  if (tally.done && !last) {
    action = (
      <Button className="max-sm:h-11 max-sm:px-5" onClick={() => go(index + 1)}>
        {t('Page suivante')}
      </Button>
    );
  } else if (tally.done) {
    action = (
      <a className={buttonVariants({ className: 'max-sm:h-11 max-sm:px-5' })} href={backHref}>
        {info.back.route.view === 'phrases' ? t('Retour aux phrases') : t('Retour à : {list}', { list: t(info.back.label) })}
      </a>
    );
  }

  return (
    <>
      <div className="flex flex-col sm:flex-row sm:flex-wrap sm:items-center sm:justify-between sm:gap-x-4">
        <div className="sm:basis-full">
          <BackLink href={backHref}>{t(info.back.label)}</BackLink>
        </div>
        <div className="min-w-0 sm:flex-1">
          <h1 lang={frame ? 'en' : undefined} className={frame ? 'font-serif text-title font-medium' : 'text-title font-title'}>
            {info.label}
          </h1>
          {subtitle && <p className="mt-1 max-w-160 text-muted">{subtitle}</p>}
          <p className="mt-1 text-caption text-muted">{t('ordre estimé · {source}', { source: t(SOURCE) })}</p>
        </div>
        {opened.pages.length > 1 && (
          <div className="max-sm:-mx-3.5 max-sm:mt-1">
            <Pager label={t('Pages de la liste')} index={index} total={opened.pages.length} onGo={go}>
              <span className="min-w-18 flex-1 text-center whitespace-nowrap text-muted tabular-nums">{t('page {n} / {total}', { n: index + 1, total: opened.pages.length })}</span>
            </Pager>
          </div>
        )}
      </div>
      <p className="mt-3.5 max-w-160 text-muted">
        {tally.done
          ? t('Page validée. Touche une phrase pour changer ta réponse.')
          : t("Touche les phrases avec lesquelles tu n'es pas à l'aise. Les autres seront comptées comme connues.")}
      </p>
      <ul className="mt-4 border-t border-rule">
        {ids.map((phraseId) => (
          <PhraseItem
            key={phraseId}
            phrase={byId.get(phraseId) as Phrase}
            library={library}
            kind={kind}
            id={id}
            open={marked.has(phraseId)}
            fresh={fresh === phraseId}
            onTouch={() => touch(phraseId)}
            onSay={say}
          />
        ))}
      </ul>
      <PageActions
        score={
          tally.done && last ? (
            t('Liste terminée')
          ) : (
            <>
              <span className={tally.unknown ? 'mx-1 font-semibold' : undefined}>{tally.unknown ? <Highlight>{plural(tally.unknown, 'touchée', 'touchées')}</Highlight> : plural(tally.unknown, 'touchée', 'touchées')}</span> ·{' '}
              {plural(tally.known, 'connue', 'connues')}
            </>
          )
        }
      >
        {action}
      </PageActions>
    </>
  );
}

/** One list swept page by page. A list that does not exist, or holds no phrase, opens the library. */
export function ListScreen({ kind, id }: { kind: string; id: string }) {
  const { library, phrases } = useFluo();
  // Read once, on opening: the page where the sweep resumes.
  const [opened] = useState(() => openList(library, phrases, kind, id) as Opened | null);
  if (!opened) {
    const frames = kind === 'frame' && frameLists(library, phrases).length > 0;
    return <Navigate to={formatRoute({ view: frames ? 'phrase-frames' : 'phrases' }).slice(1)} replace />;
  }
  return <Sweep kind={kind} id={id} opened={opened} />;
}
