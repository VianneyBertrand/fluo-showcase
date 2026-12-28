import { useEffect, useRef, type ReactNode } from 'react';
import { t } from '../../../lib/i18n.js';
import { Blank } from '@/components/blank';
import { SayButton } from '@/components/say-button';
import { Highlight } from '@/components/ui/highlight';
import { RichText } from '@/lib/rich-text';
import { cn } from '@/lib/utils';
import type { Sentence } from './types';

export type Say = ((text: string) => void) | undefined;

/** The question of a step. */
export function Prompt({ children }: { children: ReactNode }) {
  return <h1 className="text-reading font-title text-balance sm:text-title">{children}</h1>;
}

/** The sentence a question is asked in, set apart from what answers it. */
export function ContextBox({ children }: { children: ReactNode }) {
  return <div className="mt-5 rounded-card bg-soft px-5 py-4">{children}</div>;
}

export function SayInline({ text, label, onSay }: { text: string; label: string; onSay: Say }) {
  if (!onSay) return null;
  return <SayButton text={text} label={label} onSay={onSay} className="-my-2 ml-1 align-middle" />;
}

export function English({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <p lang="en" className={cn('font-serif text-reading', className)}>
      {children}
    </p>
  );
}

export function French({ children }: { children: ReactNode }) {
  return <p className="mt-1.5 text-muted">{children}</p>;
}

/** A sentence with its word marked, or a hole in its place until the step is answered; then its sound, and its French. */
export function SentenceContext({ sentence, hole, french = true, onSay }: { sentence?: Sentence | null; hole: boolean; french?: boolean; onSay: Say }) {
  if (!sentence) return null;
  const [start, end] = sentence.at;
  return (
    <ContextBox>
      <English>
        {sentence.en.slice(0, start)}
        {hole ? <Blank /> : <Highlight lines>{sentence.form}</Highlight>}
        {sentence.en.slice(end)}
        {!hole && <SayInline text={sentence.en} label={t('Écouter la phrase')} onSay={onSay} />}
      </English>
      {french && sentence.fr && <French>{sentence.fr}</French>}
    </ContextBox>
  );
}

/** What the reader writes: a field while the step is open (sent with Entrée or the button of the bar), then what was written. */
export function TypedAnswer({ answered, onAnswer, formId }: { answered: { value: string | number; correct: boolean } | null; onAnswer: (value: string) => void; formId: string }) {
  const input = useRef<HTMLInputElement>(null);
  useEffect(() => input.current?.focus({ preventScroll: true }), []);
  if (answered) {
    return <Written correct={answered.correct}>{String(answered.value).trim() || '–'}</Written>;
  }
  return (
    <form
      id={formId}
      className="mt-5"
      autoComplete="off"
      onSubmit={(event) => {
        event.preventDefault();
        const value = input.current?.value ?? '';
        if (value.trim()) onAnswer(value);
      }}
    >
      <input
        ref={input}
        type="text"
        lang="en"
        autoCapitalize="none"
        autoCorrect="off"
        spellCheck={false}
        aria-label={t('Ta réponse, en anglais')}
        placeholder={t('Ta réponse')}
        className="h-14 w-full rounded-button border border-rule-strong bg-paper px-4 font-serif text-reading placeholder:font-sans placeholder:text-lead placeholder:text-faint"
      />
    </form>
  );
}

/** The answer once given: kept in green when right, struck through when not. */
export function Written({ correct, children }: { correct: boolean; children: ReactNode }) {
  return (
    <p className={cn('mt-5 min-h-14 rounded-button border px-4 py-3 font-serif text-reading', correct ? 'border-learned ring-1 ring-learned ring-inset' : 'border-rule-strong text-muted line-through decoration-1')}>
      <span lang="en">{children}</span>
    </p>
  );
}

export function Verdict({ correct }: { correct: boolean }) {
  return <span className={cn('font-title', correct && 'text-learned')}>{correct ? t('Exact.') : t('Pas tout à fait.')}</span>;
}

/** One line once a step of a word is answered: right or not, the word, and that a missed step comes back. */
export function WordFeedback({ word, correct, meaning, onSay }: { word: string; correct: boolean; meaning?: string; onSay: Say }) {
  const strong = (
    <strong lang="en" className="font-serif text-reading font-medium">
      {word}
    </strong>
  );
  return (
    <output className="mt-4.5 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-lead">
      <Verdict correct={correct} />
      <span>
        {correct ? strong : <RichText text={t('La réponse\u00a0: {word}', { word: '{word}' })} slots={{ word: strong }} />}
        {meaning !== undefined && t(' veut dire «\u00a0{meaning}\u00a0»', { meaning })}.
        <SayInline text={word} label={t('Écouter {word}', { word })} onSay={onSay} />
      </span>
      {!correct && <span className="basis-full text-body text-muted">{t('Cette étape reviendra à la fin.')}</span>}
    </output>
  );
}

/** Once a phrase step is answered: right or not, the whole phrase with its sound and its French. */
export function PhraseFeedback({ en, fr, correct, onSay }: { en: string; fr: string; correct: boolean; onSay: Say }) {
  return (
    <output className="mt-4.5 block text-lead">
      <p>
        <Verdict correct={correct} />
        {!correct && ` ${t('La réponse\u00a0:')}`}
      </p>
      <p className="mt-1 font-serif text-reading font-medium">
        <span lang="en">{en}</span>
        <SayInline text={en} label={t('Écouter la phrase')} onSay={onSay} />
      </p>
      <p className="text-muted">{fr}</p>
      {!correct && <p className="mt-1.5 text-body text-muted">{t('Cette étape reviendra à la fin.')}</p>}
    </output>
  );
}
