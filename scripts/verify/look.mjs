// Opens the screens of Fluo on a computer and on a phone, in English and in French, and in dark mode, saves a
// capture of each and reports what a reader would see broken. The screens are filled by the demo's made-up answers.
//
//   node scripts/verify/look.mjs [screen ...] | --all
import { chromium } from 'playwright';
import { mkdir, readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { demoProgress } from '../../lib/demo.js';
import { STATUS } from '../../lib/vocab.js';
import { startFluo, launchOptions, watch, PHONE, COMPUTER } from './server.mjs';
import { checkLetters } from './letters.mjs';

const root = fileURLToPath(new URL('../..', import.meta.url));
const out = join(process.env.VERIFY_OUT ?? '/tmp', 'captures');
const json = async (file) => JSON.parse(await readFile(join(root, 'data', file), 'utf8'));

const demo = demoProgress({ nation: await json('words.json'), subtitles: await json('subtitles-words.json') }, await json('phrases.json'));
const firstGap = (sheet) => Object.keys(sheet.words).find((key) => sheet.words[key].status === STATUS.UNKNOWN);

const toLearn = `/?demo#/apprendre/nation/${encodeURIComponent(firstGap(demo.lists.nation))}`;

// name → address. `open` acts on the screen before the capture. `tall`: capture the whole page even after `open`.
const SCREENS = {
  home: '/?demo#/',
  words: '/?demo#/mots',
  exercise: '/?demo#/exercice/nation/3',
  card: { path: '/?demo#/exercice/nation/2', open: openGridCard },
  gaps: '/?demo#/lacunes',
  'gap-card': { path: '/?demo#/lacunes', open: openGapCard },
  learned: '/?demo#/lacunes/appris',
  learn: toLearn,
  'learn-question': { path: toLearn, open: openQuestion },
  'learn-phrase': `/?demo#/apprendre/phrase/${firstGap(demo.phrases)}`,
  phrases: '/?demo#/phrases',
  situation: '/?demo#/phrases/situation/meeting',
  family: '/?demo#/phrases/fonction/information',
  intention: '/?demo#/phrases/intention/describe',
  frames: '/?demo#/phrases/tournures',
  frame: '/?demo#/phrases/tournure/i-think',
  sounds: '/?demo#/prononciation',
  tests: '/?demo#/test/b2',
  'tests-c1': '/?demo#/test/c1',
  'test-set': '/?demo#/test/b2/1',
  'test-end': { path: '/?demo#/test/b2/1', open: finishTest, tall: true }, // after test-set, which it finishes
  visitor: '/#/',
  login: '/#/connexion',
  'login-link': '/#/connexion/verify',
  privacy: { path: '/privacy.html', bilingual: true },
};

async function openGapCard(page) {
  await page.locator('[data-detail]').first().click();
  await page.locator('dialog[open] [data-card-scroll] a').waitFor();
}

async function openGridCard(page) {
  await page.locator('[data-word][aria-pressed="false"]').first().press('Shift+Enter');
  await page.locator('dialog[open] [data-card-scroll] a').waitFor();
}

async function openQuestion(page) {
  await page.getByRole('button', { name: /^(Take the test|Passer au test)$/ }).click();
  await page.locator('[data-state="open"]').first().waitFor();
}

// The same answer everywhere: some are wrong, and the end shows them with the right word highlighted.
async function finishTest(page) {
  const next = page.getByRole('button', { name: /^(Continue|Continuer|See the result|Voir le résultat)$/ });
  const option = page.locator('button[data-state="open"]').first();
  while (await option.or(next).count()) {
    if (await option.count()) await option.click();
    await next.click();
  }
  await page.locator('ol mark').first().waitFor();
}

const wanted = process.argv.slice(2);
const names = wanted.includes('--all') ? Object.keys(SCREENS) : wanted.length ? wanted : ['home'];
for (const name of names) if (!SCREENS[name]) throw new Error(`No screen named "${name}". Screens: ${Object.keys(SCREENS).join(' ')}`);

const VIEWS = [
  // The dark ones first: checking their letters makes them the longest.
  { name: 'computer-dark', lang: 'en', device: { ...COMPUTER, colorScheme: 'dark' } },
  { name: 'phone-dark', lang: 'en', device: { ...PHONE, colorScheme: 'dark' } },
  { name: 'computer-en', lang: 'en', device: COMPUTER },
  { name: 'computer-fr', lang: 'fr', device: COMPUTER },
  { name: 'phone-en', lang: 'en', device: PHONE },
  { name: 'phone-fr', lang: 'fr', device: PHONE },
];

/** Runs in the page: what is wrong on the screen shown. */
async function inspect({ lang, bilingual, width }) {
  await document.fonts.ready;
  const problems = [];
  // Never innerWidth: on a phone, Chrome widens it to fit a page that overflows, and the defect disappears.
  const overflow = document.documentElement.scrollWidth - width;
  if (overflow > 1) problems.push(`the page is ${overflow}px too wide`);
  if (!bilingual && document.documentElement.lang !== lang) problems.push(`lang is "${document.documentElement.lang}"`);
  const titles = [...document.querySelectorAll('h1')].filter((title) => title.offsetParent !== null).length;
  if (titles !== (bilingual ? 2 : 1)) problems.push(`${titles} main titles`);
  const leftover = document.body.innerText.match(/\{[a-z]+\}|\bundefined\b|\bNaN\b|\[object/);
  if (leftover) problems.push(`unfinished text: ${leftover[0]}`);
  return problems;
}

await mkdir(out, { recursive: true });
const fluo = await startFluo();
const browser = await chromium.launch(launchOptions);
const queue = [...VIEWS];
let failures = 0;
let highlighted = 0; // texts whose letters were checked

// One browser profile per view; each screen opens in its own tab.
async function walk({ name: view, lang, device }) {
  const context = await browser.newContext({ ...device, reducedMotion: 'reduce' });
  await context.addInitScript((value) => localStorage.setItem('vocab-lang', value), lang);
  for (const name of names) {
    const screen = typeof SCREENS[name] === 'string' ? { path: SCREENS[name] } : SCREENS[name];
    const page = await context.newPage();
    page.setDefaultTimeout(15000);
    const { problems } = watch(page, fluo.base, { mayCall: !screen.path.includes('?demo') });
    try {
      await page.goto(fluo.base + screen.path);
      await page.waitForSelector('h1');
      await page.evaluate(() => new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve))));
      await screen.open?.(page);
      problems.push(...(await page.evaluate(inspect, { ...screen, open: undefined, lang, width: device.viewport.width })));
      const fullPage = !screen.open || Boolean(screen.tall);
      await page.screenshot({ path: join(out, `${name}-${view}.png`), fullPage });
      if (device.colorScheme === 'dark') {
        const letters = await checkLetters(page, { fullPage, scale: device.deviceScaleFactor ?? 1 });
        problems.push(...letters.problems);
        highlighted += letters.looked;
        // On a computer the logo is highlighted on every screen of the app: seeing nothing means that the check is broken.
        if (!letters.looked && !device.isMobile && !screen.bilingual) problems.push('no highlighted text found: the letters were not checked');
      }
    } catch (error) {
      problems.push(error.message);
    }
    if (problems.length) failures += 1;
    console.log(`${problems.length ? '✗' : '✓'} ${name} (${view})${[...new Set(problems)].map((problem) => `\n    ${problem}`).join('')}`);
    await page.close();
  }
  await context.close();
}

try {
  await Promise.all(Array.from({ length: Math.min(VIEWS.length, Number(process.env.VERIFY_WORKERS ?? 2)) }, async () => {
    for (let next = queue.shift(); next; next = queue.shift()) await walk(next);
  }));
} finally {
  await browser.close();
  await fluo.stop();
}
if (failures) {
  console.log(`✗ ${failures} screen(s) with a problem`);
  process.exit(1);
}
console.log(`✓ ${names.length} screen(s), ${VIEWS.length} views each, ${highlighted} highlighted texts whole in dark mode`);
