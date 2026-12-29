import { canvasPixels, expect, run, test } from './fixtures.js';

test('the new tab is ours, it rains, and nothing leaves the browser', async ({ page, context }) => {
  await expect(page).toHaveTitle('New Tab');
  const first = await canvasPixels(page);
  expect(first.lit).toBeGreaterThan(1000);
  await page.waitForTimeout(300);
  expect((await canvasPixels(page)).hash).not.toBe(first.hash);
  expect(context.external).toEqual([]);
});

test('resizing keeps a single animation loop and fills the window', async ({ page }) => {
  for (const width of [900, 1000, 1100, 1200]) await page.setViewportSize({ width, height: 700 });
  await page.waitForTimeout(200);
  const { callbacks, ticks } = await page.evaluate(async () => {
    window.frames_.callbacks = 0;
    window.frames_.ticks.clear();
    await new Promise((resolve) => setTimeout(resolve, 500));
    return { callbacks: window.frames_.callbacks, ticks: window.frames_.ticks.size };
  });
  expect(callbacks).toBeGreaterThan(0);
  expect(callbacks).toBe(ticks);
  expect(await page.locator('#rain').evaluate((c) => [c.clientWidth, c.clientHeight])).toEqual([1200, 700]);
});

test('the work per frame stays within budget, in both views', async ({ page }) => {
  for (const view of ['3d off', '3d on']) {
    await run(page, view);
    await page.evaluate(() => { window.frames_.cost.length = 0; });
    await page.waitForTimeout(1000);
    const cost = await page.evaluate(() => window.frames_.cost.sort((a, b) => a - b));
    expect(cost.length).toBeGreaterThan(5);
    expect(cost[Math.floor(cost.length / 2)], view).toBeLessThan(16);
  }
});

test('hiding the tab stops the loop, showing it starts one again', async ({ page }) => {
  const count = async (hidden) => page.evaluate(async (value) => {
    Object.defineProperty(document, 'hidden', { value, configurable: true });
    document.dispatchEvent(new Event('visibilitychange'));
    await new Promise((resolve) => setTimeout(resolve, 100));
    window.frames_.callbacks = 0;
    await new Promise((resolve) => setTimeout(resolve, 400));
    return window.frames_.callbacks;
  }, hidden);
  expect(await count(true)).toBe(0);
  expect(await count(false)).toBeGreaterThan(0);
});

test('clicks, holding, smith, dejavu, say and the Konami code run without errors', async ({ page }) => {
  await page.mouse.move(300, 200);
  await page.mouse.down();
  await page.waitForTimeout(500);
  await page.mouse.up();
  await page.mouse.click(700, 150);
  for (const command of ['smith', 'dejavu', 'say Hello there']) await run(page, command);
  for (const key of ['ArrowUp', 'ArrowUp', 'ArrowDown', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'ArrowLeft', 'ArrowRight', 'b', 'a']) await page.keyboard.press(key);
  await expect(page.locator('html')).toHaveAttribute('data-the-one', '');
  await expect(page.locator('#query')).toHaveCSS('color', 'rgb(255, 196, 0)');
  await expect(page.getByRole('searchbox')).toHaveValue('');
  await run(page, '3d on');
  await page.waitForTimeout(500);
  expect((await canvasPixels(page)).lit).toBeGreaterThan(1000);
});

test('holding the mouse slows time down', async ({ page }) => {
  await expect(page.locator('html')).not.toHaveAttribute('data-bullet-time');
  await page.mouse.move(300, 200);
  await page.mouse.down();
  await expect(page.locator('html')).toHaveAttribute('data-bullet-time', '');
  await page.mouse.up();
  await expect(page.locator('html')).not.toHaveAttribute('data-bullet-time');
});

test('a bullet crosses the screen during bullet time, and only then', async ({ page }) => {
  await page.evaluate(() => chrome.storage.sync.set({ settings: { messages: false, easterEggs: false, clock: false } }));
  // The bullet is the only solid thing on the page: look for the fullest small window.
  const solid = () => page.locator('#rain').evaluate((canvas) => {
    const { width, height } = canvas;
    const { data } = canvas.getContext('2d').getImageData(0, 0, width, height);
    let best = 0;
    for (let y = 0; y + 16 < height; y += 8) {
      for (let x = 0; x + 48 < width; x += 16) {
        let lit = 0;
        for (let dy = 0; dy < 16; dy += 2) for (let dx = 0; dx < 48; dx += 2) if (data[((y + dy) * width + x + dx) * 4 + 1] > 90) lit++;
        best = Math.max(best, lit / 192);
      }
    }
    return best;
  });
  await page.waitForTimeout(1500);
  expect(await solid()).toBeLessThan(0.4);
  await page.mouse.move(640, 250);
  await page.mouse.down();
  await expect.poll(solid, { intervals: [30], timeout: 8000 }).toBeGreaterThan(0.45);
  await page.mouse.up();
  await expect.poll(solid, { timeout: 5000 }).toBeLessThan(0.4);
});

test('quotes from the films can be called up', async ({ page }) => {
  await run(page, 'quote');
  await page.waitForTimeout(300);
  await expect(page.getByRole('searchbox')).toHaveValue('');
});

test.describe('with reduced motion', () => {
  test.use({ browserOptions: { reducedMotion: 'reduce' } });

  test('there is a still picture with the clock, even after a click', async ({ context, openTab }) => {
    await context.clock.setFixedTime(new Date(2026, 0, 1, 10, 30));
    const page = await openTab();
    await page.waitForTimeout(200);
    const before = await canvasPixels(page);
    expect(before.lit).toBeGreaterThan(1000);
    await page.mouse.click(400, 200);
    await page.waitForTimeout(400);
    expect(await canvasPixels(page)).toEqual(before);
    await run(page, 'theme amber');
    await expect.poll(async () => (await canvasPixels(page)).hash).not.toBe(before.hash);
  });
});
