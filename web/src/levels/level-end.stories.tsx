import { fn } from 'storybook/test';
import preview from '../../.storybook/preview';
import { exercise, levelData } from '@/fixtures/levels';
import { LevelEnd } from './level-end';

const meta = preview.meta({
  title: 'Tests/Result',
  component: LevelEnd,
  args: {
    exercise,
    run: { exerciseId: exercise.id, index: 1, picks: [2] },
    result: { score: 0, total: 1, at: '2026-12-27T09:00:00.000Z', missed: ['past-1'] },
    next: null,
    data: levelData,
    onAgain: fn(),
  },
});

export const WithMistakes = meta.story({});
