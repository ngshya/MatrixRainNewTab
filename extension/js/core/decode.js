// Plain ASCII, so scrambled text is exactly as wide as the real one in a monospaced font.
const NOISE = '0123456789$#%&@*+=<>/\\|?';

export class TypedDecoder {
  #chars = [];

  constructor({ rng, duration = 220 }) {
    this.rng = rng;
    this.duration = duration;
  }

  update(text, now) {
    const next = [...text];
    const old = this.#chars;
    let head = 0;
    while (head < next.length && head < old.length && old[head].char === next[head]) head++;
    let tail = 0;
    while (tail < next.length - head && tail < old.length - head && old.at(-1 - tail).char === next.at(-1 - tail)) tail++;
    this.#chars = next.map((char, i) => {
      if (i < head) return old[i];
      if (i >= next.length - tail) return old[old.length - next.length + i];
      return { char, ready: now + this.duration };
    });
  }

  done(now) {
    return this.#chars.every(({ ready }) => ready <= now);
  }

  display(now) {
    return this.#chars.map(({ char, ready }) => (ready <= now || !char.trim() ? char : NOISE[Math.floor(this.rng() * NOISE.length)])).join('');
  }
}
