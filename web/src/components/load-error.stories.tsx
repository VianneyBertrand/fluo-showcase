import { fn } from 'storybook/test';
import preview from '../../.storybook/preview';
import { LoadError } from './load-error';

const meta = preview.meta({ title: 'Components/Loading error', component: LoadError, args: { onRetry: fn() } });

export const Default = meta.story({});
