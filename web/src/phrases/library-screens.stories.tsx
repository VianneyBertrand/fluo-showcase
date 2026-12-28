import preview from '../../.storybook/preview';
import { screenAt } from '@/fixtures/screen';
import { LibraryScreen } from './library-screens';

const meta = preview.meta({ title: 'Screens/Phrases', component: LibraryScreen, parameters: { layout: 'fullscreen' } });

export const Library = meta.story({ render: () => screenAt('/phrases') });

export const Family = meta.story({ render: () => screenAt('/phrases/fonction/attitude') });
