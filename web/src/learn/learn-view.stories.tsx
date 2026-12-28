import { fn } from 'storybook/test';
import preview from '../../.storybook/preview';
import { wordStep } from '@/fixtures/learn';
import { LearnView } from './learn-view';

const tunnel = { subject: 'afraid', round: 1, steps: [wordStep('read'), wordStep('meaning'), wordStep('type')], index: 0, answered: null, mistakes: 0, done: false };
const meta = preview.meta({ title: 'Learn/Frame of a step', component: LearnView, args: { tunnel, picked: [], onAnswer: fn(), onNext: fn(), children: <p>…</p> } });

export const Reading = meta.story({});
export const Typing = meta.story({ args: { tunnel: { ...tunnel, index: 2 } } });
