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

test('the work per frame stays within budget, in both views and in bullet time', async ({ page }) => {
  for (const view of ['3d off', '3d on', 'bullet time']) {
    if (view === 'bullet time') {
      await run(page, '3d off');
      await page.mouse.move(640, 250);
      await page.mouse.down();
      await page.waitForTimeout(700);
    } else await run(page, view);
    await page.evaluate(() => { window.frames_.cost.length = 0; });
    await page.waitForTimeout(1000);
    const cost = await page.evaluate(() => window.frames_.cost.sort((a, b) => a - b));
    expect(cost.length).toBeGreaterThan(5);
    expect(cost[Math.floor(cost.length / 2)], view).toBeLessThan(16);
  }
});

// Counts drawings instead of time, so it says the same on any machine.
test('bullet time reuses the picture of the rain while it stands still', async ({ page }) => {
  await page.evaluate(() => {
    window.draws = [];
    const draw = window.CanvasRenderingContext2D.prototype.fillRect;
    window.CanvasRenderingContext2D.prototype.fillRect = function (x, y, width, height) {
      // The scene ends by darkening the whole window: once per scene drawn.
      if (this.canvas.id === 'rain' && width === innerWidth && height === innerHeight && this.globalAlpha < 1) window.draws.push(document.timeline.currentTime);
      return draw.call(this, x, y, width, height);
    };
  });
  await page.mouse.move(640, 250);
  await page.mouse.down();
  await page.waitForTimeout(800); // time takes a moment to stop
  const { scenes, frames } = await page.evaluate(async () => {
    window.draws.length = 0;
    window.frames_.ticks.clear();
    await new Promise((resolve) => setTimeout(resolve, 600));
    return { scenes: window.draws.length, frames: window.frames_.ticks.size };
  });
  expect(scenes).toBeGreaterThan(0);
  expect(scenes).toBeLessThanOrEqual(Math.ceil(frames / 3) + 1);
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

test('a bullet cuts the picture in two, and the halves slide opposite ways', async ({ page }) => {
  await page.evaluate(() => chrome.storage.sync.set({ settings: { messages: false, easterEggs: false, pointer: false, ambient: false, density: 1 } }));
  await page.waitForTimeout(1500);
  await page.mouse.move(640, 400);
  await page.mouse.down();
  await expect(page.locator('html')).toHaveAttribute('data-bullet-time', '');
  // Rain at the top and at the bottom, compared with how it was before the shot.
  const slide = () => page.locator('#rain').evaluate((canvas) => {
    const { width, height } = canvas;
    const { data } = canvas.getContext('2d').getImageData(0, 0, width, height);
    const green = (x, y) => data[(y * width + x) * 4 + 1];
    const strips = [20, height - 100].map((top) => ({ top, green: Uint8Array.from({ length: width * 80 }, (_, i) => green(i % width, top + Math.floor(i / width))) }));
    window.still ??= strips;
    return window.still.map(({ top, green: old }) => {
      let best = { error: Infinity };
      for (let dx = -64; dx <= 64; dx += 2) {
        for (let dy = -30; dy <= 30; dy += 2) {
          let error = 0;
          for (let y = 31; y < 49; y += 2) for (let x = 70; x < width - 70; x += 5) error += Math.abs(old[y * width + x] - green(x + dx, top + y + dy));
          if (error < best.error) best = { error, dx };
        }
      }
      return best.dx;
    });
  });
  expect(await slide()).toEqual([0, 0]);
  await expect.poll(async () => {
    const [top, bottom] = await slide();
    return top * bottom < 0 ? Math.min(Math.abs(top), Math.abs(bottom)) : 0;
  }, { intervals: [100], timeout: 8000 }).toBeGreaterThan(5);
  await page.mouse.up();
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
