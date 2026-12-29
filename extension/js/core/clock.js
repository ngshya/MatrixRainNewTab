const FONT = {
  0: ['01110', '10001', '10011', '10101', '11001', '10001', '01110'],
  1: ['00100', '01100', '00100', '00100', '00100', '00100', '01110'],
  2: ['01110', '10001', '00001', '00110', '01000', '10000', '11111'],
  3: ['11110', '00001', '00001', '01110', '00001', '00001', '11110'],
  4: ['00010', '00110', '01010', '10010', '11111', '00010', '00010'],
  5: ['11111', '10000', '11110', '00001', '00001', '10001', '01110'],
  6: ['01110', '10000', '10000', '11110', '10001', '10001', '01110'],
  7: ['11111', '00001', '00010', '00100', '01000', '01000', '01000'],
  8: ['01110', '10001', '10001', '01110', '10001', '10001', '01110'],
  9: ['01110', '10001', '10001', '01111', '00001', '00001', '01110'],
  ':': ['0', '0', '1', '0', '1', '0', '0'],
};
const HEIGHT = 7;
const CENTRE = 0.4;

export function formatTime(hours, minutes, h24) {
  const mm = String(minutes).padStart(2, '0');
  return h24 ? `${String(hours).padStart(2, '0')}:${mm}` : `${hours % 12 || 12}:${mm}`;
}

// Which grid cells spell the text, as row * cols + col.
export function clockMask(text, cols, rows) {
  const letters = [...text].map((char) => FONT[char]);
  const width = letters.reduce((sum, letter) => sum + letter[0].length + 1, -1);
  // One cell per dot, two on very large screens: the rain is the show, not the clock.
  const scale = cols >= 150 && rows >= 80 ? 2 : 1;
  const cells = new Set();
  const left = Math.floor((cols - width * scale) / 2);
  const top = Math.max(0, Math.round(rows * CENTRE - (HEIGHT * scale) / 2));
  const box = { left, top, right: left + width * scale - 1, bottom: top + HEIGHT * scale - 1 };
  if (left < 0 || box.bottom >= rows) return { cells, box };
  let x = left;
  for (const letter of letters) {
    letter.forEach((line, y) => [...line].forEach((bit, dx) => {
      if (bit !== '1') return;
      for (let i = 0; i < scale * scale; i++) {
        cells.add((top + y * scale + Math.floor(i / scale)) * cols + x + dx * scale + (i % scale));
      }
    }));
    x += (letter[0].length + 1) * scale;
  }
  return { cells, box };
}

// The time is not painted: cells of the mask light up as the rain runs over them.
export class ClockOverlay {
  levels = new Map();
  mask = new Set();
  box = null;

  constructor({ rng }) {
    this.rng = rng;
  }

  // Returns the lit cells that are no longer part of the time.
  setMask({ cells, box }, cols) {
    if (cols !== this.cols) this.levels.clear();
    const leaving = [...this.levels.keys()].filter((cell) => !cells.has(cell));
    for (const cell of leaving) this.levels.delete(cell);
    this.cols = cols;
    this.mask = cells;
    this.box = cells.size ? box : null;
    return leaving;
  }

  count() {
    return this.levels.size;
  }

  settle() {
    this.levels = new Map([...this.mask].map((cell) => [cell, 1]));
  }

  // isHeadNear(col, row) tells whether the rain is running over that cell.
  step(dt, isHeadNear) {
    for (const cell of this.mask) {
      if (this.levels.has(cell)) continue;
      const near = isHeadNear(cell % this.cols, Math.floor(cell / this.cols));
      // Some light up on their own, or a sparse rain would take ages to tell the time.
      if (near || this.rng() < 1 - Math.exp(-dt * 2.2)) this.levels.set(cell, 0.2);
    }
    for (const [cell, level] of this.levels) this.levels.set(cell, Math.min(1, level + dt * 3));
  }
}
