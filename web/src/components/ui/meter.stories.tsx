import preview from '../../../.storybook/preview';
import { Meter } from './meter';

const meta = preview.meta({ title: 'Components/Meter', component: Meter, args: { value: 0.24, className: 'w-40' } });

export const Default = meta.story();
