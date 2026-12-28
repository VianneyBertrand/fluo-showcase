import { fn } from 'storybook/test';
import preview from '../../.storybook/preview';
import { gapsData } from '@/fixtures/app';
import { PhraseItem } from './phrase-item';

const { library } = gapsData();

const meta = preview.meta({
  title: 'Components/Phrase item',
  component: PhraseItem,
  args: { phrase: library.phrases[1] as (typeof library.phrases)[number], library, kind: 'situation', id: 'meeting', open: false, fresh: false, onTouch: fn(), onSay: fn() },
  decorators: [
    (Story) => (
      <ul>
        <Story />
      </ul>
    ),
  ],
});

export const Closed = meta.story();

export const Touched = meta.story({ args: { open: true } });
