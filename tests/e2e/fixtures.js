import { test as base, chromium, expect } from 'playwright/test';
import { fileURLToPath } from 'node:url';

const extension = fileURLToPath(new URL('../../extension', import.meta.url));

// Each test gets a clean profile with the extension installed. Navigations and
// searches are recorded instead of leaving the page.
export const test = base.extend({
  browserOptions: [{}, { option: true }],
  context: async ({ browserOptions }, use) => {
    const context = await chromium.launchPersistentContext('', {
      channel: 'chromium',
      viewport: { width: 1280, height: 800 },
      args: [`--disable-extensions-except=${extension}`, `--load-extension=${extension}`],
      ...browserOptions,
    });
    context.external = [];
    await context.route(/^https?:/, (route) => {
      context.external.push(route.request().url());
      return route.fulfill({ contentType: 'text/html', body: 'stub' });
    });
    await context.addInitScript(() => {
      if (location.protocol !== 'chrome-extension:') return;
      window.searches = [];
      chrome.search.query = async (query) => { window.searches.push(query); };
      window.frames_ = { callbacks: 0, ticks: new Set(), cost: [] };
      const request = window.requestAnimationFrame.bind(window);
      window.requestAnimationFrame = (callback) => request((now) => {
        const start = performance.now();
        callback(now);
        window.frames_.callbacks++;
        window.frames_.ticks.add(now);
        window.frames_.cost.push(performance.now() - start);
      });
    });
    await use(context);
    await context.close();
  },
  openTab: async ({ context }, use) => {
    const errors = [];
    await use(async () => {
      const page = await context.newPage();
      page.on('pageerror', (error) => errors.push(error.message));
      page.on('console', (message) => message.type() === 'error' && errors.push(message.text()));
      await page.goto('chrome://newtab/');
      await page.locator('html[data-ready]').waitFor();
      return page;
    });
    expect(errors).toEqual([]);
  },
  page: async ({ openTab }, use) => use(await openTab()),
});

export { expect };

export const run = async (page, text) => {
  await page.getByRole('searchbox', { name: 'Search or type a command' }).fill(text);
  await page.keyboard.press('Enter');
};

export const canvasPixels = (page) => page.locator('#rain').evaluate((canvas) => {
  const { data } = canvas.getContext('2d').getImageData(0, 0, canvas.width, canvas.height);
  let lit = 0, hash = 0;
  for (let i = 0; i < data.length; i += 4) {
    const sum = data[i] + data[i + 1] + data[i + 2];
    if (sum > 60) lit++;
    hash = (hash * 31 + sum) | 0;
  }
  return { lit, hash };
});
