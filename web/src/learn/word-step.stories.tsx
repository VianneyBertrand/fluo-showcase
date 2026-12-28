import { fn } from 'storybook/test';
import preview from '../../.storybook/preview';
import { wordStep } from '@/fixtures/learn';
import { WordStep } from './word-step';

const DETAILS = { word: 'afraid', ipa: '/əˈfreɪd/', senses: [{ fr: 'qui a peur' }] };
const meta = preview.meta({
  title: 'Learn/Step of a word',
  component: WordStep,
  args: { step: wordStep('read'), answered: null, onAnswer: fn(), onSay: fn(), formId: 'learn-form', details: DETAILS },
});

export const Reading = meta.story({});
export const Meaning = meta.story({ args: { step: wordStep('meaning') } });
export const MissingWord = meta.story({ args: { step: wordStep('pick'), answered: { value: 1, correct: false } } });
export const Typing = meta.story({ args: { step: wordStep('type') } });
export const Listening = meta.story({ args: { step: wordStep('listen') } });
