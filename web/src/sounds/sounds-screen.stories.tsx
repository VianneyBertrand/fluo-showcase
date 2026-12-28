import preview from '../../.storybook/preview';
import { screenAt } from '@/fixtures/screen';
import { SoundsScreen } from './sounds-screen';

const meta = preview.meta({ title: 'Screens/Pronunciation', component: SoundsScreen, parameters: { layout: 'fullscreen' } });

export const Lesson = meta.story({ render: () => screenAt('/prononciation') });
