export const MAX_LINKS = 8;
const MAX_LABEL = 24;
const MAX_URL = 300;

export function normalizeUrl(value) {
  if (typeof value !== 'string') return null;
  const text = value.trim();
  if (!text || /\s/.test(text)) return null;
  // "localhost:3000" also looks like a scheme, so only "://" counts as one here,
  // and a bare word before a colon must be a plausible host.
  if (/^[a-z][a-z0-9+-]*:(?!\/\/)/i.test(text) && !/^localhost:/i.test(text)) return null;
  const candidate = /^[a-z][a-z0-9+.-]*:\/\//i.test(text) ? text : `https://${text}`;
  try {
    const url = new URL(candidate);
    return /^https?:$/.test(url.protocol) && url.href.length <= MAX_URL ? url.href : null;
  } catch {
    return null;
  }
}

export function sanitizeLinks(value) {
  if (!Array.isArray(value)) return [];
  const links = [];
  for (const item of value) {
    const url = normalizeUrl(item?.url);
    if (!url) continue;
    const label = typeof item.label === 'string' ? item.label.trim() : '';
    links.push({ label: [...(label || new URL(url).hostname.replace(/^www\./, ''))].slice(0, MAX_LABEL).join(''), url });
    if (links.length === MAX_LINKS) break;
  }
  return links;
}

export function parseLinks(text) {
  return sanitizeLinks(text.split('\n').map((line) => {
    const cut = line.indexOf('|');
    return cut < 0 ? { url: line } : { label: line.slice(0, cut), url: line.slice(cut + 1) };
  }));
}

export const formatLinks = (links) => links.map(({ label, url }) => `${label} | ${url}`).join('\n');
