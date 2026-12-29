import { TypedDecoder } from '../core/decode.js';

const REFRESH_MS = 35;

function scramble(element, label, rng) {
  const decoder = new TypedDecoder({ rng, duration: 260 });
  decoder.update(label, performance.now());
  const animate = () => {
    const now = performance.now();
    element.textContent = decoder.display(now);
    if (!decoder.done(now)) setTimeout(animate, REFRESH_MS);
  };
  animate();
}

export function renderLinks(links, { rng, canDecode }) {
  const nav = document.getElementById('links');
  nav.hidden = !links.length;
  nav.replaceChildren(...links.map(({ label, url }) => {
    const link = document.createElement('a');
    link.href = url;
    link.textContent = label;
    link.setAttribute('aria-label', label);
    for (const type of ['pointerenter', 'focus']) link.addEventListener(type, () => canDecode() && scramble(link, label, rng));
    return link;
  }));
}
