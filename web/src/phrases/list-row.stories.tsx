import preview from '../../.storybook/preview';
import { t } from '../../../lib/i18n.js';
import { FluoProvider } from '@/data/fluo';
import { gapsData } from '@/fixtures/app';
import { ListRow } from './list-row';

const row = { total: 2, seen: 1, unknown: 1, learned: 0 };

const meta = preview.meta({
  title: 'Components/Phrase list row',
  component: ListRow,
  args: { row, href: '#/phrases', label: 'Meeting', drawing: 'situation/meeting', way: '', unread: '' },
  decorators: [
    (Story) => (
      <FluoProvider data={gapsData()}>
        <ul className="@container">
          <Story />
        </ul>
      </FluoProvider>
    ),
  ],
});

export const Next = meta.story({ render: (args) => <ListRow {...args} way={t('Commencer')} next /> });

export const Compact = meta.story({ render: (args) => <ListRow {...args} way={t('Commencer')} compact /> });
