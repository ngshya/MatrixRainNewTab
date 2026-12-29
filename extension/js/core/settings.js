import { sanitizeLinks } from './links.js';
import { THEMES } from './themes.js';

export const DEFAULTS = Object.freeze({
  pill: 'red',
  theme: 'green',
  view: 'flat',
  speed: 1,
  density: 0.8,
  clock: true,
  clock24: true,
  pointer: true,
  bulletTime: true,
  messages: true,
  quotes: true,
  decode: true,
  ambient: true,
  easterEggs: true,
  intro: true,
  name: 'Neo',
  phrases: Object.freeze([]),
  links: Object.freeze([]),
});

export const LIMITS = { speed: [0.25, 3], density: [0.2, 1], phrases: 20, phrase: 40, name: 20 };

// Samples saved by 2.0, before the film quotes were built in.
const OLD_SAMPLES = JSON.stringify(['Wake up', 'Follow the white rabbit', 'There is no spoon', 'Free your mind', 'Knock, knock']);

const CHOICES = { pill: ['red', 'blue'], theme: Object.keys(THEMES), view: ['flat', '3d'] };

const clean = (text, max) => [...text.replace(/\p{Cc}/gu, '').trim()].slice(0, max).join('');

// Turns anything found in storage into complete, valid settings.
export function sanitize(raw) {
  const input = raw && typeof raw === 'object' ? raw : {};
  const out = {};
  for (const [key, fallback] of Object.entries(DEFAULTS)) {
    const value = input[key];
    if (CHOICES[key]) out[key] = CHOICES[key].includes(value) ? value : fallback;
    else if (typeof fallback === 'boolean') out[key] = typeof value === 'boolean' ? value : fallback;
    else if (typeof fallback === 'number') {
      const [min, max] = LIMITS[key];
      out[key] = Number.isFinite(value) ? Math.min(max, Math.max(min, value)) : fallback;
    }
  }
  out.name = (typeof input.name === 'string' && clean(input.name, LIMITS.name)) || DEFAULTS.name;
  out.phrases = Array.isArray(input.phrases)
    ? input.phrases.filter((p) => typeof p === 'string').map((p) => clean(p, LIMITS.phrase)).filter(Boolean).slice(0, LIMITS.phrases)
    : [...DEFAULTS.phrases];
  if (JSON.stringify(out.phrases) === OLD_SAMPLES) out.phrases = [];
  out.links = sanitizeLinks(input.links);
  return out;
}
