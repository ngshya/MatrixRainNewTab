const LETTER_MS = 65;
const PAUSE_MS = 1300;

// Types a few lines in the corner, then lets the rain in. Any key or click skips it.
export async function playIntro(name) {
  const element = document.getElementById('intro');
  const root = document.documentElement;
  let skipped = false;
  let wake = () => {};
  const skip = () => {
    skipped = true;
    wake();
  };
  const wait = (ms) => new Promise((resolve) => {
    wake = resolve;
    setTimeout(resolve, ms);
  });
  for (const type of ['keydown', 'pointerdown']) document.addEventListener(type, skip, { once: true });

  element.hidden = false;
  root.classList.add('intro');
  for (const line of [`Wake up, ${name}...`, 'Follow the white rabbit.']) {
    const chars = [...line];
    for (let i = 1; i <= chars.length && !skipped; i++) {
      element.textContent = chars.slice(0, i).join('');
      await wait(LETTER_MS);
    }
    if (!skipped) await wait(PAUSE_MS);
  }
  element.hidden = true;
  root.classList.remove('intro');
  for (const type of ['keydown', 'pointerdown']) document.removeEventListener(type, skip);
}
