import { MemoryRouter } from 'react-router';
import preview from '../../../.storybook/preview';
import { t } from '../../../../lib/i18n.js';
import { LinkTabs } from './link-tabs';

const meta = preview.meta({
  title: 'Components/Link tabs',
  component: LinkTabs,
  args: { label: '', tabs: [] },
  decorators: [
    (Story) => (
      <MemoryRouter>
        <Story />
      </MemoryRouter>
    ),
  ],
});

export const Default = meta.story({
  render: () => (
    <LinkTabs
      label={t('Lacunes')}
      tabs={[
        { to: '/lacunes', label: t('À revoir'), count: '138', current: true },
        { to: '/lacunes/appris', label: t('Appris'), count: '6', current: false },
      ]}
    />
  ),
});
