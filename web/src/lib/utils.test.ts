import { expect, test } from 'vitest';
import theme from '../theme.css?raw';
import { cn } from './utils';

const namesOf = (prefix: string) => [...theme.matchAll(new RegExp(`^\\s*--${prefix}-([a-z]+(?:-[a-z]+)*):`, 'gm'))].map(([, name]) => name);

test('a colour or a font never removes a text size or a weight of the theme', () => {
  const sizes = namesOf('text');
  const weights = namesOf('font-weight');
  expect(sizes).toContain('title');
  expect(weights).toContain('title');
  for (const size of sizes) expect(cn(`text-${size}`, 'text-muted')).toBe(`text-${size} text-muted`);
  for (const weight of weights) expect(cn(`font-${weight}`, 'font-sans')).toBe(`font-${weight} font-sans`);
  for (const radius of namesOf('radius')) expect(cn('rounded-full', `rounded-${radius}`)).toBe(`rounded-${radius}`);
  for (const shadow of namesOf('shadow')) expect(cn(`shadow-${shadow}`, 'shadow-none')).toBe('shadow-none');
});

test('of two sizes or two colours, the last one wins', () => {
  expect(cn('text-title', 'text-body')).toBe('text-body');
  expect(cn('text-ink', 'text-muted')).toBe('text-muted');
});
