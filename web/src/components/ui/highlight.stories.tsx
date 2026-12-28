import preview from '../../../.storybook/preview';
import { afraid } from '@/fixtures/words';
import { Highlight } from './highlight';

const meta = preview.meta({ title: 'Components/Highlight', component: Highlight, args: { children: '138' } });

export const Figure = meta.story({ render: (args) => <p className="p-4 text-display font-title"><Highlight {...args} /></p> });

export const Word = meta.story({
  args: { children: afraid.word, english: true },
  render: (args) => <p className="p-4 font-serif text-reading"><Highlight {...args} /></p>,
});

/** A phrase that can run over several lines. */
export const Phrase = meta.story({
  args: { children: afraid.examples?.[1]?.en, english: true, lines: true },
  render: (args) => <p className="max-w-60 p-4 font-serif text-reading"><Highlight {...args} /></p>,
});
