import { fn } from 'storybook/test';
import preview from '../../.storybook/preview';
import { wordStep } from '@/fixtures/learn';
import { PhraseFeedback, Prompt, SentenceContext, TypedAnswer, WordFeedback } from './parts';

const meta = preview.meta({ title: 'Learn/Parts of a step', component: Prompt, args: { children: 'What does this word mean?' } });

export const Question = meta.story({ render: (args) => <Prompt {...args} /> });
export const Sentence = meta.story({ render: () => <SentenceContext sentence={wordStep('meaning').sentence} hole={false} onSay={fn()} /> });
export const Hole = meta.story({ render: () => <SentenceContext sentence={wordStep('pick').sentence} hole onSay={fn()} /> });
export const Field = meta.story({ render: () => <TypedAnswer answered={null} onAnswer={fn()} formId="learn-form" /> });
export const Missed = meta.story({ render: () => <WordFeedback word="afraid" correct={false} onSay={fn()} /> });
export const Phrase = meta.story({ render: () => <PhraseFeedback en="Yeah, exactly." fr="Oui, exactement." correct onSay={fn()} /> });
