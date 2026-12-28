import { useEffect, useState, type ReactNode } from 'react';
import { Navigate } from 'react-router';
import { t } from '../../../lib/i18n.js';
import { canLearn, meaningOf, nextGap, startTunnel } from '../../../lib/learn.js';
import { canLearnPhrase, nextPhraseGap, phraseContext, startPhraseTunnel } from '../../../lib/learn-phrase.js';
import { phraseGaps } from '../../../lib/phrases.js';
import { formatRoute } from '../../../lib/route.js';
import { STATUS, gaps, setStatus, statusAcross } from '../../../lib/vocab.js';
import { LoadError } from '@/components/load-error';
import { Pronunciation } from '@/components/pronunciation';
import { StepTop } from '@/components/step-screen';
import { useDictionaryLoad, wordDetails, type Dictionaries } from '@/data/dictionaries';
import { useFluo } from '@/data/fluo';
import { useSay } from '@/data/speech';
import type { Answer, ListId, Phrase, Sheet } from '@/data/types';
import { BACK_HREF, FORM_ID, LearnView } from './learn-view';
import { LearnDone, LearnEmpty, LearnVerdict, Subject } from './learn-end';
import { PhraseStep } from './phrase-step';
import { useRound } from './use-round';
import { WordStep } from './word-step';
import type { Step, Tunnel } from './types';

const now = () => new Date().toISOString();

interface RoundScreenProps {
  round: ReturnType<typeof useRound>;
  phrase: boolean;
  onLearned: () => void;
  /** What the end of a round is about: the word or the phrase, with what goes with it. */
  subject: (tunnel: Tunnel) => ReactNode;
  /** The body of the open step. */
  body: (step: Step, tunnel: Tunnel) => ReactNode;
}

/** A round under way: its open step, or its end. */
function RoundScreen({ round, phrase, onLearned, subject, body }: RoundScreenProps) {
  const { tunnel } = round;
  if (!tunnel) return null;
  if (tunnel.done) return <LearnVerdict mistakes={tunnel.mistakes} phrase={phrase} onLearned={onLearned} onAgain={round.again} subject={subject(tunnel)} />;
  const step = tunnel.steps[tunnel.index];
  if (!step) return null;
  return (
    <LearnView tunnel={tunnel} picked={round.picked} onAnswer={round.answer} onNext={round.next}>
      {body(step, tunnel)}
    </LearnView>
  );
}

/** The tunnel of a word of a list, once its card is there: the steps are built from it. */
function WordRound({ list, word, dictionaries }: { list: ListId; word: string; dictionaries: Dictionaries }) {
  const { lists, sheetOfList, saveSheet, progress } = useFluo();
  const say = useSay();
  const words = lists[list];
  const sheet = sheetOfList(list);
  const { examples, natures, translations, synonyms } = dictionaries;
  const round = useRound((number) => {
    const ctx = { words, gapWords: (gaps(words, sheet) as { word: string }[]).map((w) => w.word), canSpeak: say !== undefined, examples, natures, translations, synonyms };
    return { ctx, tunnel: startTunnel(word, ctx, number) as Tunnel | null };
  }, say);
  const { tunnel } = round;
  const learned = () => {
    saveSheet(list, setStatus(sheet, word, STATUS.LEARNED, now()) as Sheet, { now: true });
    round.finish();
  };
  const details = wordDetails(word, undefined, dictionaries);
  const statusOf = (other: string) => statusAcross(progress, other) as Answer['status'] | null;

  if (round.done) {
    const next = nextGap(words, sheetOfList(list), word) as string | null;
    return <LearnDone english={word} phrase={false} left={(gaps(words, sheet) as unknown[]).length} next={next ? { english: next, href: formatRoute({ view: 'learn', list, word: next }) } : null} />;
  }
  if (!tunnel) return <LearnEmpty word={word} onLearned={learned} />;
  const meaning = meaningOf(word, { natures, translations }) as string | null;
  return (
    <RoundScreen
      round={round}
      phrase={false}
      onLearned={learned}
      subject={() => (
        <Subject english={word}>
          <Pronunciation word={word} ipa={details.ipa} onSay={say} />
          {meaning && <p className="mt-2.5 text-lead text-muted">{meaning}</p>}
        </Subject>
      )}
      body={(step, open) => <WordStep key={open.index} step={step} answered={open.answered} onAnswer={round.answer} onSay={say} formId={FORM_ID} details={details} statusOf={statusOf} />}
    />
  );
}

function WordTunnel({ list, word }: { list: ListId; word: string }) {
  const { setList } = useFluo();
  const loaded = useDictionaryLoad();
  // The list of the word becomes the one chosen, so that going back shows its gaps.
  useEffect(() => setList(list), [list]); // eslint-disable-line react-hooks/exhaustive-deps
  if (!loaded || loaded.failed) {
    return (
      <>
        <StepTop href={BACK_HREF} back={t('Lacunes')} />
        {loaded ? <LoadError /> : <output className="mt-7 block text-muted">{t('Chargement de la fiche…')}</output>}
      </>
    );
  }
  return <WordRound list={list} word={word} dictionaries={loaded.dictionaries} />;
}

/** The tunnel of a phrase: the phrases came with the page, so the round starts at once. */
function PhraseTunnel({ id }: { id: string }) {
  const { library, phrases, savePhrases } = useFluo();
  const say = useSay();
  const phrase = library.phrases.find((p) => p.id === id) as Phrase;
  const left = () => phraseGaps(library, phrases) as Phrase[];
  const round = useRound((number) => {
    const ctx = (phraseContext as (from: object) => object)({ library, gapIds: left().map((p) => p.id), canSpeak: say !== undefined });
    return { ctx, tunnel: startPhraseTunnel(id, ctx, number) as Tunnel | null };
  }, say);
  const { tunnel } = round;
  const learned = () => {
    savePhrases(setStatus(phrases, id, STATUS.LEARNED, now()) as Sheet, { now: true });
    round.finish();
  };
  if (round.done) {
    const nextId = nextPhraseGap(library, phrases, id) as string | null;
    const next = nextId ? library.phrases.find((p) => p.id === nextId) : undefined;
    return (
      <LearnDone
        english={phrase.en}
        phrase
        left={left().length}
        next={next ? { english: next.en, href: formatRoute({ view: 'learn', phrase: next.id }) } : null}
      />
    );
  }
  if (!tunnel) return <Navigate to="/lacunes" replace />;
  return (
    <RoundScreen
      round={round}
      phrase
      onLearned={learned}
      subject={() => (
        <Subject english={phrase.en} phrase>
          <p className="mt-2.5 text-lead text-muted">{phrase.fr}</p>
        </Subject>
      )}
      body={(step, open) => (
        <PhraseStep
          key={open.index}
          step={step}
          answered={open.answered}
          onAnswer={round.answer}
          onSay={say}
          formId={FORM_ID}
          picked={round.picked}
          onPick={round.setPicked}
          onLearned={learned}
        />
      )}
    />
  );
}

type LearnTarget = { list: ListId; word: string; phrase?: never } | { phrase: string; list?: never; word?: never };

/**
 * Learning one gap (lib/learn.js, lib/learn-phrase.js). A tunnel opens on a word or a phrase the reader marked; any
 * other address of a tunnel opens the gaps. Asked once, on arrival: saying « learned » does not close the screen.
 */
export function LearnScreen(target: LearnTarget) {
  const { sheetOfList, phrases, library } = useFluo();
  const [learnable] = useState(() =>
    target.phrase !== undefined
      ? library.phrases.some((p) => p.id === target.phrase) && canLearnPhrase(phrases, target.phrase)
      : canLearn(sheetOfList(target.list), target.word),
  );
  if (!learnable) return <Navigate to="/lacunes" replace />;
  return target.phrase !== undefined ? <PhraseTunnel id={target.phrase} /> : <WordTunnel list={target.list} word={target.word} />;
}
