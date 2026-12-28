import preview from '../../.storybook/preview';
import { t } from '../../../lib/i18n.js';
import { Work } from './work';

const meta = preview.meta({
  title: 'Components/Work in progress',
  component: Work,
  args: { name: '', where: '', seen: 2400, total: 9998, unit: '', href: '#/mots', action: '' },
});

export const Default = meta.story({
  render: (args) => (
    <ul>
      <Work {...args} name={t('Liste de Nation')} where={t('Tranche {band}k, page {page} sur {pages}', { band: 3, page: 5, pages: 10 })} unit={t('mots')} action={t('Reprendre')} />
    </ul>
  ),
});

export const Still = meta.story({
  render: (args) => (
    <ul>
      <Work {...args} name={t('Liste de Nation')} where={t('Tranche {band}k, page {page} sur {pages}', { band: 3, page: 5, pages: 10 })} unit={t('mots')} href="" action="" />
    </ul>
  ),
});
