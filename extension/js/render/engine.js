import { Ballistics } from '../core/ballistics.js';
import { ClockOverlay, clockMask, formatTime } from '../core/clock.js';
import { DejaVu } from '../core/dejavu.js';
import { effective } from '../core/effective.js';
import { Forces } from '../core/forces.js';
import { Governor } from '../core/governor.js';
import { Infection } from '../core/infection.js';
import { MessageDirector } from '../core/messages.js';
import { QUOTES } from '../core/quotes.js';
import { RainField } from '../core/rain.js';
import { Sparks } from '../core/sparks.js';
import { THE_ONE, THEMES } from '../core/themes.js';
import { TimeControl } from '../core/time-control.js';
import { Tunnel } from '../core/tunnel.js';
import { Atlas, fontFor } from './atlas.js';

const CELL = 16;
const FAR_CELL = 10;
const FAR_LEVEL = 0.32;
const FAR_DENSITY = 0.6; // it has 2.5 times the cells, and is barely noticed
const INVISIBLE = 0.035;
const MAX_STEP = 0.05;
const CLOCK_CHECK = 0.25;
const THE_ONE_SECONDS = 15;

const BODY = 0;
const HEAD = 1;

// Owns the canvas and the only animation loop of the page.
export class Engine {
  #frame = 0;
  #last = 0;
  #sinceClock = Infinity;
  #oneLeft = 0;

  constructor({ canvas, rng, settings, reducedMotion, onTime, onTheOne }) {
    Object.assign(this, { canvas, rng, settings, reducedMotion, onTime, onTheOne });
    this.ctx = canvas.getContext('2d', { alpha: false });
    this.time = new TimeControl();
    this.ballistics = new Ballistics({ rng });
    this.forces = new Forces(this.ballistics);
    this.sparks = new Sparks({ rng });
    this.aim = { x: 0, y: 0 };
    this.governor = new Governor();
    this.clock = new ClockOverlay({ rng });
    this.options = this.#effective();
    const grid = { cols: 0, rows: 0 };
    this.near = new RainField({ ...grid, rng, density: this.options.density });
    this.far = new RainField({ ...grid, rng, density: this.options.density * FAR_DENSITY });
    this.messages = new MessageDirector({ ...grid, rng, phrases: [] });
    this.cat = new DejaVu(grid);
    this.infection = new Infection({ cols: 0, rng });
    this.configure(settings);
  }

  #effective() {
    const now = new Date();
    return effective(this.settings, now.getHours() + now.getMinutes() / 60);
  }

  configure(settings) {
    this.settings = settings;
    this.#applyOptions();
    this.resize();
  }

  #applyOptions() {
    this.options = this.#effective();
    const { density, messages, quotes, phrases, view, pointer } = this.options;
    this.near.density = density;
    this.far.density = density * FAR_DENSITY;
    this.messages.setPhrases(messages ? [...(quotes ? QUOTES : []), ...phrases.map((text) => ({ text }))] : []);
    if (!pointer) this.forces.clear();
    if (view === '3d' && !this.reducedMotion) {
      this.tunnel ??= new Tunnel({ rng: this.rng, density });
      this.tunnel.setDensity(density * (this.governor.level === 2 ? 1 : 0.6));
    } else this.tunnel = null;
  }

  resize() {
    const { canvas, governor } = this;
    this.width = window.innerWidth;
    this.height = window.innerHeight;
    this.scale = Math.min(devicePixelRatio || 1, 2) * (governor.level === 0 ? 0.6 : 1);
    canvas.width = Math.round(this.width * this.scale);
    canvas.height = Math.round(this.height * this.scale);
    const cols = Math.ceil(this.width / CELL);
    const rows = Math.ceil(this.height / CELL);
    if (cols !== this.near.cols || rows !== this.near.rows) {
      this.near.resize(cols, rows);
      this.far.resize(Math.ceil(this.width / FAR_CELL), Math.ceil(this.height / FAR_CELL));
      this.messages.resize(cols, rows);
      this.cat.resize(cols, rows);
      this.infection.resize(cols);
    }
    this.#buildAtlases();
    this.#updateClock();
    if (this.reducedMotion) this.#still();
  }

  #buildAtlases() {
    const theme = this.#oneLeft > 0 ? THE_ONE : THEMES[this.settings.theme];
    const key = `${theme.body} ${this.scale}`;
    if (key === this.atlasKey) return;
    this.atlasKey = key;
    this.theme = theme;
    this.atlas = new Atlas(CELL, theme, this.scale);
    this.farAtlas = new Atlas(FAR_CELL, theme, this.scale);
    // Close glyphs in the 3D view are much larger than a cell.
    this.bigAtlas = new Atlas(CELL * 2.5, theme, this.scale);
  }

  #updateClock() {
    this.#sinceClock = 0;
    const now = new Date();
    const text = formatTime(now.getHours(), now.getMinutes(), this.settings.clock24);
    const key = [this.settings.clock && text, this.near.cols, this.near.rows].join();
    if (key === this.clockKey) return false;
    this.clockKey = key;
    const { cols, rows } = this.near;
    const leaving = this.clock.setMask(clockMask(this.settings.clock ? text : '', cols, rows), cols);
    // The old minute crumbles.
    if (!this.reducedMotion) for (const cell of leaving) this.sparks.drop(((cell % cols) + 0.5) * CELL, (Math.floor(cell / cols) + 0.5) * CELL);
    this.onTime(text);
    return true;
  }

  setReducedMotion(value) {
    this.reducedMotion = value;
    this.forces.clear();
    this.ballistics.clear();
    this.sparks.clear();
    this.time.release();
    this.#oneLeft = 0;
    this.onTheOne(false);
    this.stop();
    this.#applyOptions();
    this.#buildAtlases();
    this.start();
  }

  start() {
    this.stop();
    if (this.reducedMotion) {
      this.#updateClock();
      this.#still();
      this.timer = setInterval(() => this.#updateClock() && this.#still(), 1000);
      return;
    }
    this.#last = performance.now();
    this.#frame = requestAnimationFrame(this.#tick);
  }

  stop() {
    cancelAnimationFrame(this.#frame);
    clearInterval(this.timer);
  }

  #still() {
    this.clock.settle();
    this.#draw();
  }

  pointer(x, y) {
    this.aim = { x, y };
    if (this.reducedMotion) return;
    if (this.options.pointer) this.forces.pointer = { x, y };
    this.tunnel?.steer((x / this.width) * 2 - 1, (y / this.height) * 2 - 1);
  }

  pointerGone() {
    this.forces.pointer = null;
    this.tunnel?.steer(0, 0);
  }

  wave(x, y) {
    if (!this.options.pointer || this.reducedMotion) return;
    this.forces.addWave(x, y);
    this.sparks.burst(x, y, 40);
  }

  hold() {
    if (!this.options.bulletTime || this.reducedMotion) return false;
    this.time.hold();
    return true;
  }

  release() {
    this.time.release();
  }

  say(text) {
    if (!this.reducedMotion) this.messages.show(text);
  }

  quote() {
    if (this.reducedMotion) return;
    const { text, by } = QUOTES[Math.floor(this.rng() * QUOTES.length)];
    this.messages.show(text, by);
  }

  smith() {
    if (!this.reducedMotion) this.infection.start();
  }

  dejaVu() {
    if (!this.reducedMotion) this.cat.start();
  }

  theOne() {
    if (this.reducedMotion) return;
    this.#oneLeft = THE_ONE_SECONDS;
    this.#buildAtlases();
    this.forces.addWave(this.width / 2, this.height / 2);
    this.onTheOne(true);
  }

  #tick = (now) => {
    this.#frame = requestAnimationFrame(this.#tick);
    const elapsed = Math.max(0, now - this.#last);
    this.#last = now;
    const { level } = this.governor;
    this.governor.sample(elapsed);
    if (this.governor.level !== level) {
      this.#applyOptions();
      this.resize();
    }
    this.#step(Math.min(MAX_STEP, elapsed / 1000));
    this.#draw();
  };

  #step(real) {
    const dt = real * this.time.step(real);
    const falling = dt * this.options.speed;
    if (this.tunnel) this.tunnel.step(falling);
    else {
      this.near.step(falling);
      if (this.governor.level === 2) this.far.step(falling * 0.8);
    }
    this.forces.step(dt);
    // Bullets keep their own time: that is the whole point.
    this.ballistics.step(real, dt, this.time.held, this.aim, this);
    this.#chipOff(real);
    this.sparks.step(dt);
    this.clock.step(dt, this.tunnel ? () => false : (col, row) => this.near.isHeadNear(col, row));
    this.messages.step(dt);
    this.cat.step(dt);
    this.infection.step(dt);
    this.#sinceClock += real;
    if (this.#sinceClock > CLOCK_CHECK && this.#updateClock()) this.#applyOptions();
    if (this.#oneLeft > 0) {
      this.#oneLeft -= real;
      if (this.#oneLeft <= 0) {
        this.#buildAtlases();
        this.onTheOne(false);
      }
    }
  }

  // Glyphs hit by a bullet hang in the air until time restarts.
  #chipOff(real) {
    for (const bullet of this.ballistics.bullets) {
      if (this.ballistics.landed(bullet) || this.rng() > real * 26) continue;
      const { x, y } = this.ballistics.position(bullet);
      // From the edges of the cut, so the cut itself stays clean.
      for (const side of [-1, 1]) this.sparks.burst(x - bullet.ux * this.rng() * 40, y + side * (24 + this.rng() * 22), 1, 260);
    }
  }

  #draw() {
    const { ctx } = this;
    ctx.setTransform(this.scale, 0, 0, this.scale, 0, 0);
    ctx.globalAlpha = 1;
    ctx.fillStyle = '#000';
    ctx.fillRect(0, 0, this.width, this.height);
    this.#hideUnder = this.#hidden();
    if (this.tunnel) this.#drawTunnel();
    else {
      if (this.governor.level === 2) this.#drawFar();
      this.#drawNear();
    }
    this.#drawClock();
    this.#drawCat();
    this.#drawMessages();
    this.#drawSparks();
    this.#drawBullets();
    ctx.globalAlpha = 1;
  }

  #hideUnder = new Set();

  // Cells where something else is drawn on top of the rain.
  #hidden() {
    const cells = new Set(this.clock.levels.keys());
    this.cat.forEach((col, row) => cells.add(row * this.near.cols + col));
    const credit = this.messages.credit();
    if (credit) {
      const half = Math.ceil(credit.text.length / 2) + 1;
      const middle = Math.floor(this.near.cols / 2);
      for (let col = middle - half; col <= middle + half; col++) cells.add(credit.row * this.near.cols + col);
    }
    for (const { col, row, pitch } of this.messages.cells()) {
      for (let i = 0; i < pitch; i++) for (let j = 1 - pitch; j < pitch; j++) cells.add((row + j) * this.near.cols + col + i);
    }
    return cells;
  }

  // Keeps the rain quiet around the clock, so the time reads at a glance.
  #dim(x, y) {
    const { box } = this.clock;
    if (!box) return 1;
    const col = x / CELL;
    const row = y / CELL;
    return col > box.left - 2 && col < box.right + 3 && row > box.top - 2 && row < box.bottom + 3 ? 0.35 : 1;
  }

  #glyph(atlas, size, x, y, level, row, glyph) {
    const { ctx } = this;
    const at = this.forces.apply(x, y);
    if (level + at.boost < INVISIBLE) return;
    ctx.globalAlpha = Math.min(1, (level + at.boost * Math.min(1, level * 2)) * this.options.brightness);
    atlas.draw(ctx, row, at.scramble ? (glyph + this.rng()) % 1 : glyph, at.x, at.y, size);
  }

  #drawFar() {
    const { far } = this;
    far.forEach((col, row, level) => {
      const x = (col + 0.5) * FAR_CELL;
      const y = (row + 0.5) * FAR_CELL;
      if (this.#hideUnder.has(Math.floor(y / CELL) * this.near.cols + Math.floor(x / CELL))) return;
      this.#glyph(this.farAtlas, FAR_CELL, x, y, level * FAR_LEVEL * this.#dim(x, y), BODY, far.glyph(col, row));
    });
  }

  #drawNear() {
    const { near, infection } = this;
    near.forEach((col, row, level, head) => {
      if (this.#hideUnder.has(row * near.cols + col)) return;
      const x = (col + 0.5) * CELL;
      const y = (row + 0.5) * CELL;
      const shown = level * this.#dim(x, y);
      if (infection.has(col)) this.#smith(this.atlas, row, x, y, CELL, shown);
      else this.#glyph(this.atlas, CELL, x, y, shown, head ? HEAD : BODY, near.glyph(col, row));
    });
  }

  #smith(atlas, row, x, y, size, level) {
    const at = this.forces.apply(x, y);
    this.ctx.globalAlpha = level;
    atlas.drawSmith(this.ctx, row, at.x, at.y, size);
  }

  #drawTunnel() {
    const { infection, tunnel } = this;
    const infected = infection.size / Math.max(1, infection.cols);
    tunnel.forEach(this, (x, y, size, level, head, glyph, index) => {
      if (this.#hideUnder.has(Math.floor(y / CELL) * this.near.cols + Math.floor(x / CELL))) return;
      const atlas = size > CELL * 1.5 ? this.bigAtlas : this.atlas;
      const shown = level * this.#dim(x, y);
      if (infected && (index * 0.618) % 1 < infected) this.#smith(atlas, Math.floor(y / size), x, y, size, shown);
      else this.#glyph(atlas, size, x, y, shown, head ? HEAD : BODY, glyph);
    });
  }

  // A faint glow behind a glyph, so shapes read from afar.
  #backlight(col, row, alpha) {
    const { ctx } = this;
    const at = this.forces.apply((col + 0.5) * CELL, (row + 0.5) * CELL);
    ctx.globalAlpha = Math.min(1, alpha);
    ctx.fillStyle = this.theme.body;
    ctx.fillRect(at.x - CELL / 2, at.y - CELL / 2, CELL, CELL);
  }

  #drawClock() {
    const { cols } = this.near;
    for (const [cell, level] of this.clock.levels) {
      const col = cell % cols;
      const row = Math.floor(cell / cols);
      this.#backlight(col, row, level * 0.2);
      const lit = !this.tunnel && this.near.isHeadNear(col, row);
      this.#glyph(this.atlas, CELL, (col + 0.5) * CELL, (row + 0.5) * CELL, level, lit ? HEAD : BODY, this.near.glyph(col, row));
    }
  }

  #drawCat() {
    this.cat.forEach((col, row, kind) => {
      if (kind === 'body') return;
      this.#backlight(col, row, kind === 'eye' ? 0.9 : 0.25);
      this.#glyph(this.atlas, CELL, (col + 0.5) * CELL, (row + 0.5) * CELL, 1, kind === 'eye' ? HEAD : BODY, this.near.glyph(col, row));
    });
  }

  #drawMessages() {
    const { ctx } = this;
    const cells = this.messages.cells();
    if (!cells.length) return;
    ctx.save();
    ctx.fillStyle = this.theme.head;
    ctx.shadowColor = this.theme.body;
    ctx.shadowBlur = 12 * this.scale;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    for (const { col, row, pitch, char } of cells) {
      const size = CELL * pitch;
      const x = col * CELL + size / 2;
      const y = (row + 0.5) * CELL;
      const at = this.forces.apply(x, y);
      if (char === null) {
        ctx.globalAlpha = 0.8;
        this.atlas.draw(ctx, HEAD, this.rng(), at.x, at.y, size * 0.9);
      } else {
        ctx.globalAlpha = 1;
        ctx.font = fontFor(size * 0.95);
        ctx.fillText(char, at.x, at.y);
      }
    }
    const credit = this.messages.credit();
    if (credit) {
      ctx.globalAlpha = credit.level;
      ctx.fillStyle = this.theme.body;
      ctx.font = fontFor(CELL * 0.9);
      ctx.fillText(credit.text, this.width / 2, (credit.row + 0.5) * CELL);
    }
    ctx.restore();
  }

  #drawSparks() {
    this.sparks.forEach((x, y, level, glyph) => {
      this.ctx.globalAlpha = level;
      this.atlas.draw(this.ctx, level > 0.55 ? HEAD : BODY, glyph, x, y, CELL);
    });
  }

  #drawBullets() {
    const { ctx } = this;
    for (const bullet of this.ballistics.bullets) {
      if (this.ballistics.landed(bullet)) continue;
      const { x, y } = this.ballistics.position(bullet);
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(Math.atan2(bullet.uy, bullet.ux));
      // Rings of compressed air, wider as they age.
      ctx.strokeStyle = this.theme.head;
      for (let i = 0; i < 12; i++) {
        ctx.globalAlpha = 0.6 * (1 - i / 12);
        ctx.lineWidth = 2 - i * 0.12;
        ctx.beginPath();
        ctx.ellipse(-44 - i * 34, 0, 4 + i * 1.3, 11 + i * 3.6, 0, 0, Math.PI * 2);
        ctx.stroke();
      }
      ctx.globalAlpha = 1;
      const brass = ctx.createLinearGradient(0, -10, 0, 10);
      for (const [stop, color] of [[0, '#4a2c0c'], [0.25, '#e2a850'], [0.4, '#fff0c0'], [0.6, '#c98a35'], [1, '#2e1a06']]) brass.addColorStop(stop, color);
      ctx.fillStyle = brass;
      ctx.beginPath();
      ctx.moveTo(-34, -9);
      ctx.lineTo(4, -9);
      ctx.quadraticCurveTo(30, -8, 38, 0);
      ctx.quadraticCurveTo(30, 8, 4, 9);
      ctx.lineTo(-34, 9);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = 'rgb(40 22 5 / 70%)';
      ctx.fillRect(-25, -9, 3, 18);
      ctx.fillRect(-18, -9, 2, 18);
      ctx.restore();
    }
  }
}
