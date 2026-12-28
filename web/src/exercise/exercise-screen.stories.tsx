import preview from '../../.storybook/preview';
import { screenAt } from '@/fixtures/screen';
import { ExerciseScreen } from './exercise-screen';

const meta = preview.meta({ title: 'Screens/Exercise', component: ExerciseScreen, args: { list: 'nation', band: 1 }, parameters: { layout: 'fullscreen' } });

export const OnePage = meta.story({ render: () => screenAt('/exercice/nation/1') });
