import { t } from '../../../lib/i18n.js';
import preview from '../../.storybook/preview';
import { Headline } from './headline';

const meta = preview.meta({ title: 'Components/Headline', component: Headline, args: { lead: t('1 mot lu.'), count: '1', rest: t('surligné.') } });

export const Default = meta.story();
