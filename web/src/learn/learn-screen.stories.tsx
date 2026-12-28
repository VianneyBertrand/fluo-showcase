import preview from '../../.storybook/preview';
import { screenAt } from '@/fixtures/screen';
import { LearnScreen } from './learn-screen';

const meta = preview.meta({ title: 'Screens/Learn', component: LearnScreen, args: { phrase: 'p0004' }, parameters: { layout: 'fullscreen' } });

export const Word = meta.story({ render: () => screenAt('/apprendre/nation/afraid') });
export const Phrase = meta.story({ render: () => screenAt('/apprendre/phrase/p0004') });
