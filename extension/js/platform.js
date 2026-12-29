// The only place that talks to the browser extension APIs.
const KEY = 'settings';

export const loadSettings = async () => (await chrome.storage.sync.get(KEY))[KEY];

export const saveSettings = (settings) => chrome.storage.sync.set({ [KEY]: settings });

export function onSettingsChanged(callback) {
  chrome.storage.onChanged.addListener((changes, area) => {
    if (area === 'sync' && changes[KEY]) callback(changes[KEY].newValue);
  });
}

// True only for the first tab since the browser started.
export async function isFirstTab() {
  const { seen } = await chrome.storage.session.get('seen');
  if (!seen) await chrome.storage.session.set({ seen: true });
  return !seen;
}

export const search = (text) => chrome.search.query({ text, disposition: 'CURRENT_TAB' });

export const open = (url) => location.assign(url);
