import { fn } from 'storybook/test';
import preview from '../../.storybook/preview';
import { exercise, levelData } from '@/fixtures/levels';
import { LevelQuestion } from './level-question';

const run = { exerciseId: exercise.id, index: 0, picks: [] };
const meta = preview.meta({ title: 'Tests/Question', component: LevelQuestion, args: { exercise, run, data: levelData, onAnswer: fn(), onNext: fn() } });

export const Open = meta.story({});
export const Missed = meta.story({ args: { run: { ...run, picks: [2] } } });
