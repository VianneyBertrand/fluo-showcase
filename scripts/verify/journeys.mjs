// People use Fluo from start to finish, in a real browser, on a throwaway database:
// - a visitor highlights words, learns one, sends another back, leaves a level test halfway and resumes it; then the same
//   with an account: the two places where answers are kept;
// - a visitor creates an account, finds the word on a second device, signs out, then deletes everything.
import { chromium } from 'playwright';
import assert from 'node:assert/strict';
import { mkdir, readdir } from 'node:fs/promises';
import { join } from 'node:path';
import { startFluo, launchOptions, watch, PHONE, COMPUTER } from './server.mjs';

const out = join(process.env.VERIFY_OUT ?? '/tmp', 'journeys');
await mkdir(out, { recursive: true });
const fluo = await startFluo();
const browser = await chromium.launch(launchOptions);

// A validated page is saved at once: the time to reach the server. A single touch waits two seconds first.
const SENT = 1000;
const TOUCH_SENT = 2500;

async function device(options) {
  const context = await browser.newContext({ ...options, reducedMotion: 'reduce' });
  const page = await context.newPage();
  page.setDefaultTimeout(15000);
  const { problems } = watch(page, fluo.base);
  const go = async (hash) => {
    await page.goto(`${fluo.base}/${hash}`);
    await page.reload(); // an address that only changes its hash does not load the page again
    await page.getByRole('heading', { level: 1 }).waitFor();
  };
  return { page, problems, go, capture: (name) => page.screenshot({ path: join(out, `${name}.png`) }), close: () => context.close() };
}

async function listed({ page, go }, address = '#/lacunes') {
  await go(address);
  return page.locator('[data-detail]').evaluateAll((all) => all.map((el) => el.dataset.detail));
}

// Reads the page of a band: highlights its nth word, checks its card, validates. → the word
async function highlight({ page, go }, band, nth) {
  await go(`#/exercice/nation/${band}`);
  const button = page.locator('[data-word]').nth(nth);
  const word = await button.getAttribute('data-word');
  await button.click();
  const card = page.locator('dialog[open]');
  assert.equal(await card.count(), 0, 'a click only highlights the word');
  await button.press('Shift+Enter');
  await card.locator('[data-card-scroll]').waitFor();
  assert.match(await card.innerText(), new RegExp(word, 'i'), 'the card is the one of the word');
  await page.getByRole('button', { name: 'Close the card' }).click();
  await page.getByRole('button', { name: 'Done with this page' }).click();
  await page.waitForTimeout(SENT);
  return word;
}

// The link the local server prints instead of sending a mail, after `before` characters of its log.
async function printedLink(page, before) {
  let link;
  for (let tries = 0; !link && tries < 50; tries += 1) {
    link = fluo.log().slice(before).match(/#\/connexion\/[\w-]+/)?.[0];
    if (!link) await page.waitForTimeout(100);
  }
  assert.ok(link, 'the server printed the link');
  return link;
}

// → the link used
async function signIn({ page, go }, email) {
  await go('#/connexion');
  const before = fluo.log().length;
  await page.getByRole('textbox', { name: 'E-mail address' }).fill(email);
  await page.getByRole('button', { name: 'Get a link' }).click();
  await page.getByText('Check your inbox').waitFor();
  const link = await printedLink(page, before);
  await go(link);
  await page.getByRole('button', { name: 'Sign in' }).click();
  await page.getByRole('button', { name: 'Account' }).waitFor();
  assert.ok(!page.url().includes('connexion'), 'the link leaves the address');
  return link;
}

async function leave({ page }, choice) {
  await page.getByRole('button', { name: 'Account' }).click();
  await page.getByRole('button', { name: choice }).click();
  await page.getByRole('link', { name: 'Sign in' }).waitFor();
}

const visitorKeeps = (page) => page.evaluate(() => localStorage.getItem('fluo-visitor-progress'));

// Takes the test of a word, answering whatever the steps ask, then says it is learned.
async function learnTunnel({ page, go }, word) {
  await go(`#/apprendre/nation/${encodeURIComponent(word)}`);
  await page.getByRole('button', { name: 'Take the test' }).click();
  const learned = page.getByRole('button', { name: "I've learned it" });
  const field = page.getByRole('textbox');
  const option = page.locator('button[data-state="open"]').first();
  const next = page.getByRole('button', { name: /^(Continue|See the result)$/ });
  for (let step = 0; step < 30; step += 1) {
    await option.or(field).or(next).or(learned).first().waitFor();
    if (await learned.count()) break;
    if (await next.count()) await next.click();
    else if (await field.count()) await field.fill(word).then(() => field.press('Enter'));
    else await option.click();
  }
  await learned.click();
  await page.waitForTimeout(SENT);
}

async function learnThenResume() {
  const phone = await device(PHONE);
  const { page } = phone;
  for (const [who, own] of [['visitor', 1], ['account', 2]]) {
    if (who === 'account') await signIn(phone, 'ada@example.com');
    // Each has its own page of words and its own set, still untouched.
    const word = await highlight(phone, own, 3);
    assert.ok((await listed(phone)).includes(word), `${who}: the highlighted word is listed after a reload`);
    await page.locator(`[data-detail="${word}"]`).click();
    await page.getByRole('button', { name: 'I already know it' }).click();
    await page.waitForTimeout(TOUCH_SENT);
    assert.ok(!(await listed(phone)).includes(word), `${who}: a word known is no longer a gap`);
    assert.ok((await listed(phone, '#/lacunes/appris')).includes(word), `${who}: it is listed as learned`);
    await page.getByRole('listitem').filter({ has: page.locator(`[data-detail="${word}"]`) }).getByRole('button', { name: 'Back to review' }).click();
    await page.waitForTimeout(TOUCH_SENT);
    assert.ok((await listed(phone)).includes(word), `${who}: sent back to review, it is a gap again`);
    await learnTunnel(phone, word);
    assert.ok(!(await listed(phone)).includes(word), `${who}: learned in the tunnel, it is no longer a gap`);

    await phone.go(`#/test/b2/${own}`);
    for (let question = 0; question < 3; question += 1) {
      await page.locator('button[data-state="open"]').first().click();
      await page.getByRole('button', { name: 'Continue' }).click();
    }
    await page.getByText('Question 4 ').waitFor();
    const text = async () => (await page.getByRole('main').innerText()).replace(/\s+/g, ' ');
    const left = await text();
    await page.waitForTimeout(TOUCH_SENT);
    await phone.go('#/test/b2');
    assert.match(await text(), /3 (of|out of) 8/, `${who}: the set says how far it went`);
    await phone.go(`#/test/b2/${own}`);
    await page.getByText('Question 4 ').waitFor();
    assert.equal(await text(), left, `${who}: the set resumes at its fourth question`);
    await phone.capture(`level-test-resumed-${who}`);
  }
  const { problems } = phone;
  await phone.close();
  return problems;
}

// A visitor's answers go to the account, a second device finds them, signing out leaves nothing in the browser, and
// deleting leaves nothing on the server.
async function wholeAccount() {
  const email = 'grace@example.com';
  const phone = await device(PHONE);
  const first = await highlight(phone, 1, 3);
  const used = await signIn(phone, email);
  assert.deepEqual(await listed(phone), [first], 'the answers of the visitor went to the account');
  assert.equal(await visitorKeeps(phone.page), null, 'they no longer sit in the browser');

  const computer = await device(COMPUTER);
  await computer.go(used);
  await computer.page.getByRole('button', { name: 'Sign in' }).click();
  await computer.page.getByRole('link', { name: 'Get another link' }).waitFor(); // a link works once
  await signIn(computer, email);
  assert.deepEqual(await listed(computer), [first], 'a second device shows the same word');

  // Signing out at once after a touch: the answer must not wait for its two seconds.
  const second = await highlight(computer, 2, 5);
  await computer.go('#/lacunes');
  await computer.page.locator(`[data-detail="${first}"]`).click();
  await computer.page.getByRole('button', { name: 'I already know it' }).click();
  await computer.page.getByRole('button', { name: 'Account' }).click();
  await computer.capture('account-menu');
  await computer.page.keyboard.press('Escape');
  await leave(computer, 'Sign out');
  assert.equal(await visitorKeeps(computer.page), null, 'signing out leaves no answer in the browser');
  assert.deepEqual(await listed(computer), [], 'the next person on this computer starts from zero');
  assert.deepEqual(await listed(phone), [second], 'the last touch before signing out reached the account');

  // Deleted on the phone: the other tab of that phone starts over as a visitor, and the server keeps nothing.
  const tab = await phone.page.context().newPage();
  await tab.goto(`${fluo.base}/#/lacunes`);
  await tab.getByRole('button', { name: 'Account' }).waitFor();
  phone.page.on('dialog', (dialog) => dialog.accept());
  await leave(phone, 'Delete my account');
  await tab.getByRole('link', { name: 'Sign in' }).waitFor();
  assert.deepEqual(await listed(phone), [], 'once deleted, the account shows nothing');
  assert.deepEqual(await readdir(join(fluo.dir, 'progress')), [], 'no answer is left on the server');
  // 401: the link used twice, on purpose.
  const problems = [...phone.problems, ...computer.problems].filter((problem) => !/^401: .*\/api\/auth\/session$/.test(problem));
  await Promise.all([phone.close(), computer.close()]);
  return problems;
}

let failures = 0;
const run = async (name, journey) => {
  const start = Date.now();
  const problems = await journey().catch((error) => [error.message]);
  if (problems.length) failures += 1;
  console.log(`${problems.length ? '✗' : '✓'} ${name} (${Math.round((Date.now() - start) / 1000)}s)${problems.map((problem) => `\n    ${problem}`).join('')}`);
};
try {
  // One after the other: the second checks that no answer at all is left on the server.
  await run('an account on two devices, then deleted', wholeAccount);
  await run('learning and a level test resumed, as a visitor and with an account', learnThenResume);
} finally {
  await browser.close();
  await fluo.stop();
}
if (failures) process.exit(1);
