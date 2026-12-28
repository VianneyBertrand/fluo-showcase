import { fn } from 'storybook/test';
import preview from '../../.storybook/preview';
import { SayButton } from './say-button';

const meta = preview.meta({ title: 'Components/Say button', component: SayButton, args: { text: 'afraid', onSay: fn() } });

export const Default = meta.story();
