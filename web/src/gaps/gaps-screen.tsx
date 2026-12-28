import { useCallback, useState, type MouseEvent } from 'react';
import { gapsHeadline } from '../../../lib/gaps-page.js';
import { num, t, tx } from '../../../lib/i18n.js';
import { formatRoute } from '../../../lib/route.js';
import { STATUS } from '../../../lib/vocab.js';
import { Button, buttonVariants } from '@/components/ui/button';
import { AnchoredWordCard } from '@/components/word-card/anchored-word-card';
import { Highlight } from '@/components/ui/highlight';
import { LinkTabs } from '@/components/ui/link-tabs';
import { ListChoice } from '@/components/list-choice';
import { useFluo } from '@/data/fluo';
import { bandRange, tagOf } from '@/data/lists';
import { useSay } from '@/data/speech';
import { ordinal } from '@/lib/ordinal';
import { RichText } from '@/lib/rich-text';
import { GapBand } from './gap-band';
import { PhraseRow, WordRow, learnPhrase, learnWord } from './gap-rows';
import { gapsView, type GapsTab } from './gaps-view';

interface OpenCard {
  word: string;
  anchor: HTMLElement;
  keyboard: boolean;
}

function scrollToSection(id: string) {
  const calm = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  document.getElementById(id)?.scrollIntoView({ behavior: calm ? 'auto' : 'smooth', block: 'start' });
}

/**
 * The Lacunes screen (decision of 27/11/2026): what is left to review and what was learned since, in two tabs; in a tab
 * the words of the chosen list band after band, then the phrases.
 */
export function GapsScreen({ tab }: { tab: GapsTab }) {
  const { lang, list, setList, words, sheet, library, phrases, setWordStatus, setPhraseStatus } = useFluo();
  const [open, setOpen] = useState<OpenCard | null>(null);
  const close = useCallback(() => setOpen(null), []);
  const say = useSay();

  const view = gapsView({ tab, words, sheet, library, phrases });
  const learned = tab === 'learned';
  const head = gapsHeadline({ total: view.toReview, learned: view.learned }) as { count: string | null; lead: string; rest: string | null };
  // The card of a word that left the list (learned, or sent back) closes with it.
  const card = open && view.words.find((word) => word.word === open.word);

  const count = (n: number, one: string, many: string) =>
    learned ? t('{n} appris depuis', { n: num(n) }) : <RichText text="{n} {unit}" slots={{ n: <span className="mr-0.5 ml-1 font-semibold"><Highlight>{num(n)}</Highlight></span>, unit: t(n > 1 ? many : one) }} />;
  const phraseCount = learned ? t(view.phrases.length > 1 ? '{n} apprises depuis' : '{n} apprise depuis', { n: num(view.phrases.length) }) : count(view.phrases.length, tx('lacune'), tx('lacunes'));

  const some = view.words.length || view.phrases.length;
  let about = learned
    ? t("Rien d'appris pour l'instant. Un mot ou une phrase que tu dis appris à la fin de son exercice arrive ici.")
    : t("Rien de surligné dans cette liste pour l'instant. Les mots que tu surlignes en lisant une tranche arrivent ici.");
  if (learned && some) about = t('Les mots et les phrases que tu as appris, dans le même ordre que tes lacunes. « Remettre à réviser » en renvoie un dans tes lacunes.');
  if (!learned && view.words.length)
    about = t('Les mots que tu as surlignés dans cette liste, des plus fréquents aux plus rares. Commence par le haut : ce sont ceux que tu croiseras le plus. « Apprendre » te fait lire le mot en contexte, puis te teste dessus.');

  const openCard = (word: string) => (event: MouseEvent<HTMLButtonElement>) => {
    const anchor = event.currentTarget.firstElementChild;
    if (anchor instanceof HTMLElement) setOpen({ word, anchor, keyboard: event.detail === 0 });
  };

  return (
    <>
      <div className="flex flex-wrap items-start justify-between gap-x-6 gap-y-4">
        <h1 className="text-headline font-title sm:text-display">
          {head.count && (
            <>
              <Highlight>{head.count}</Highlight>{' '}
            </>
          )}
          {head.lead}
          {head.rest && (
            <>
              <br />
              {head.rest}
            </>
          )}
        </h1>
        <ListChoice
          value={list}
          onChange={(next) => {
            close();
            setList(next);
          }}
        />
      </div>
      <div className="mt-7">
        <LinkTabs
          label={t('Lacunes')}
          tabs={[
            { to: formatRoute({ view: 'gaps' }).slice(1), label: t('À revoir'), count: num(view.toReview), current: !learned },
            { to: formatRoute({ view: 'gaps', tab: 'learned' }).slice(1), label: t('Appris'), count: num(view.learned), current: learned },
          ]}
        />
      </div>
      <p className="mt-5 max-w-160 text-lead text-muted">{about}</p>
      {view.words.length > 0 && view.phrases.length > 0 && (
        <p className="mt-4 flex gap-1.5">
          {[
            { id: 'gaps-words', label: t('Mots'), n: view.words.length },
            { id: 'gaps-phrases', label: t('Phrases'), n: view.phrases.length },
          ].map((jump) => (
            <Button key={jump.id} variant="quiet" size="sm" className="bg-soft text-ink hover:bg-press" onClick={() => scrollToSection(jump.id)}>
              {jump.label} <span className="text-muted tabular-nums">{num(jump.n)}</span>
            </Button>
          ))}
        </p>
      )}
      <div id="gaps-words" className="mt-9 scroll-mt-4">
        {view.bands.map(({ band, words: inBand }) => (
          <GapBand
            key={band}
            count={count(inBand.length, tx('lacune'), tx('lacunes'))}
            name={
              <h3 className="flex items-baseline gap-3 @wide:flex-col @wide:items-start @wide:gap-2">
                <span className="text-title font-semibold tabular-nums @wide:text-headline">{band}k</span>
                {list === 'nation' && <span className="font-semibold">{tagOf(band)}</span>}
                <span className="hidden text-caption font-normal whitespace-nowrap text-muted @wide:inline">{bandRange(band)}</span>
              </h3>
            }
          >
            <ul className="-mt-px gap-x-14 @wide:columns-2">
              {inBand.map((word) => (
                <WordRow
                  key={word.word}
                  word={word.word}
                  rank={word.rank ? ordinal(word.rank, lang) : undefined}
                  onOpen={openCard(word.word)}
                  {...(learned ? { onForget: () => setWordStatus(word.word, STATUS.UNKNOWN as 'unknown') } : { href: learnWord(word.word, list) })}
                />
              ))}
            </ul>
          </GapBand>
        ))}
      </div>
      {view.phrases.length > 0 && (
        <div className="mt-7">
          <GapBand id="gaps-phrases" name={<h2 className="text-reading font-title">{t('Phrases')}</h2>} count={phraseCount}>
            {!learned && <p className="mt-4 text-muted">{t("Les phrases avec lesquelles tu n'es pas à l'aise, par famille, des plus courantes aux moins courantes.")}</p>}
            <ul className="mt-3 border-t border-rule">
              {view.phrases.map((phrase) => (
                <PhraseRow
                  key={phrase.id}
                  phrase={phrase}
                  library={library}
                  onSay={say}
                  {...(learned ? { onForget: () => setPhraseStatus(phrase.id, STATUS.UNKNOWN as 'unknown') } : { href: learnPhrase(phrase.id) })}
                />
              ))}
            </ul>
          </GapBand>
        </div>
      )}
      {open && card && (
        <AnchoredWordCard word={card.word} rank={card.rank} anchor={open.anchor} keyboard={open.keyboard} onClose={close}>
            {!learned && (
              <>
                <Button variant="outline" size="sm" onClick={() => setWordStatus(card.word, STATUS.LEARNED as 'learned')}>
                  {t('Je le connais déjà')}
                </Button>
                <a href={learnWord(card.word, list)} className={buttonVariants({ size: 'sm', className: 'ml-auto' })}>
                  {t('Apprendre')}
                </a>
              </>
            )}
        </AnchoredWordCard>
      )}
    </>
  );
}
