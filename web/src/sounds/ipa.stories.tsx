import preview from '../../.storybook/preview';
import { marksOf } from '../../../lib/ipa.js';
import { Ipa } from './ipa';

const meta = preview.meta({ title: 'Sounds/Pronunciation with a sound marked', component: Ipa, args: { marks: marksOf('/ˈfɛri/', 'ɛ') as { text: string; marked: boolean }[] } });

export const Default = meta.story({});
