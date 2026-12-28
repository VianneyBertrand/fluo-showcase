import { fn } from 'storybook/test';
import preview from '../../.storybook/preview';
import { ListChoice } from './list-choice';

const meta = preview.meta({ title: 'Components/List choice', component: ListChoice, args: { value: 'nation', onChange: fn() } });

export const Default = meta.story();
