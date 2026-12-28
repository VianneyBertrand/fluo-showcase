import { fn } from 'storybook/test';
import preview from '../../.storybook/preview';
import { WordGrid } from './word-grid';

const words = [
  { word: 'afraid', status: 'unknown' },
  { word: 'awake', status: 'known' },
  { word: 'absence', status: 'learned' },
  { word: 'ability', status: 'pending' },
];

const meta = preview.meta({ title: 'Components/Word grid', component: WordGrid, args: { words, fresh: null, onTouch: fn(), onOpen: fn(), onHover: fn(), onLeave: fn() } });

/** A gap, a word known, one learned, one not answered. */
export const Statuses = meta.story();
