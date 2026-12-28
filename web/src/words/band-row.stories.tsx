import { fn } from 'storybook/test';
import preview from '../../.storybook/preview';
import { FluoProvider } from '@/data/fluo';
import { gapsData } from '@/fixtures/app';
import { BandRow } from './band-row';

const stat = { band: 1, seen: 1, total: 1, known: 0, unknown: 1, learned: 0, knownRate: 0 };

const meta = preview.meta({
  title: 'Components/Band row',
  component: BandRow,
  args: { stat, open: true, onToggle: fn() },
  decorators: [
    (Story) => (
      <FluoProvider data={gapsData()}>
        <ol className="@container">
          <Story />
        </ol>
      </FluoProvider>
    ),
  ],
});

export const Unfolded = meta.story();
