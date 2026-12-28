import { fn } from 'storybook/test';
import preview from '../../.storybook/preview';
import { LearnDone, LearnEmpty, LearnVerdict, Subject } from './learn-end';

const meta = preview.meta({ title: 'Learn/End of a round', component: LearnDone, args: { english: 'afraid', phrase: false, left: 2, next: { english: 'awake', href: '#/apprendre/nation/awake' } } });

export const Learned = meta.story({});
export const Flawless = meta.story({ render: () => <LearnVerdict mistakes={0} phrase={false} subject={<Subject english="afraid" />} onLearned={fn()} onAgain={fn()} /> });
export const WithMistakes = meta.story({ render: () => <LearnVerdict mistakes={2} phrase subject={<Subject english="Yeah, exactly." phrase />} onLearned={fn()} onAgain={fn()} /> });
export const NothingToTest = meta.story({ render: () => <LearnEmpty word="afraid" onLearned={fn()} /> });
