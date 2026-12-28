import { act, fireEvent, render, screen, within } from '@testing-library/react';
import { MemoryRouter } from 'react-router';
import { expect, test, vi } from 'vitest';
import { EN } from '../../lib/i18n-en.js';
import { gapsData } from './fixtures/app';
import { setUpBrowser } from './fixtures/browser';
import { screenAt } from './fixtures/screen';

setUpBrowser();

const open = (address: string, data = gapsData()) => render(screenAt(address, data));
const heading = () => screen.getByRole('heading', { level: 1 }).textContent;

test('the head says what is left to review and what was learned since', () => {
  open('/lacunes');
  expect(heading()).toBe('3 to review.1 learned since.');
  expect(screen.getAllByRole('link', { name: 'Learn' })[0]?.getAttribute('href')).toBe('#/apprendre/nation/afraid');
});

test('a word said known in its card goes to the Learned tab, and can be sent back', async () => {
  open('/lacunes');
  fireEvent.click(screen.getByRole('button', { name: 'afraid' }));
  fireEvent.click(screen.getByRole('button', { name: 'I already know it' }));
  expect(screen.queryByRole('dialog')).toBeNull();
  expect(screen.queryByRole('button', { name: 'afraid' })).toBeNull();
  expect(heading()).toBe('2 to review.2 learned since.');

  fireEvent.click(screen.getByRole('link', { name: /^Learned/ }));
  expect(screen.getByRole('button', { name: 'afraid' })).toBeTruthy();
  fireEvent.click(screen.getAllByRole('button', { name: 'Back to review' })[0] as HTMLElement);
  expect(heading()).toBe('3 to review.1 learned since.');
});

test('home says where the reader stands, and every screen is reached from it', () => {
  open('/');
  expect(heading()).toBe('Dashboard');
  expect(screen.getByRole('link', { name: 'Words' }).getAttribute('href')).toBe('#/mots');
  expect(screen.getByRole('link', { name: 'Pronunciation' }).getAttribute('href')).toBe('#/prononciation');
});

test('a visitor with answers is told where they are, never over an exercise, until they close it', () => {
  const told = () => screen.queryByText('Your answers are only on this device.');
  const visitor = () => gapsData({ mode: 'visitor' });
  for (const [address, data, expected] of [
    ['/', visitor(), true],
    ['/lacunes', visitor(), true],
    ['/exercice/nation/2', visitor(), false],
    ['/', gapsData({ mode: 'account' }), false],
    ['/', gapsData(), false], // the demo
  ] as const) {
    const { unmount } = open(address, data);
    expect(Boolean(told()), address).toBe(expected);
    unmount();
  }

  const { unmount } = open('/', visitor());
  expect(screen.getByRole('link', { name: 'Create an account' }).getAttribute('href')).toBe('#/connexion');
  fireEvent.click(screen.getByRole('button', { name: 'Close' }));
  expect(told()).toBeNull();
  unmount();
  open('/lacunes', visitor());
  expect(told()).toBeNull();
});

test('Mots unfolds the words of one band at a time', () => {
  open('/mots');
  const detail = screen.getByRole('button', { name: 'Details of band 3k' });
  fireEvent.click(detail);
  expect(detail.getAttribute('aria-expanded')).toBe('true');
  fireEvent.click(detail);
  expect(detail.getAttribute('aria-expanded')).toBe('false');
});

test('on a validated page, a touch changes the answer', () => {
  open('/exercice/nation/2');
  // Band 2 of the fixture: « awake », highlighted before. Touched twice, it is highlighted again.
  const first = screen.getByRole('button', { name: 'awake' });
  fireEvent.click(first);
  expect(first.getAttribute('aria-pressed')).toBe('false');
  fireEvent.click(first);
  expect(first.getAttribute('aria-pressed')).toBe('true');
  expect(screen.getByRole('link', { name: 'Back to words' })).toBeTruthy();
});

test('a page of phrases is validated: the phrase touched is a gap, the others are known', () => {
  open('/phrases/situation/meeting');
  const phrase = screen.getByRole('button', { name: /Yeah, exactly\./ });
  fireEvent.click(phrase);
  expect(phrase.getAttribute('aria-pressed')).toBe('true');
  expect(screen.getByText('Oui, exactement.')).toBeTruthy();
  fireEvent.click(screen.getByRole('button', { name: 'Done with this page' }));
  expect(screen.getByRole('link', { name: 'Back to phrases' })).toBeTruthy();
});

test('a word is learned at the end of its tunnel, and only then', async () => {
  open('/apprendre/nation/afraid');
  fireEvent.click(await screen.findByRole('button', { name: 'Take the test' }));
  // Every step is answered right, with the keyboard for the choices.
  for (let i = 0; i < 20 && !screen.queryByRole('button', { name: "I've learned it" }); i++) {
    const field = screen.queryByRole('textbox');
    if (field) {
      fireEvent.change(field, { target: { value: 'afraid' } });
      fireEvent.submit(field.closest('form') as HTMLFormElement);
    } else if (document.querySelector('button[data-state="open"]')) fireEvent.keyDown(document.body, { key: '1' });
    fireEvent.keyDown(document.body, { key: 'Enter' });
  }
  fireEvent.click(screen.getByRole('button', { name: "I've learned it" }));
  expect(heading()).toBe('Learned.');
});

test('a tunnel on a word never highlighted opens the gaps', () => {
  open('/apprendre/nation/the');
  expect(heading()).toBe('3 to review.1 learned since.');
});

test('a set of a test is answered with the keyboard and picked up where it was left', async () => {
  open('/test/b2/1');
  await screen.findByText(/^Question 1 of \d+$/, { selector: 'span' });
  await act(async () => {}); // the keyboard listens once the screen is painted
  fireEvent.keyDown(document.body, { key: '1' });
  expect(screen.getAllByRole('status')[0]?.textContent).toMatch(/Correct\.|Not quite\./);
  fireEvent.keyDown(document.body, { key: 'Enter' });
  expect(screen.getByText(/^Question 2 of \d+$/, { selector: 'span' })).toBeTruthy();
});

test('a pronunciation is taken apart, sound by sound', async () => {
  open('/prononciation');
  expect((await screen.findByRole('region', { name: 'Le mot ferry son par son' })).textContent).toContain('ferry');
});

test('a tunnel whose cards did not come says so: the word is not taken for one without an exercise', async () => {
  vi.resetModules();
  vi.stubGlobal('fetch', async () => new Response('', { status: 503 }));
  const { AppRoutes: Fresh } = await import('./app');
  const { FluoProvider: Provider } = await import('./data/fluo');
  render(
    <Provider data={gapsData()}>
      <MemoryRouter initialEntries={['/apprendre/nation/afraid']}>
        <Fresh />
      </MemoryRouter>
    </Provider>,
  );
  expect(await screen.findByRole('button', { name: /Try again|Réessayer/ })).toBeTruthy();
  expect(screen.queryByRole('button', { name: /learned it|appris/ })).toBeNull();
});

// Several megabytes: asked for with the first card, a phone would wait for them after its first touch.
test('the dictionaries of the cards are fetched as the app opens, before any card', async () => {
  vi.resetModules();
  const fetched = vi.fn<typeof fetch>(async (url) => (url === '/api/me' ? new Response('', { status: 401 }) : new Response('[]')));
  vi.stubGlobal('fetch', fetched);
  const { App } = await import('./app');
  render(<App />);
  await screen.findByRole('heading', { level: 1 });
  expect(fetched.mock.calls.map(([url]) => url)).toContain('/data/translations.json');
});

test('an address that does not exist opens home', () => {
  open('/nowhere');
  expect(heading()).toBe('Dashboard');
});

test('asking for a link keeps the address when it is refused, then says to look in the mailbox', async () => {
  let status = 400;
  vi.stubGlobal('fetch', async () => new Response('{}', { status }));
  open('/connexion', gapsData({ mode: 'visitor' }));
  expect(heading()).toBe('Sign in');
  expect(screen.queryByRole('navigation')).toBeNull();
  const field = screen.getByRole<HTMLInputElement>('textbox', { name: 'E-mail address' });
  expect(document.activeElement).toBe(field);
  fireEvent.change(field, { target: { value: 'ada@example' } });
  fireEvent.click(screen.getByRole('button', { name: 'Get a link' }));
  expect(await screen.findByText(/look valid|valid/)).toBeTruthy();
  expect(field.value).toBe('ada@example');
  status = 202;
  fireEvent.click(screen.getByRole('button', { name: 'Get a link' }));
  expect(await screen.findByText(/Check your inbox/)).toBeTruthy();
  expect(screen.queryByRole('textbox')).toBeNull();
});

test('opening the link of the e-mail uses nothing: only the button does', async () => {
  const fetched = vi.fn<typeof fetch>(async () => new Response(null, { status: 401 }));
  vi.stubGlobal('fetch', fetched);
  open('/connexion/abc', gapsData({ mode: 'visitor' }));
  await act(async () => {});
  const used = () => fetched.mock.calls.some(([url]) => url === '/api/auth/session');
  expect(used()).toBe(false);
  fireEvent.click(screen.getByRole('button', { name: 'Sign in' }));
  expect((await screen.findByRole('link', { name: 'Get another link' })).getAttribute('href')).toBe('#/connexion');
  expect(used()).toBe(true);
});

test('an account is deleted only once confirmed', () => {
  const fetched = vi.fn<typeof fetch>(async () => new Response(null, { status: 500 }));
  vi.stubGlobal('fetch', fetched);
  vi.stubGlobal('confirm', () => false);
  open('/lacunes', gapsData({ mode: 'account' }));
  expect(screen.getByText('ada@example.com')).toBeTruthy();
  fireEvent.click(screen.getByText('Delete my account'));
  expect(fetched.mock.calls.some(([, init]) => init?.method === 'DELETE')).toBe(false);
});

// Decision of 27/11/2026: what was learned since is a tab of its own, beside what is left to review.
test('the two tabs of the gaps: one address each, the open one marked, the figures of the head', () => {
  open('/lacunes/appris');
  const tabs = within(screen.getByRole('main')).getAllByRole('link').slice(0, 2);
  expect(tabs.map((tab) => [tab.getAttribute('href'), tab.textContent, tab.getAttribute('aria-current')])).toEqual([
    ['/lacunes', 'To review3', null],
    ['/lacunes/appris', 'Learned1', 'page'],
  ]);
});

test('the arrows of an exercise stop at its first and last page', () => {
  open('/exercice/nation/1');
  const arrow = (name: string) => screen.getByRole<HTMLButtonElement>('button', { name }).disabled;
  const pages = within(screen.getByRole('navigation', { name: 'Pages of the band' })).getAllByRole('button', { name: /^Page \d+/ });
  fireEvent.click(pages[0] as HTMLElement);
  expect(arrow('Previous page')).toBe(true);
  fireEvent.click(pages.at(-1) as HTMLElement);
  expect(arrow('Next page')).toBe(true);
});

// The French a learner reads (the meaning of a word, of a phrase) stays French; the French of the interface does not show.
test.each(['/', '/mots', '/exercice/nation/2', '/lacunes', '/lacunes/appris', '/phrases', '/phrases/situation/meeting', '/apprendre/nation/afraid', '/apprendre/phrase/p0004', '/test/b2', '/test/b2/1', '/connexion'])(
  'an English screen shows no French text of the interface: %s',
  async (address) => {
    const french = Object.entries(EN as Record<string, string>)
      .filter(([fr, en]) => fr !== en && fr.replace(/\{\w+\}/g, '').trim().length > 7 && !/[{<]/.test(fr))
      .map(([fr]) => fr);
    open(address);
    await screen.findByRole('heading', { level: 1 });
    const text = document.body.textContent ?? '';
    expect(french.filter((fr) => text.includes(fr))).toEqual([]);
  },
);
