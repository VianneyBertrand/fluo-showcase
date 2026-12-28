import preview from '../../.storybook/preview';
import { FluoProvider } from '@/data/fluo';
import { gapsData } from '@/fixtures/app';
import { LanguageSwitch } from './language-switch';

const meta = preview.meta({
  title: 'Components/Language switch',
  component: LanguageSwitch,
  decorators: [
    (Story) => (
      <FluoProvider data={gapsData()}>
        <Story />
      </FluoProvider>
    ),
  ],
});

export const OtherLanguage = meta.story();
