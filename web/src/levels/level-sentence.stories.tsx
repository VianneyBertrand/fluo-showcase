import preview from '../../.storybook/preview';
import { QUESTION } from '@/fixtures/levels';
import { LevelSentence } from './level-sentence';

const meta = preview.meta({
  title: 'Tests/Sentence of a question',
  component: LevelSentence,
  args: { question: QUESTION, answered: false },
  decorators: [
    (Story) => (
      <p lang="en" className="font-serif text-title">
        <Story />
      </p>
    ),
  ],
});

export const Open = meta.story({});
export const Answered = meta.story({ args: { answered: true } });
export const Missed = meta.story({ args: { answered: true, missed: true } });
