import { cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { expect, test } from 'vitest';
import { listOrder } from '../../../lib/phrases.js';
import { setLang } from '../../../lib/i18n.js';
import { emptySheet, pagesOf, setStatus, validatePage, withPhraseSheet } from '../../../lib/vocab.js';
import { LIB } from '../../../test/fixtures/phrases.js';
import type { Library, Progress, Sheet } from '@/data/types';
import { gapsData } from '@/fixtures/app';
import { setUpBrowser } from '@/fixtures/browser';
import { screenAt } from '@/fixtures/screen';

setUpBrowser();

const NOW = '2026-12-27T09:00:00.000Z';
const answers = (statuses: Record<string, string>) => Object.entries(statuses).reduce<Sheet>((sheet, [id, status]) => setStatus(sheet, id, status, NOW) as Sheet, emptySheet() as Sheet);

/** The app on the small library of test/fixtures/phrases.js, or another one, in French: the language of its labels. */
function open(address: string, sheet = answers({}), library: unknown = LIB) {
  const data = gapsData();
  setLang('fr');
  render(screenAt(address, { ...data, library: library as Library, progress: withPhraseSheet(data.progress, sheet) as Progress }));
}
const main = () => within(screen.getByRole('main'));
const text = () => screen.getByRole('main').textContent ?? '';
/** The row of a list, found by its link. */
const row = (name: RegExp) => main().getByRole('link', { name }).closest('li') as HTMLElement;
const touch = (en: string) => fireEvent.click(main().getByRole('button', { name: new RegExp(en) }));

test('the library has one link per list, which says how far its reading went and its way in', () => {
  open('/phrases', answers({ p1: 'known', p2: 'unknown' }));
  expect(main().getByRole('heading', { level: 1 }).textContent).toBe('2 phrases lues.1 surlignée.');
  expect(main().getAllByRole('listitem').map((item) => within(item).getByRole('link').getAttribute('aria-label'))).toEqual([
    'In a meeting : 2 lues sur 3, 1 lacune. Commencer',
    'In a user test : 1 lue sur 1, 1 lacune. Revoir',
    'React : 2 lues sur 3, 1 lacune. Voir les 2 intentions',
    "Ask : 2 phrases, pas encore lue. Voir l'intention",
    'Les tournures : 2 lues sur 4, 1 lacune. Voir les 2 tournures',
  ]);
});

test('a list read without a gap says so, and counts the phrases learned since', () => {
  open('/phrases', answers({ p1: 'known', p2: 'learned', p3: 'learned' }));
  expect(row(/^In a meeting/).textContent).toMatch(/aucune lacune2 apprises depuis3 lues sur 3/);
  expect(row(/^In a user test/).textContent).toContain('1 apprise depuis');
});

// The sentence never promises a sorting the page does not offer.
test('the library says three ways when there are frames, two when there are none', () => {
  open('/phrases');
  expect(text()).toContain('rangées de trois façons');
  cleanup();
  open('/phrases', answers({}), { ...LIB, frames: [] });
  expect(text()).toContain('rangées de deux façons');
  expect(text()).not.toMatch(/tournure/i);
});

test('an empty library says there is no phrase yet', () => {
  open('/phrases', answers({}), { ...LIB, phrases: [] });
  expect(text()).toContain("Aucune phrase pour l'instant.");
});

// Decision of 27/11/2026: a phrase read in another list is read here too, so « Continuer » is only said of a list one of
// whose pages was validated.
test('a list is started until one of its pages is validated, then continued, then reviewed', () => {
  const phrases = Array.from({ length: 250 }, (_, i) => ({ ...LIB.phrases[0], id: `q${i}`, en: `Phrase ${i}.`, rank: i + 1, actRank: i + 1, in: [{ situation: 'meeting', rank: i + 1 }] }));
  const library = { ...LIB, frames: [], phrases };
  const pages = pagesOf(listOrder(library, 'situation', 'meeting')) as string[][];
  const way = (sheet: Sheet) => {
    open('/phrases', sheet, library);
    const name = main().getByRole('link', { name: /^In a meeting/ }).getAttribute('aria-label') ?? '';
    cleanup();
    return name.slice(name.lastIndexOf('. ') + 2);
  };
  const validated = (count: number) => pages.slice(0, count).reduce<Sheet>((sheet, page) => validatePage(sheet, page, [], NOW) as Sheet, answers({}));
  expect(pages.length).toBeGreaterThan(1);
  expect(way(answers({ q1: 'known' }))).toBe('Commencer');
  expect(way(validated(1))).toBe(`Continuer, page 2 sur ${pages.length}`);
  expect(way(validated(pages.length))).toBe('Revoir');
});

test('a phrase shows its French once touched, the one of its situation; its act shows the default', () => {
  open('/phrases/situation/meeting');
  expect(text()).not.toMatch(/répéter/);
  touch('Could you say that again');
  expect(text()).toContain('Tu peux répéter ?');
  expect(text()).toMatch(/Clarify.*soutenu/);
  cleanup();
  open('/phrases/intention/clarify');
  touch('Could you say that again');
  expect(text()).toContain('Pouvez-vous répéter ?');
  // The act is the title: its tag would only repeat it.
  expect(main().getAllByText('Clarify')).toHaveLength(1);
});

test('who speaks is said only where the list says so', () => {
  open('/phrases/situation/user-test');
  touch('I see it differently');
  expect(text()).toContain('tu entends');
  cleanup();
  open('/phrases/situation/meeting');
  touch('I see it differently');
  expect(text()).not.toMatch(/tu entends|tu dis/);
});

test('a touched phrase links to its frame, outside its button, and not in the list of that frame', () => {
  open('/phrases/situation/meeting');
  touch('That works for me');
  const link = main().getByRole('link', { name: 'It sounds like …' });
  expect(link.getAttribute('href')).toBe('#/phrases/tournure/sounds-like');
  expect(link.closest('button')).toBeNull();
  cleanup();
  open('/phrases/tournure/sounds-like');
  touch('That works for me');
  expect(main().queryByRole('link', { name: 'It sounds like …' })).toBeNull();
});

test('a list says who wrote its phrases, and goes back one level up', () => {
  const back = () => main().getAllByRole('link')[0]?.getAttribute('href');
  open('/phrases/situation/meeting');
  expect(text()).toContain('ordre estimé · phrases rédigées par Claude, relues');
  expect(back()).toBe('#/phrases');
  cleanup();
  open('/phrases/intention/clarify');
  expect(back()).toBe('#/phrases/fonction/ask');
  cleanup();
  open('/phrases/tournure/sounds-like');
  expect(back()).toBe('#/phrases/tournures');
  expect(text()).toContain('On dirait que… · suivi de : une phrase ou un nom');
});

test('the phrases of a frame are numbered by their rank in it', () => {
  open('/phrases/tournure/sounds-like');
  expect(main().getAllByRole('button', { pressed: false }).map((button) => button.textContent)).toEqual(['1I see it differently.', '2That works for me.', '3Fair enough.']);
});

test('the foot of a list counts what is touched, then ends on the way back', () => {
  open('/phrases/intention/clarify');
  touch('Could you say that again');
  expect(text()).toMatch(/1 touchée ·\s1 connue/);
  fireEvent.click(main().getByRole('button', { name: 'Valider la page' }));
  expect(text()).toContain('Liste terminée');
  expect(main().getByRole('link', { name: 'Retour à : Ask' }).getAttribute('href')).toBe('#/phrases/fonction/ask');
});
