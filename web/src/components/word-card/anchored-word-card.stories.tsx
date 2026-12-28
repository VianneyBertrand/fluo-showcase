import { useState } from 'react';
import { fn } from 'storybook/test';
import preview from '../../../.storybook/preview';
import { FluoProvider } from '@/data/fluo';
import { gapsData } from '@/fixtures/app';
import { AnchoredWordCard } from './anchored-word-card';

const meta = preview.meta({ title: 'Components/Word card next to its word', component: AnchoredWordCard });

function Example() {
  const [anchor, setAnchor] = useState<HTMLElement | null>(null);
  return (
    <FluoProvider data={gapsData()}>
      <span ref={setAnchor} lang="en" className="font-serif text-reading">
        afraid
      </span>
      {anchor && <AnchoredWordCard word="afraid" anchor={anchor} keyboard={false} onClose={fn()} />}
    </FluoProvider>
  );
}

export const Open = meta.story({ args: { word: 'afraid', keyboard: false, onClose: fn() }, render: () => <Example /> });
