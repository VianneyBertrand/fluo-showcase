import preview from '../../.storybook/preview';
import { t } from '../../../lib/i18n.js';
import { Toast } from './toast';

const meta = preview.meta({ title: 'Components/Toast', component: Toast });

export const Shown = meta.story({ args: { count: 1, children: '' }, render: ({ count }) => <Toast count={count}>{t('Le serveur ne répond pas. Réessaie dans un instant.')}</Toast> });
