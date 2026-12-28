import preview from '../../../.storybook/preview';
import { t } from '../../../../lib/i18n.js';
import { BackLink } from './back-link';

const meta = preview.meta({ title: 'Components/Back link', component: BackLink, args: { href: '#/lacunes', children: null } });

export const Default = meta.story({ render: ({ href }) => <BackLink href={href}>{t('Lacunes')}</BackLink> });
