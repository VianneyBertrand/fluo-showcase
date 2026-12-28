import { fn } from 'storybook/test';
import preview from '../../.storybook/preview';
import { t } from '../../../lib/i18n.js';
import { gapsData } from '@/fixtures/app';
import { GapBand } from './gap-band';
import { PhraseRow, WordRow } from './gap-rows';

const { library } = gapsData();
const phrase = library.phrases[0];

const meta = preview.meta({ title: 'Components/Gap rows', component: WordRow, args: { word: 'afraid', onOpen: fn(), href: '#/apprendre' } });

export const ToReview = meta.story({
  render: () => (
    <GapBand name={<h2 className="text-title font-semibold">1k</h2>} count={t('{n} appris depuis', { n: '2' })}>
      <ul>
        <WordRow word="afraid" rank="312e" onOpen={fn()} href="#/apprendre" />
        <WordRow word="awake" onOpen={fn()} onForget={fn()} />
      </ul>
    </GapBand>
  ),
});

/** With the button that says it, and without when the browser cannot speak. */
export const Phrases = meta.story({
  render: () => (
    <ul>
      {phrase && (
        <>
          <PhraseRow phrase={phrase} library={library} onSay={fn()} href="#/apprendre" />
          <PhraseRow phrase={phrase} library={library} onForget={fn()} />
        </>
      )}
    </ul>
  ),
});
