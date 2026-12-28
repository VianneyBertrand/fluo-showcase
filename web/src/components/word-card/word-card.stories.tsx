import { fn } from 'storybook/test';
import preview from '../../../.storybook/preview';
import { t } from '../../../../lib/i18n.js';
import { abolish, absence, afraid, awake, bereave } from '@/fixtures/words';
import { Button, buttonVariants } from '../ui/button';
import { WordCard } from './word-card';

const meta = preview.meta({
  title: 'Components/Word card',
  component: WordCard,
  args: { details: afraid, onClose: fn(), onSay: fn(), onOpenSounds: fn() },
  decorators: [
    (Story) => (
      <div className="max-w-90">
        <Story />
      </div>
    ),
  ],
});

/** Opened from the Gaps screen. */
export const Gap = meta.story({
  render: (args) => (
    <WordCard {...args}>
      <Button variant="outline" size="sm">{t('Je le connais déjà')}</Button>
      <a href="#/apprendre" className={buttonVariants({ size: 'sm' })}>{t('Apprendre')}</a>
    </WordCard>
  ),
});

/** Several natures, irregular forms, and a synonym that is itself a gap. */
export const TwoNatures = meta.story({ args: { details: awake, statusOf: (word) => (word === 'awaken' ? 'unknown' : null) } });

/** Two lines of the same nature: two nouns. */
export const SameNatureTwice = meta.story({ args: { details: absence } });

export const MostlyWritten = meta.story({ args: { details: abolish } });

/** A word without nature lines: the senses of the dictionary. */
export const FromTheDictionary = meta.story({ args: { details: bereave } });

export const Loading = meta.story({ args: { loading: true } });

export const NotTranslated = meta.story({ args: { details: { word: afraid.word } } });
