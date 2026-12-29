// Draws the icons and every picture of the store listing and of the README.
// Screenshots come from the real extension, with fixed time and randomness.
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright';
import { THEMES } from '../extension/js/core/themes.js';

const root = fileURLToPath(new URL('..', import.meta.url));
const extension = `${root}extension`;
const out = `${root}store/images`;
mkdirSync(out, { recursive: true });

// Runs in the page, before the extension: animation frames only move on tick().
function freeze(seed) {
  let state = seed;
  Math.random = () => {
    state = (state * 1664525 + 1013904223) % 2 ** 32;
    return state / 2 ** 32;
  };
  const RealDate = Date;
  window.Date = class extends RealDate {
    constructor(...args) {
      super(...(args.length ? args : [2026, 0, 1, 3, 14]));
    }
  };
  let time = 1000;
  let count = 0;
  let queue = [];
  performance.now = () => time;
  window.requestAnimationFrame = (callback) => {
    queue.push([++count, callback]);
    return count;
  };
  window.cancelAnimationFrame = (id) => {
    queue = queue.filter(([other]) => other !== id);
  };
  window.tick = (frames, ms) => {
    for (let i = 0; i < frames; i++) {
      time += ms;
      const now = queue;
      queue = [];
      for (const [, callback] of now) callback(time);
    }
  };
}

const shoot = async ({ seed, settings = {}, act = async () => {}, width = 1024, height = 640, zoom = 1.25 }) => {
  const context = await chromium.launchPersistentContext('', {
    channel: 'chromium',
    viewport: { width, height },
    deviceScaleFactor: zoom,
    args: [`--disable-extensions-except=${extension}`, `--load-extension=${extension}`],
  });
  try {
    const first = await context.newPage();
    await first.goto('chrome://newtab');
    await first.waitForSelector('html[data-ready]');
    await first.evaluate((s) => chrome.storage.sync.set({ settings: s }), { intro: false, ambient: false, easterEggs: false, messages: false, density: 1, ...settings });
    await context.addInitScript(freeze, seed);
    const page = await context.newPage();
    await page.goto('chrome://newtab');
    await page.waitForSelector('html[data-ready]');
    const tick = (frames, ms = 1000 / 60) => page.evaluate(([f, m]) => window.tick(f, m), [frames, ms]);
    await tick(260, 33);
    await act(page, tick);
    return `data:image/png;base64,${(await page.screenshot()).toString('base64')}`;
  } finally {
    await context.close();
  }
};

const expectBulletTime = (page) => page.waitForSelector('html[data-bullet-time]', { state: 'attached' });

const hold = async (page, tick, frames) => {
  await page.mouse.move(512, 214);
  await page.mouse.down();
  await expectBulletTime(page);
  await tick(frames);
};

const links = [['GitHub', 'github.com'], ['Mail', 'mail.example.com'], ['Calendar', 'calendar.example.com'], ['Notes', 'notes.example.com']].map(([label, host]) => ({ label, url: `https://${host}/` }));

const scenes = {
  bullet: { seed: 7, act: (page, tick) => hold(page, tick, 46) },
  shards: { seed: 24, act: (page, tick) => hold(page, tick, 172) },
  flight: { seed: 5, settings: { view: '3d' }, act: async (page, tick) => { await page.mouse.move(860, 120); await tick(60); } },
  terminal: {
    seed: 12,
    settings: { links },
    act: async (page, tick) => {
      await page.fill('#query', 'say Hello, world.');
      await page.keyboard.press('Enter');
      await tick(90);
      await page.fill('#query', 'theme amber');
      await tick(80);
    },
  },
  wide: { seed: 3, settings: { clock: false }, width: 1400, height: 560, zoom: 1, act: (page) => page.addStyleTag({ content: 'main, #corner { display: none }' }) },
  small: { seed: 4, settings: { clock: false }, width: 440, height: 280, zoom: 1, act: (page) => page.addStyleTag({ content: 'main, #corner { display: none }' }) },
};
for (const theme of Object.keys(THEMES)) scenes[`theme-${theme}`] = { seed: 31, settings: { theme } };

const shots = {};
const queue = Object.entries(scenes);
// Two browsers at a time are quick enough and leave the machine usable.
await Promise.all([0, 1].map(async () => {
  while (queue.length) {
    const [name, scene] = queue.shift();
    shots[name] = await shoot(scene);
  }
}));

const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 1400, height: 800 } });
await page.route('http://art/**', (route) => {
  const file = new URL(route.request().url()).pathname;
  route.fulfill({ body: readFileSync(`${root}store/art${file}`), contentType: file.endsWith('.js') ? 'text/javascript' : 'text/html' });
});
await page.goto('http://art/page.html');
const draw = async (path, name, ...args) => {
  const url = await page.evaluate(async ([fn, values]) => {
    const pictures = await import('./pictures.js');
    await pictures[fn](...values);
    return document.querySelector('canvas').toDataURL('image/png');
  }, [name, args]);
  // The store refuses transparency in pictures, and wants it around the icon.
  // Screenshots have no alpha channel, exported canvases always do.
  const picture = name === 'icon' ? Buffer.from(url.split(',')[1], 'base64') : await page.locator('canvas').screenshot();
  writeFileSync(path, picture);
  console.log(path.replace(root, ''));
};

for (const size of [16, 32, 48, 128]) await draw(`${extension}/icons/${size}.png`, 'icon', size);
await draw(`${out}/icon-512.png`, 'icon', 512);
await draw(`${out}/1-bullet-time.png`, 'screenshot', shots.bullet, 'Hold the mouse. Time stops.', 'A shot of light crosses the rain and reveals the code in the dark.');
await draw(`${out}/2-shards.png`, 'screenshot', shots.shards, 'Cut the screen to pieces.', 'Rain, clock and all slide apart. Let go and they join again.');
await draw(`${out}/3-flight.png`, 'screenshot', shots.flight, 'Fly through it.', '3D mode: steer with the mouse.');
await draw(`${out}/4-terminal.png`, 'screenshot', shots.terminal, 'Search, or give an order.', 'Your default search engine, commands, quick links, words in the rain.');
const strips = await page.evaluate(async (urls) => (await import('./pictures.js')).colours(urls), Object.keys(THEMES).map((t) => shots[`theme-${t}`]));
await draw(`${out}/5-colours.png`, 'screenshot', strips, 'Six colours. Or almost silence.', 'Everything can be switched off: blue pill for a slow rain and the time.');
await draw(`${out}/banner-1400x560.png`, 'banner', shots.wide, 1400, 560, false);
await draw(`${out}/tile-440x280.png`, 'banner', shots.small, 440, 280, true);
await browser.close();
