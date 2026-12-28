// Opens every component of Storybook on a phone and a computer, light and dark, in both languages; refuses a script error, a
// component wider than its screen, and what axe finds against accessibility (contrast included). Saves a capture of each.
import { chromium } from 'playwright';
import { mkdir, readFile } from 'node:fs/promises';
import { createRequire } from 'node:module';
import { join } from 'node:path';
import { startFluo, launchOptions, watch, PHONE, COMPUTER } from './server.mjs';

const out = join(process.env.VERIFY_OUT ?? '/tmp', 'captures', 'stories');
const axe = await readFile(createRequire(import.meta.url).resolve('axe-core/axe.min.js'), 'utf8');

const VIEWS = [
  { name: 'phone-light-fr', device: PHONE, lang: 'fr', theme: 'light' },
  { name: 'phone-dark-en', device: PHONE, lang: 'en', theme: 'dark' },
  { name: 'computer-light-en', device: COMPUTER, lang: 'en', theme: 'light' },
  { name: 'computer-dark-fr', device: COMPUTER, lang: 'fr', theme: 'dark' },
];

// Storybook runs axe by itself when a story opens: manual keeps it from running twice at once.
/** Runs in the page. A component alone has no landmark and no main title: those rules are for a whole screen. */
async function inspect(width) {
  await document.fonts.ready;
  const overflow = document.documentElement.scrollWidth - width;
  const { violations } = await window.axe.run('#storybook-root', { runOnly: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'] });
  return [
    ...(overflow > 1 ? [`${overflow}px too wide`] : []),
    ...violations.map(({ id, nodes }) => `${id}: ${nodes.map((node) => node.html).join(' | ')}`),
  ];
}

const { base, stop } = await startFluo();
const browser = await chromium.launch(launchOptions);
let failures = 0;
try {
  const { entries } = await (await fetch(`${base}/storybook/index.json`)).json();
  const stories = Object.values(entries).filter(({ type }) => type === 'story');
  if (!stories.length) throw new Error('Storybook holds no story');
  await Promise.all(VIEWS.map(async ({ name, device, lang, theme }) => {
    await mkdir(join(out, name), { recursive: true });
    const context = await browser.newContext(device);
    for (const { id } of stories) {
      const page = await context.newPage();
      const { problems } = watch(page, base);
      await page.goto(`${base}/storybook/iframe.html?viewMode=story&id=${id}&globals=lang:${lang};theme:${theme};a11y.manual:!true`);
      await page.locator('#storybook-root > *').first().waitFor();
      await page.evaluate(axe);
      problems.push(...(await page.evaluate(inspect, device.viewport.width)));
      await page.screenshot({ path: join(out, name, `${id}.png`) });
      await page.close();
      if (problems.length) failures += 1;
      for (const problem of problems) console.error(`✗ ${id} ${name}: ${problem}`);
    }
    await context.close();
  }));
  console.log(`${stories.length} stories, ${VIEWS.length} views, ${failures} with a problem`);
} finally {
  await browser.close();
  await stop();
}
process.exitCode = failures ? 1 : 0;
