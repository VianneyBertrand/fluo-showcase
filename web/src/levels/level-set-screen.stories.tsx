import preview from '../../.storybook/preview';
import { screenAt } from '@/fixtures/screen';
import { LevelSetScreen } from './level-set-screen';

const meta = preview.meta({ title: 'Screens/Set of a test', component: LevelSetScreen, args: { level: 'b2', number: 1 }, parameters: { layout: 'fullscreen' } });

export const FirstQuestion = meta.story({ render: () => screenAt('/test/b2/1') });
