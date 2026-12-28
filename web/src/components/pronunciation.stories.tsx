import { fn } from 'storybook/test';
import preview from '../../.storybook/preview';
import { Pronunciation } from './pronunciation';

const meta = preview.meta({ title: 'Components/Pronunciation', component: Pronunciation, args: { word: 'afraid', ipa: '/əˈfreɪd/', onSay: fn(), onOpenSounds: fn() } });

export const Default = meta.story({});
