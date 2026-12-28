import preview from '../../.storybook/preview';
import { screenAt } from '@/fixtures/screen';
import { ListScreen } from './list-screen';

const meta = preview.meta({ title: 'Screens/Phrase list', component: ListScreen, args: { kind: 'situation', id: 'meeting' }, parameters: { layout: 'fullscreen' } });

export const Meeting = meta.story({ render: () => screenAt('/phrases/situation/meeting') });
