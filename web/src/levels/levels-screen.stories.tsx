import preview from '../../.storybook/preview';
import { screenAt } from '@/fixtures/screen';
import { LevelsScreen } from './levels-screen';

const meta = preview.meta({ title: 'Screens/Tests', component: LevelsScreen, parameters: { layout: 'fullscreen' } });

export const Overview = meta.story({ render: () => screenAt('/test/b2') });
