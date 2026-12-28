import preview from '../../../.storybook/preview';
import { StepMarks } from './step-marks';

const meta = preview.meta({ title: 'Components/Step marks', component: StepMarks, args: { total: 6, index: 2, label: 'Étape 3 sur 6' } });

export const Default = meta.story({});
