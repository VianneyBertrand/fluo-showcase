import preview from '../../../.storybook/preview';
import { t } from '../../../../lib/i18n.js';
import { Tag } from './tag';

const meta = preview.meta({ title: 'Components/Tag', component: Tag, args: { children: null } });

export const Default = meta.story({ render: () => <Tag>{t('adjectif')}</Tag> });

/** Who the answers belong to: the demo, this device. */
export const Strong = meta.story({ render: () => <Tag strong>{t('Démo')}</Tag> });
