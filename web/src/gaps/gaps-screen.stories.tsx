import preview from '../../.storybook/preview';
import { screenAt } from '@/fixtures/screen';
import { GapsScreen } from './gaps-screen';

const meta = preview.meta({ title: 'Screens/Gaps', component: GapsScreen, args: { tab: 'review' }, parameters: { layout: 'fullscreen' } });

/** The whole screen in its frame, on a few real words. */
export const ToReview = meta.story({ render: () => screenAt('/lacunes') });

export const Learned = meta.story({ render: () => screenAt('/lacunes/appris') });
