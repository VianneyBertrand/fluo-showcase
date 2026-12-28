import { useEffect, useState } from 'react';
import { t } from '../../../lib/i18n.js';
import { formatRoute } from '../../../lib/route.js';
import { STATUS, nextPageIndex, pageSteps, pageTally, selectionFor, statusOf, toggleWord, toggled, validatePage } from '../../../lib/vocab.js';
import { PageActions } from '@/components/page-actions';
import { Button, buttonVariants } from '@/components/ui/button';
import { Highlight } from '@/components/ui/highlight';
import { RichText } from '@/lib/rich-text';
import { useFluo } from '@/data/fluo';
import { LIST_INFO, bandRange } from '@/data/lists';
import type { ListId } from '@/data/types';
import { ExerciseHead, type Step } from './exercise-head';
import { GridCard } from './grid-card';
import { useWordCard } from './use-word-card';
import { WordGrid } from './word-grid';

const top = () => window.scrollTo({ top: 0 });

/** One page of a band: the words, their score, the button that validates. */
function Page({ list, band, pages, index }: { list: ListId; band: number; pages: string[][]; index: number }) {
  const { lang, lists, sheetOfList, saveSheet, openPage } = useFluo();
  const sheet = sheetOfList(list);
  const page = pages[index] ?? [];
  // The clicks of a page not validated yet; they start from its words already answered unknown.
  const [selected, setSelected] = useState(() => selectionFor(sheet, page) as Set<string>);
  const [fresh, setFresh] = useState<string | null>(null);
  const hoverCard = useWordCard();
  // Another language starts the screen afresh: no card stays open over it.
  const { close } = hoverCard;
  useEffect(() => close(), [lang, close]);
  const { done, unknown, known } = pageTally(sheet, page, selected) as { done: boolean; unknown: number; known: number };
  const statusOnPage = (word: string) => {
    if (done) return statusOf(sheet, word) as string;
    return selected.has(word) ? (STATUS.UNKNOWN as string) : 'pending';
  };

  // In the clicks while the page is not validated, in the answers once it is.
  const toggle = (word: string) => {
    setFresh(word);
    if (done) saveSheet(list, toggleWord(sheet, word, new Date().toISOString()));
    else setSelected(toggled(selected, word) as Set<string>);
  };

  const validate = () => {
    hoverCard.close();
    const answers = validatePage(sheet, page, [...selected], new Date().toISOString());
    setSelected(selectionFor(answers, page) as Set<string>);
    openPage(list, band, nextPageIndex(answers, pages) as number);
    saveSheet(list, answers, { now: true });
    top();
  };

  const last = index === pages.length - 1;
  const primary = buttonVariants({ className: 'max-sm:h-11 max-sm:px-5' });
  let action = (
    <Button className="max-sm:h-11 max-sm:px-5" onClick={validate}>
      {t('Valider la page')}
    </Button>
  );
  if (done && !last) {
    action = (
      <Button
        className="max-sm:h-11 max-sm:px-5"
        onClick={() => {
          openPage(list, band, index + 1);
          top();
        }}
      >
        {t('Page suivante')}
      </Button>
    );
  } else if (done) {
    action = (
      <a className={primary} href={formatRoute({ view: 'words' })}>
        {t('Retour aux mots')}
      </a>
    );
  }

  return (
    <>
      <p className="mt-5 max-w-160 text-muted">
        {done ? t('Page validée. Touche un mot pour changer ta réponse.') : t('Touche les mots que tu ne connais pas. Les autres seront comptés comme connus.')}{' '}
        <span className="pointer-coarse:hidden">{t('Le détail d’un mot : laisse la souris dessus.')}</span>
        <span className="hidden pointer-coarse:inline">{t('Le détail d’un mot : appuie longtemps dessus.')}</span>
      </p>
      <WordGrid
        words={page.map((word) => ({ word, status: statusOnPage(word) }))}
        fresh={fresh}
        onTouch={(word) => {
          hoverCard.close();
          toggle(word);
        }}
        onOpen={(word, anchor, keyboard) => hoverCard.show({ word, anchor, keyboard, pinned: true })}
        onHover={hoverCard.hover}
        onLeave={hoverCard.leave}
      />
      <PageActions
        score={
          done && last ? (
            t('Tranche terminée')
          ) : (
            <>
              <RichText
                text="{n} {unit}"
                slots={{
                  n: unknown ? (
                    <span className="mx-1 font-semibold">
                      <Highlight>{unknown}</Highlight>
                    </span>
                  ) : (
                    unknown
                  ),
                  unit: t(unknown > 1 ? 'inconnus' : 'inconnu'),
                }}
              />{' '}
              · {t('{n} connus', { n: known })}
            </>
          )
        }
      >
        {action}
      </PageActions>
      <GridCard words={lists[list]} unknown={Boolean(hoverCard.card) && statusOnPage(hoverCard.card?.word ?? '') === STATUS.UNKNOWN} card={hoverCard} onToggle={() => hoverCard.card && toggle(hoverCard.card.word)} />
    </>
  );
}

/** One band of one list, page after page. */
export function ExerciseScreen({ list, band }: { list: ListId; band: number }) {
  const { list: chosen, setList, sheetOfList, bandPages, openPage } = useFluo();
  // The band opened says which list the reader is on.
  useEffect(() => {
    if (chosen !== list) setList(list);
  }, [chosen, list, setList]);
  const { pages, index } = bandPages(list, band);
  return (
    <>
      <ExerciseHead
        band={band}
        subtitle={`${t(LIST_INFO[list].short)}, ${bandRange(band)}`}
        steps={pageSteps(sheetOfList(list), pages, index) as Step[]}
        onGo={(next) => {
          openPage(list, band, Math.min(pages.length - 1, Math.max(0, next)));
          top();
        }}
      />
      <Page key={index} list={list} band={band} pages={pages} index={index} />
    </>
  );
}
