import { fn } from 'storybook/test';
import preview from '../../.storybook/preview';
import { phraseStep } from '@/fixtures/learn';
import { PhraseStep } from './phrase-step';

const meta = preview.meta({
  title: 'Learn/Step of a phrase',
  component: PhraseStep,
  args: { step: phraseStep('read'), answered: null, onAnswer: fn(), onSay: fn(), formId: 'learn-form', picked: [], onPick: fn(), onLearned: fn() },
});

export const Reading = meta.story({});
export const Meaning = meta.story({ args: { step: phraseStep('reverse') } });
export const InOrder = meta.story({ args: { step: phraseStep('order', ['exactly.', 'Yeah,']) } });
export const Hole = meta.story({ args: { step: phraseStep('hole'), answered: { value: 'exactly', correct: true } } });
