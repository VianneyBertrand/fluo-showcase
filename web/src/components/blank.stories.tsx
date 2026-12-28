import preview from '../../.storybook/preview';
import { Blank } from './blank';

const meta = preview.meta({ title: 'Components/Blank of a sentence', component: Blank });

export const Default = meta.story({
  render: () => (
    <p lang="en" className="rounded-card bg-soft p-4 font-serif text-reading">
      I am <Blank /> of spiders.
    </p>
  ),
});
