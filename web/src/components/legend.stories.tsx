import preview from '../../.storybook/preview';
import { WordLegend } from './legend';

const meta = preview.meta({ title: 'Components/Legend', component: WordLegend, args: { note: '' } });

export const Words = meta.story();
