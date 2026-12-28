import { useState } from 'react';
import { fn } from 'storybook/test';
import preview from '../../.storybook/preview';
import { abolish, afraid, awake, bereave } from '@/fixtures/words';
import { AnswerChoices } from './answer-choices';

const words = [abolish, afraid, awake, bereave];

const meta = preview.meta({
  title: 'Components/Answer choices',
  component: AnswerChoices,
  args: { options: words.map(({ word }) => word), answer: 1, chosen: null, english: true, onChoose: fn() },
  decorators: [
    (Story) => (
      <div className="max-w-160">
        <Story />
      </div>
    ),
  ],
});

/** Try it: "afraid" is the right one. */
export const Open = meta.story({
  render: function Playable(args) {
    const [chosen, setChosen] = useState(args.chosen);
    return <AnswerChoices {...args} chosen={chosen} onChoose={setChosen} />;
  },
});

export const Right = meta.story({ args: { chosen: 1 } });

export const Wrong = meta.story({ args: { chosen: 2 } });

/** The meanings, in French. */
export const French = meta.story({ args: { options: words.map(({ senses }) => senses?.[0]?.fr ?? ''), english: false } });

export const Sentences = meta.story({ args: { options: (afraid.examples ?? []).map(({ en }) => en), answer: 0, long: true } });
