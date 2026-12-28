import { PAGE } from '../../../lib/band-page.js';
import preview from '../../.storybook/preview';
import { PageDrawing } from './page-drawing';

const meta = preview.meta({ title: 'Components/Page drawing', component: PageDrawing, args: { marks: Array.from({ length: 240 }, (_, i) => ({ length: 3 + (i % 7), status: i % 11 === 0 ? 'unknown' : i % 17 === 0 ? 'learned' : i < 160 ? 'known' : null })), size: PAGE.large } });

export const Large = meta.story();

export const Small = meta.story({ args: { size: PAGE.small, className: 'w-24' } });
