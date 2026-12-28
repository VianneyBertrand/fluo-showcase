import { fn } from 'storybook/test';
import { useState } from 'react';
import preview from '../../.storybook/preview';
import { Tiles } from './tiles';

const meta = preview.meta({ title: 'Learn/Tiles', component: Tiles, args: { tiles: ['exactly', 'Yeah,'], picked: [], answered: null, onPick: fn() } });

function Example({ tiles }: { tiles: string[] }) {
  const [picked, setPicked] = useState<number[]>([]);
  return <Tiles tiles={tiles} picked={picked} answered={null} onPick={setPicked} />;
}

export const Playing = meta.story({ render: (args) => <Example tiles={args.tiles} /> });
export const Answered = meta.story({ args: { answered: { value: 'exactly Yeah', correct: false } } });
