import { cleanup, render, screen, within } from '@testing-library/react';
import { afterEach, beforeEach, expect, test, vi } from 'vitest';
import { setLang } from '../../../lib/i18n.js';
import { absence, afraid, awake, bereave } from '@/fixtures/words';
import { ordinal } from '@/lib/ordinal';
import { AnswerChoices } from './answer-choices';
import { WordCard } from './word-card/word-card';

beforeEach(() => void setLang('en'));
afterEach(() => {
  cleanup();
  setLang('fr');
});

const actions = () => ({ onClose: vi.fn(), onSay: vi.fn(), onOpenSounds: vi.fn() });

test('an open question gives the place of the choice taken', () => {
  const onChoose = vi.fn();
  render(<AnswerChoices options={['a', 'b', 'c']} answer={1} chosen={null} onChoose={onChoose} />);
  screen.getByRole('button', { name: 'c' }).click();
  expect(onChoose).toHaveBeenCalledExactlyOnceWith(2);
});

test('once answered, the right choice shows and nothing can be chosen any more', () => {
  const onChoose = vi.fn();
  render(<AnswerChoices options={['a', 'b', 'c']} answer={1} chosen={2} onChoose={onChoose} />);
  expect(screen.getAllByRole('button').map((button) => button.dataset.state)).toEqual(['off', 'right', 'wrong']);
  for (const button of screen.getAllByRole('button')) button.click();
  expect(onChoose).not.toHaveBeenCalled();
});

test('the card says the word, its senses and its sentences', () => {
  const on = actions();
  render(<WordCard details={afraid} {...on} />);
  const card = screen.getByRole('region', { name: 'Card for the word afraid' });
  expect(card.textContent).toContain('effrayé, qui a peur');
  // One label per sense, not one per sentence (19/12/2026).
  expect(within(card).getAllByText('avoir peur')).toHaveLength(1);
  within(card).getByRole('button', { name: 'Listen to afraid' }).click();
  expect(on.onSay).toHaveBeenCalledWith('afraid');
  within(card).getByRole('button', { name: 'Close the card' }).click();
  expect(on.onClose).toHaveBeenCalledOnce();
});

test('without an English voice, no button promises a sound', () => {
  render(<WordCard details={afraid} {...actions()} onSay={undefined} />);
  expect(screen.queryByRole('button', { name: /Listen/ })).toBeNull();
});

test('a synonym that is a gap is highlighted, and comes after the known ones', () => {
  render(<WordCard details={awake} {...actions()} statusOf={(word) => (word === 'wake' ? 'unknown' : null)} />);
  expect(screen.getByText('wake').tagName).toBe('MARK');
  expect(document.body.textContent).toContain('awaken, rouse, wake');
});

test('a word without nature lines shows the senses of the dictionary and its irregular forms', () => {
  render(<WordCard details={bereave} {...actions()} />);
  expect(screen.getByRole('region').textContent).toMatch(/arracher.*Past: bereft, bereaved · participle: bereft/);
});

// Decision of 21/10/2026: the common sense leads; the rarer ones follow together on one line.
test('the senses come first, the rarer ones on one line, then the synonyms, then the sentences', () => {
  const senses = [{ fr: 'saisir, agripper', sense: 'to grip' }, { fr: 'comprendre' }, { fr: 'atteindre' }];
  const examples = [
    { en: 'He grasped the rope.', fr: 'Il attrapa la corde.', at: [3, 10], source: 'claude' },
    { en: 'She grasped it.', fr: 'Elle le saisit.', at: [4, 11], source: 'tatoeba #1' },
  ];
  render(<WordCard details={{ word: 'grasp', written: true, senses, synonyms: { syn: ['grip'], other: [{ fr: 'comprendre', syn: ['comprehend'] }] }, examples }} {...actions()} />);
  const text = screen.getByRole('region').textContent ?? '';
  expect(text).toMatch(/Mostly written.*saisir, agripper to grip.*Also: comprendre · atteindre.*Synonyms.*grip.*comprendre.*comprehend.*He grasped the rope\./);
  expect(screen.getAllByText('grasped').map((word) => word.tagName)).toEqual(['STRONG', 'STRONG']);
  // Every translation shows at once, and only a sentence written by Claude says so (15/11/2026).
  expect(text).toContain('Elle le saisit.');
  expect(screen.getAllByText('Sentence written by Claude')).toHaveLength(1);
});

test('a word without a card still opens, with the link to the dictionary', () => {
  render(<WordCard details={{ word: 'zzz' }} {...actions()} />);
  expect(screen.getByRole('link').getAttribute('href')).toBe('https://dictionary.cambridge.org/dictionary/english-french/zzz');
  expect(screen.getByRole('region').textContent).toContain('No translation');
});

test('the card that changes word keeps nothing of the one before, and starts at its top', () => {
  const errors = vi.spyOn(console, 'error');
  const { rerender } = render(<WordCard details={absence} {...actions()} />);
  const scrolled = () => screen.getByRole('region').querySelector('.overflow-y-auto');
  const before = scrolled();
  rerender(<WordCard details={awake} {...actions()} />);
  expect(document.body.textContent).not.toContain('manque');
  expect(scrolled()).not.toBe(before);
  expect(errors).not.toHaveBeenCalled();
});

test('the French and the English sense are two words, not one glued', () => {
  render(<WordCard details={afraid} {...actions()} />);
  expect(screen.getByRole('region').textContent).toContain('qui a peur feeling fear');
});

test('a rank is written as each language writes it', () => {
  expect([1, 2, 3, 4, 11, 12, 13, 21, 102, 113].map((n) => ordinal(n, 'en'))).toEqual(['1st', '2nd', '3rd', '4th', '11th', '12th', '13th', '21st', '102nd', '113th']);
  expect(ordinal(374, 'fr')).toBe('374e');
});
