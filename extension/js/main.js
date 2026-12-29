import { rollEasterEgg } from './core/easter.js';
import { createRng } from './core/rng.js';
import { KONAMI, createSequence } from './core/sequence.js';
import { DEFAULTS, sanitize } from './core/settings.js';
import { THE_ONE, THEMES } from './core/themes.js';
import * as platform from './platform.js';
import { Engine } from './render/engine.js';
import { createHelp } from './ui/help.js';
import { playIntro } from './ui/intro.js';
import { renderLinks } from './ui/links.js';
import { createSearch } from './ui/search.js';
import { createSettingsPanel } from './ui/settings-panel.js';

const HOLD_MS = 180;

const root = document.documentElement;
const canvas = document.getElementById('rain');
const time = document.getElementById('time');
const motion = matchMedia('(prefers-reduced-motion: reduce)');
const rng = createRng(Math.floor(Math.random() * 2 ** 32));

const warn = (error) => console.warn('Settings not available:', error);

// Storage may fail (managed profiles, quota): the page must open anyway.
let settings = sanitize(await platform.loadSettings().catch(warn));
const canDecode = () => settings.decode && !motion.matches;

const engine = new Engine({
  canvas,
  rng,
  settings,
  reducedMotion: motion.matches,
  onTime: (text) => { time.textContent = text; },
  onTheOne: (active) => {
    root.toggleAttribute('data-the-one', active);
    showColours();
  },
});

function showColours() {
  const { body, head } = root.hasAttribute('data-the-one') ? THE_ONE : THEMES[settings.theme];
  root.style.setProperty('--body', body);
  root.style.setProperty('--head', head);
}

let shownLinks;
function show() {
  root.dataset.theme = settings.theme;
  root.dataset.pill = settings.pill;
  showColours();
  time.hidden = !settings.clock;
  for (const pill of document.querySelectorAll('[data-pill-choice]')) {
    pill.setAttribute('aria-pressed', String(pill.dataset.pillChoice === settings.pill));
  }
  const links = JSON.stringify(settings.links);
  if (links !== shownLinks) renderLinks(settings.links, { rng, canDecode });
  shownLinks = links;
}

function apply(next, save) {
  settings = sanitize(next);
  engine.configure(settings);
  show();
  if (save) platform.saveSettings(settings).catch(warn);
}

const update = (patch, save = true) => apply({ ...settings, ...patch }, save);

platform.onSettingsChanged((value) => {
  if (JSON.stringify(sanitize(value)) !== JSON.stringify(settings)) apply(value, false);
});

const help = createHelp();
const panel = createSettingsPanel({ getSettings: () => settings, onChange: update, onReset: () => apply(DEFAULTS, true) });
const actions = {
  search: ({ text }) => platform.search(text),
  open: ({ url }) => platform.open(url),
  set: ({ patch }) => update(patch),
  say: ({ text }) => engine.say(text),
  smith: () => engine.smith(),
  dejavu: () => engine.dejaVu(),
  settings: () => panel.open(),
  help: () => help.open(),
};
const search = createSearch({ rng, canDecode, onCommand: (command) => actions[command.type](command) });

for (const pill of document.querySelectorAll('[data-pill-choice]')) {
  pill.addEventListener('click', () => update({ pill: pill.dataset.pillChoice }));
}

const konami = createSequence(KONAMI);
document.addEventListener('keyup', ({ key }) => {
  if (!konami(key)) return;
  search.clear();
  engine.theOne();
});

// A quick click is a shockwave, a long one is bullet time.
let holdTimer = 0;
const letGo = () => {
  clearTimeout(holdTimer);
  root.removeAttribute('data-bullet-time');
  engine.release();
};
canvas.addEventListener('pointerdown', (event) => {
  if (event.button !== 0) return;
  canvas.setPointerCapture(event.pointerId);
  holdTimer = setTimeout(() => root.toggleAttribute('data-bullet-time', engine.hold()), HOLD_MS);
});
canvas.addEventListener('pointerup', (event) => {
  if (event.button !== 0) return;
  letGo();
  engine.wave(event.clientX, event.clientY);
});
canvas.addEventListener('pointercancel', letGo);
window.addEventListener('blur', letGo);
window.addEventListener('pointermove', ({ clientX, clientY }) => engine.pointer(clientX, clientY));
document.documentElement.addEventListener('pointerleave', () => engine.pointerGone());

window.addEventListener('resize', () => engine.resize());
motion.addEventListener('change', () => engine.setReducedMotion(motion.matches));
document.addEventListener('visibilitychange', () => (document.hidden ? engine.stop() : engine.start()));

show();
if (!document.hidden) engine.start();

const egg = rollEasterEgg(rng);
if (egg) {
  setTimeout(() => {
    if (settings.easterEggs && settings.pill === 'red') actions[egg.type]();
  }, egg.after * 1000);
}

root.toggleAttribute('data-ready', true);
if (await platform.isFirstTab().catch(() => false) && settings.intro && settings.pill === 'red' && !motion.matches) playIntro(settings.name);
