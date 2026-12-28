import preview from '../../.storybook/preview';
import { QUESTION, levelData } from '@/fixtures/levels';
import { Explain } from './explain';

const meta = preview.meta({ title: 'Tests/Explanation', component: Explain, args: { question: QUESTION, data: levelData } });

export const Default = meta.story({});
