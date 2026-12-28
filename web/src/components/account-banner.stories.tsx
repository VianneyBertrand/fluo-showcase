import preview from '../../.storybook/preview';
import { FluoProvider } from '@/data/fluo';
import { gapsData } from '@/fixtures/app';
import { AccountBanner } from './account-banner';

const meta = preview.meta({ title: 'Components/Account banner', component: AccountBanner });

const data = gapsData();

/** Shown to a visitor who has answered something. */
export const Visitor = meta.story({
  render: () => (
    <FluoProvider data={{ ...data, store: { ...data.store, mode: 'visitor', demo: false } }}>
      <AccountBanner />
    </FluoProvider>
  ),
});
