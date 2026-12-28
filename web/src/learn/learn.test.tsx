import { cleanup, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, expect, test, vi } from 'vitest';
import { setLang } from '../../../lib/i18n.js';
import { wordStep } from '@/fixtures/learn';
import { afraid } from '@/fixtures/words';
import { LearnDone, LearnEmpty, LearnVerdict } from './learn-end';
import type { Answered, Step } from './types';
import { WordStep } from './word-step';

beforeEach(() => void setLang('en'));
afterEach(() => {
  cleanup();
  setLang('fr');
});

const show = (kind: Step['kind'], answered: Answered | null = null) =>
  render(<WordStep step={wordStep(kind)} answered={answered} details={afraid} onAnswer={vi.fn()} onSay={vi.fn()} formId="f" />);
const hole = () => screen.queryByText('missing word');

// Decision of 26/11/2026: a step never shows its answer before it is answered.
test.each(['type', 'listen'] as const)('a word to write is never shown before the answer, nor in the name of a button (%s)', (kind) => {
  const { container } = show(kind);
  expect(container.textContent).not.toMatch(/afraid/i);
  for (const button of screen.queryAllByRole('button')) expect(button.getAttribute('aria-label')).not.toMatch(/afraid/i);
  cleanup();
  show(kind, { value: 'afraid', correct: true });
  expect(screen.getByRole('status').textContent).toContain('afraid');
  expect(screen.queryByRole('textbox')).toBeNull();
});

test('a sentence keeps its hole until the answer, then shows the form the word took there', () => {
  show('pick');
  expect(hole()).not.toBeNull();
  expect(screen.getByText("J'ai peur des araignées.")).toBeTruthy();
  cleanup();
  show('pick', { value: 0, correct: true });
  expect(hole()).toBeNull();
  expect(screen.getByText('afraid', { selector: 'mark' })).toBeTruthy();
});

test('a wrong answer says the right one, and that the step comes back; a right one does not', () => {
  show('meaning', { value: 1, correct: false });
  expect(screen.getByRole('status').textContent).toMatch(/Not quite\..*afraid.*qui a peur.*come back/);
  cleanup();
  show('meaning', { value: 0, correct: true });
  expect(screen.getByRole('status').textContent).not.toContain('come back');
});

// Decision of 26/11/2026: at the end of a round the reader decides; both choices are always there, and the first one
// follows the round.
test.each([
  [0, ["I've learned it", 'One more exercise']],
  [2, ['One more exercise', "I've learned it"]],
])('the end of a round with %i mistakes offers both choices, the one it suggests first', (mistakes, choices) => {
  render(<LearnVerdict mistakes={mistakes} phrase={false} subject="afraid" onLearned={vi.fn()} onAgain={vi.fn()} />);
  expect(screen.getAllByRole('button').map((button) => button.textContent)).toEqual(choices);
});

test('once learned: the gaps left and the next word; after the last gap, only the way back', () => {
  render(<LearnDone english="afraid" phrase={false} left={162} next={{ english: 'odd', href: '#/apprendre/nation/odd' }} />);
  expect(document.body.textContent).toContain('162');
  expect(screen.getAllByRole('link').map((link) => link.getAttribute('href'))).toEqual(['#/lacunes', '#/apprendre/nation/odd', '#/lacunes']);
  cleanup();
  render(<LearnDone english="afraid" phrase={false} left={0} next={null} />);
  expect(screen.getAllByRole('link').map((link) => link.getAttribute('href'))).toEqual(['#/lacunes', '#/lacunes']);
});

test('a word with nothing to be tested on can still be said learned', () => {
  const onLearned = vi.fn();
  render(<LearnEmpty word="zzz" onLearned={onLearned} />);
  screen.getByRole('button', { name: "I've learned it" }).click();
  expect(onLearned).toHaveBeenCalledOnce();
});
