import preview from '../../.storybook/preview';
import { ReviewWords } from './review-words';

const meta = preview.meta({ title: 'Components/Review words', component: ReviewWords, args: { words: ['afraid', 'awake'], list: 'nation' } });

export const Default = meta.story();
