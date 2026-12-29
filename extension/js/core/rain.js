const MUTATIONS_PER_CELL = 0.35;

// Grid of falling streams, one per column. Positions are in cells, time in seconds.
export class RainField {
  constructor({ cols, rows, density, rng }) {
    this.rng = rng;
    this.density = density;
    this.cols = 0;
    this.rows = 0;
    this.streams = [];
    this.resize(cols, rows);
  }

  resize(cols, rows) {
    this.cols = cols;
    this.rows = rows;
    this.glyphs = Float32Array.from({ length: cols * rows }, () => this.rng());
    this.streams.length = Math.min(this.streams.length, cols);
    while (this.streams.length < cols) this.streams.push(this.#spawn(true));
  }

  #spawn(anywhere) {
    const { rng, rows } = this;
    const length = 6 + rng() * Math.max(6, rows * 0.7);
    const gap = rng() * rows * (0.2 + (1 - this.density) * 3);
    return { length, speed: 7 + rng() * 18, y: anywhere ? rng() * (rows + length + gap) - gap : -gap };
  }

  step(dt) {
    if (!(dt > 0) || !this.cols || !this.rows) return;
    for (let col = 0; col < this.cols; col++) {
      const stream = this.streams[col];
      const before = Math.floor(stream.y);
      stream.y += stream.speed * dt;
      for (let row = Math.max(0, before + 1); row <= Math.min(this.rows - 1, Math.floor(stream.y)); row++) {
        this.glyphs[row * this.cols + col] = this.rng();
      }
      if (stream.y - stream.length > this.rows) this.streams[col] = this.#spawn(false);
    }
    const mutations = this.glyphs.length * MUTATIONS_PER_CELL * dt;
    for (let i = 0; i < mutations; i++) this.glyphs[Math.floor(this.rng() * this.glyphs.length)] = this.rng();
  }

  headRow(col) {
    return Math.floor(this.streams[col]?.y ?? -1);
  }

  glyph(col, row) {
    return this.glyphs[row * this.cols + col];
  }

  forEach(visit) {
    for (let col = 0; col < this.cols; col++) {
      const { y, length } = this.streams[col];
      const head = Math.floor(y);
      const first = Math.max(0, Math.ceil(y - length));
      for (let row = first; row <= Math.min(this.rows - 1, head); row++) {
        if (row === head) visit(col, row, 1, true);
        else {
          const level = 0.9 * (1 - (y - row) / length);
          if (level > 0.03) visit(col, row, level, false);
        }
      }
    }
  }
}
