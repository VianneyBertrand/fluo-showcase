import { fn } from 'storybook/test';
import preview from '../../.storybook/preview';
import { ExerciseHead } from './exercise-head';

const meta = preview.meta({
  title: 'Components/Exercise head',
  parameters: { layout: 'fullscreen' },
  component: ExerciseHead,
  decorators: [
    (Story) => (
      // The line under the head runs to the edges of the screen: the frame of the app clips it there.
      <div className="overflow-x-clip px-4 pt-5.5 sm:px-8 sm:pt-9 lg:px-10">
        <Story />
      </div>
    ),
  ],
  args: { band: 3, subtitle: 'Nation', steps: Array.from({ length: 10 }, (_, index) => ({ index, done: index < 4, open: index === 4 })), onGo: fn() },
});

export const InProgress = meta.story();
