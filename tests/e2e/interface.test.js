import { expect, run, test } from './fixtures.js';

const searchbox = (page) => page.getByRole('searchbox', { name: 'Search or type a command' });

test('typing anywhere searches with the default engine, text untouched', async ({ page }) => {
  await page.mouse.click(300, 150);
  await page.keyboard.type('c++ & c# <b>100%</b>');
  await expect(searchbox(page)).toHaveValue('c++ & c# <b>100%</b>');
  expect(await page.locator('#search b').count()).toBe(0);
  await page.keyboard.press('Enter');
  expect(await page.evaluate(() => window.searches)).toEqual([{ text: 'c++ & c# <b>100%</b>', disposition: 'CURRENT_TAB' }]);
});

test('special keys and shortcuts are not typed, the text does not expire', async ({ page }) => {
  await page.keyboard.press('Shift+A');
  for (const key of ['ArrowLeft', 'Tab', 'F2', 'Control+k', 'Alt+x']) await page.keyboard.press(key);
  await expect(searchbox(page)).toHaveValue('A');
  await page.waitForTimeout(5500);
  await expect(searchbox(page)).toHaveValue('A');
});

test('the typed text decodes into the real one', async ({ page }) => {
  await searchbox(page).pressSequentially('wake up');
  await expect(page.locator('#echo')).toHaveText('wake up');
  await expect(page.locator('#echo')).toHaveAttribute('aria-hidden', 'true');
});

test('Escape clears, the hint tells what Enter does', async ({ page }) => {
  await searchbox(page).fill('gh cats');
  await expect(page.locator('#hint')).toHaveText('GitHub: cats');
  await page.keyboard.press('Escape');
  await expect(searchbox(page)).toHaveValue('');
});

test('site shortcuts open the site', async ({ page }) => {
  await run(page, 'gh ngshya/MatrixRainNewTab');
  await expect(page).toHaveURL('https://github.com/ngshya/MatrixRainNewTab');
});

test('commands change the settings and survive a new tab', async ({ page, openTab }) => {
  await run(page, 'theme amber');
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'amber');
  await expect(searchbox(page)).toHaveValue('');
  await page.waitForTimeout(600);
  await expect((await openTab()).locator('html')).toHaveAttribute('data-theme', 'amber');
});

test('a setting saved just before leaving is not lost', async ({ page, openTab }) => {
  await run(page, 'theme ice');
  await page.close({ runBeforeUnload: false });
  await expect((await openTab()).locator('html')).toHaveAttribute('data-theme', 'ice');
});

test('open tabs follow each other', async ({ page, openTab }) => {
  const other = await openTab();
  await run(page, 'theme violet');
  await expect(other.locator('html')).toHaveAttribute('data-theme', 'violet');
});

test('the blue pill hides the extras until you type, and is remembered', async ({ page, openTab }) => {
  await expect(page.getByRole('button', { name: /pill/i })).toHaveCount(0);
  await run(page, 'pill blue');
  await page.mouse.click(300, 150);
  await expect(page.locator('html')).toHaveAttribute('data-pill', 'blue');
  await expect(page.locator('#search')).toHaveCSS('opacity', '0');
  await page.mouse.click(300, 150);
  await page.keyboard.type('hi');
  await expect(searchbox(page)).toHaveValue('hi');
  await expect(page.locator('#search')).toHaveCSS('opacity', '1');
  await page.waitForTimeout(600);
  const next = await openTab();
  await expect(next.locator('html')).toHaveAttribute('data-pill', 'blue');
  await next.getByRole('button', { name: 'Settings' }).click();
  await next.getByLabel('Mode').selectOption('red');
  await next.keyboard.press('Escape');
  await expect(next.locator('#search')).toHaveCSS('opacity', '1');
});

test('the settings panel edits, saves and resets', async ({ page, openTab }) => {
  await page.getByRole('button', { name: 'Settings' }).click();
  const dialog = page.getByRole('dialog', { name: 'Settings' });
  await dialog.getByLabel('Colour').selectOption('ice');
  await dialog.getByLabel('Clock', { exact: true }).uncheck();
  await dialog.getByLabel('Quick links').fill('Code | github.com\nbad | javascript:alert(1)');
  await dialog.getByLabel('Quick links').blur();
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'ice');
  await expect(page.locator('#time')).toBeHidden();
  await page.keyboard.press('Escape');
  await expect(dialog).toBeHidden();
  await page.waitForTimeout(600);

  const next = await openTab();
  const links = next.getByRole('navigation', { name: 'Quick links' }).getByRole('link');
  await expect(links).toHaveCount(1);
  await expect(links).toHaveAttribute('href', 'https://github.com/');
  await expect(links).toHaveAccessibleName('Code');
  await links.hover();
  await expect(links).toHaveAccessibleName('Code');
  await next.getByRole('button', { name: 'Settings' }).click();
  await expect(next.getByLabel('Colour')).toHaveValue('ice');
  await next.getByRole('button', { name: 'Reset' }).click();
  await expect(next.locator('html')).toHaveAttribute('data-theme', 'green');
  await expect(links).toHaveCount(0);
});

test('typing inside the settings does not reach the search', async ({ page }) => {
  await run(page, 'settings');
  await page.getByLabel('Your name').fill('Trinity');
  await page.keyboard.press('Tab');
  await page.keyboard.type('x');
  await expect(searchbox(page)).toHaveValue('');
});

test('help lists the commands', async ({ page }) => {
  await run(page, 'help');
  const dialog = page.getByRole('dialog', { name: 'Commands' });
  await expect(dialog).toContainText('theme <');
  await dialog.getByRole('button', { name: 'Close' }).click();
  await expect(dialog).toBeHidden();
});

test('the time is available to screen readers', async ({ page }) => {
  await expect(page.locator('#time')).toHaveText(/^\d\d:\d\d$/);
});

test('corrupt saved settings do not break the page', async ({ page, openTab }) => {
  await page.evaluate(() => chrome.storage.sync.set({ settings: { theme: 5, phrases: 'x', links: [null], speed: 'NaN' } }));
  await expect((await openTab()).locator('html')).toHaveAttribute('data-theme', 'green');
});

test('the intro plays once per browser session and any key skips it', async ({ page, openTab }) => {
  // The first tab of this profile is the one opened by the fixture.
  await expect(page.locator('#intro')).toContainText('Wake up, Neo');
  await page.keyboard.press('Escape');
  await expect(page.locator('#intro')).toBeHidden();
  const next = await openTab();
  await next.waitForTimeout(300);
  await expect(next.locator('#intro')).toBeHidden();
});
