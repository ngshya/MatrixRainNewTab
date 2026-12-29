import { normalizeUrl } from './links.js';
import { LIMITS } from './settings.js';
import { THEMES } from './themes.js';

const SITES = {
  gh: ['GitHub', (q) => (/^[\w-]+\/[\w.-]+$/.test(q) ? `https://github.com/${q}` : `https://github.com/search?q=${encodeURIComponent(q)}`)],
  yt: ['YouTube', (q) => `https://www.youtube.com/results?search_query=${encodeURIComponent(q)}`],
  wiki: ['Wikipedia', (q) => `https://en.wikipedia.org/w/index.php?search=${encodeURIComponent(q)}`],
  maps: ['Maps', (q) => `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(q)}`],
};

export const COMMANDS = [
  { usage: 'gh <text or owner/repo>', example: 'gh digital rain', about: 'Search or open GitHub' },
  { usage: 'yt <text>', example: 'yt video', about: 'Search YouTube' },
  { usage: 'wiki <text>', example: 'wiki red pill', about: 'Search Wikipedia' },
  { usage: 'maps <place>', example: 'maps Torino', about: 'Search Maps' },
  { usage: `theme <${Object.keys(THEMES).join(' | ')}>`, example: 'theme amber', about: 'Change colour' },
  { usage: 'pill <red | blue>', example: 'pill blue', about: 'Full effects or calm' },
  { usage: '3d <on | off>', example: '3d on', about: 'Fly through the rain' },
  { usage: 'clock <on | off>', example: 'clock off', about: 'Show or hide the clock' },
  { usage: `speed <${LIMITS.speed.join(' to ')}>`, example: 'speed 1.5', about: 'Rain speed' },
  { usage: `density <${LIMITS.density.join(' to ')}>`, example: 'density 0.5', about: 'Rain density' },
  { usage: 'say <message>', example: 'say Hello', about: 'Write in the rain' },
  { usage: 'quote', example: 'quote', about: 'A line from the films' },
  { usage: 'dejavu', example: 'dejavu', about: 'Something changed' },
  { usage: 'smith', example: 'smith', about: 'More of him' },
  { usage: 'settings', example: 'settings', about: 'Open the settings' },
  { usage: 'help', example: 'help', about: 'This list' },
  { usage: '?<text>', example: '?help', about: 'Search even if it looks like a command' },
];

const set = (patch, hint) => ({ type: 'set', patch, hint });

const inRange = (key, text) => {
  const value = /^\d+(\.\d+)?$/.test(text) ? Number(text) : NaN;
  const [min, max] = LIMITS[key];
  return value >= min && value <= max ? set({ [key]: value }, `Set ${key} to ${value}`) : null;
};

const onOff = (text, on, off) => ({ on, off })[text] ?? null;

const WITH_ARGUMENT = {
  theme: (a) => (Object.hasOwn(THEMES, a) ? set({ theme: a }, `Switch to ${a}`) : null),
  pill: (a) => (['red', 'blue'].includes(a) ? set({ pill: a }, `Take the ${a} pill`) : null),
  clock: (a) => onOff(a, set({ clock: true }, 'Show the clock'), set({ clock: false }, 'Hide the clock')),
  '3d': (a) => onOff(a, set({ view: '3d' }, 'Enter the rain'), set({ view: 'flat' }, 'Leave the rain')),
  speed: (a) => inRange('speed', a),
  density: (a) => inRange('density', a),
};

const ALONE = {
  help: 'Show the commands',
  settings: 'Open the settings',
  quote: 'A line from the films',
  smith: 'Release the agent',
  dejavu: 'A glitch',
};

const search = (text) => (text ? { type: 'search', text, hint: `Search: ${text}` } : null);

// Only an exact, valid command is a command. Everything else is a search, so
// "theme park" or "speed of light" never gets hijacked.
export function parse(input) {
  const text = input.trim();
  if (text.startsWith('?')) return search(text.slice(1).trim());
  if (/^https?:\/\//i.test(text)) {
    const url = normalizeUrl(text);
    if (url) return { type: 'open', url, hint: `Open ${new URL(url).host}` };
  }
  const [, head, rest] = text.match(/^(\S+)\s*(.*)$/s) ?? [null, '', ''];
  const word = head.toLowerCase();
  if (!rest && Object.hasOwn(ALONE, word)) return { type: word, hint: ALONE[word] };
  if (rest) {
    if (Object.hasOwn(SITES, word)) {
      const [name, url] = SITES[word];
      return { type: 'open', url: url(rest), hint: `${name}: ${rest}` };
    }
    if (word === 'say') return { type: 'say', text: rest, hint: `Write in the rain: ${rest}` };
    const command = Object.hasOwn(WITH_ARGUMENT, word) && WITH_ARGUMENT[word](rest.toLowerCase());
    if (command) return command;
  }
  return search(text);
}
