import { parse } from '../core/commands.js';
import { TypedDecoder } from '../core/decode.js';

const REFRESH_MS = 35;

export function createSearch({ rng, canDecode, onCommand }) {
  const form = document.getElementById('search');
  const input = document.getElementById('query');
  const echo = document.getElementById('echo');
  const hint = document.getElementById('hint');
  const decoder = new TypedDecoder({ rng });
  let timer = 0;

  // While new letters decode, a twin of the text is shown over the real one.
  const animate = () => {
    const now = performance.now();
    echo.textContent = decoder.display(now);
    echo.style.transform = `translateX(${-input.scrollLeft}px)`;
    const done = decoder.done(now);
    form.classList.toggle('decoding', !done);
    timer = done ? 0 : setTimeout(animate, REFRESH_MS);
  };

  const refresh = (event) => {
    form.classList.toggle('filled', input.value !== '');
    hint.textContent = parse(input.value)?.hint ?? '';
    clearTimeout(timer);
    // An input method draws its own preview: leave it alone.
    const decode = canDecode() && !event?.isComposing;
    decoder.update(input.value, decode ? performance.now() : -Infinity);
    animate();
  };

  const clear = () => {
    input.value = '';
    refresh();
  };

  input.addEventListener('input', refresh);
  input.addEventListener('keydown', (event) => {
    if (event.key === 'Escape' && !event.isComposing) clear();
  });
  form.addEventListener('submit', (event) => {
    event.preventDefault();
    const command = parse(input.value);
    if (!command) return;
    if (command.type !== 'search' && command.type !== 'open') clear();
    onCommand(command);
  });

  // Typing anywhere on the page goes to the search field.
  document.addEventListener('keydown', (event) => {
    const { target, key } = event;
    if (event.ctrlKey || event.metaKey || event.altKey || event.defaultPrevented) return;
    if (key.length !== 1 && key !== 'Process') return;
    if (document.querySelector('dialog[open]') || target.closest?.('input, textarea, select')) return;
    if (key === ' ' && target.closest?.('button, a')) return;
    input.focus();
  });

  return { clear };
}
