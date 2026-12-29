const FORM = 2;
const HOLD = 4;
const DISSOLVE = 1.6;
const ROWS = [0.1, 0.87];

// Now and then a few columns stop and spell something.
export class MessageDirector {
  constructor({ rng, phrases, cols, rows }) {
    Object.assign(this, { rng, phrases, cols, rows });
    this.current = null;
    this.wait = 5 + rng() * 10;
  }

  resize(cols, rows) {
    if (cols === this.cols && rows === this.rows) return;
    Object.assign(this, { cols, rows, current: null });
  }

  #layout(text) {
    const chars = [...text];
    const pitch = [2, 1].find((p) => chars.length * p <= this.cols - 2);
    return pitch && this.rows > 12 ? { chars, pitch } : null;
  }

  show(text) {
    const layout = this.#layout(text);
    if (!layout) return false;
    const { chars, pitch } = layout;
    const row = Math.floor(this.rows * ROWS[Math.floor(this.rng() * ROWS.length)]);
    const left = Math.floor((this.cols - chars.length * pitch) / 2);
    this.current = {
      age: 0,
      letters: chars
        .map((char, i) => ({ char, row, pitch, col: left + i * pitch, locks: this.rng() * FORM, fades: FORM + HOLD + this.rng() * DISSOLVE }))
        .filter(({ char }) => char.trim()),
    };
    return true;
  }

  step(dt) {
    if (this.current) {
      this.current.age += dt;
      if (this.current.age > FORM + HOLD + DISSOLVE) {
        this.current = null;
        this.wait = 20 + this.rng() * 30;
      }
      return;
    }
    this.wait -= dt;
    if (this.wait > 0) return;
    this.wait = 20;
    const fitting = this.phrases.filter((phrase) => this.#layout(phrase));
    if (fitting.length) this.show(fitting[Math.floor(this.rng() * fitting.length)]);
  }

  // char is null while the letter is still scrambling.
  cells() {
    if (!this.current) return [];
    const { age, letters } = this.current;
    return letters.filter((l) => age < l.fades).map(({ char, col, row, pitch, locks }) => ({ col, row, pitch, char: age >= locks ? char : null }));
  }

  covers(col, row) {
    return !!this.current && this.current.letters.some((l) => Math.abs(l.row - row) < l.pitch && col >= l.col && col < l.col + l.pitch && this.current.age < l.fades);
  }
}
