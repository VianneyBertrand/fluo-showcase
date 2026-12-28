import preview from '../../.storybook/preview';
import { screenAt } from '@/fixtures/screen';
import { WordsScreen } from './words-screen';

const meta = preview.meta({ title: 'Screens/Words', component: WordsScreen, parameters: { layout: 'fullscreen' } });

export const Default = meta.story({ render: () => screenAt('/mots') });
