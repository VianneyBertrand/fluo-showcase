import { fn } from 'storybook/test';
import preview from '../../.storybook/preview';
import { Pager } from './pager';

const meta = preview.meta({ title: 'Components/Pager', component: Pager, args: { label: 'Pages', index: 0, total: 3, onGo: fn(), children: <span>page 1 / 3</span> } });

export const FirstPage = meta.story();
