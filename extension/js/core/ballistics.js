const SPEED = 1150;
const FIRST_SHOT = 0.45;
const MARGIN = 140;
const REACH = 92;
const GAP = 24;
const HEAL = 0.8;
const MAX_ANGLE = 0.2;
const CONE = 0.36; // how fast the shockwave opens
const CONE_WIDTH = 15;
const CONE_LENGTH = 620;

// Bullets live in real time while the rain is in slow motion. Each one leaves a
// cut along its path, which closes in the time of the rain. The bullet itself is
// never drawn: only what it does to the code around it. CSS pixels, seconds.
export class Ballistics {
  bullets = [];
  fired = 0;
  #wait = FIRST_SHOT;

  constructor({ rng }) {
    this.rng = rng;
  }

  clear() {
    this.bullets = [];
  }

  fire(target, { width }) {
    const { rng } = this;
    const side = rng() < 0.5 ? 1 : -1;
    const angle = (rng() * 2 - 1) * MAX_ANGLE;
    const ux = Math.cos(angle) * side;
    const uy = Math.sin(angle);
    const before = ((side > 0 ? target.x : width - target.x) + MARGIN) / Math.abs(ux);
    this.bullets.push({ x: target.x - ux * before, y: target.y - uy * before, ux, uy, travelled: 0, total: (width + 2 * MARGIN) / Math.abs(ux), healed: 0 });
    this.fired++;
  }

  position({ x, y, ux, uy, travelled }) {
    return { x: x + ux * travelled, y: y + uy * travelled };
  }

  // Fired from the depth of the screen towards the viewer.
  scaleAt({ total }, along) {
    return 0.45 + 1.15 * Math.min(1, Math.max(0, along / total));
  }

  landed(bullet) {
    return bullet.travelled >= bullet.total;
  }

  step(real, world, held, target, view) {
    if (!held) this.#wait = FIRST_SHOT;
    else {
      this.#wait -= real;
      if (this.#wait <= 0) {
        this.fire(target, view);
        this.#wait = 1.3 + this.rng() * 0.9;
      }
    }
    for (const bullet of this.bullets) {
      bullet.travelled += SPEED * real;
      bullet.healed += world;
    }
    this.bullets = this.bullets.filter((bullet) => !this.landed(bullet) || bullet.healed < HEAL);
  }

  // How much the shockwave lights up the point x, y, from 0 to 1.
  glow(x, y) {
    let total = 0;
    for (const bullet of this.bullets) {
      if (this.landed(bullet)) continue;
      const { x: x0, y: y0, ux, uy, travelled } = bullet;
      const behind = travelled - (x - x0) * ux - (y - y0) * uy;
      if (behind < 0 || behind > CONE_LENGTH) continue;
      const distance = Math.abs((y - y0) * ux - (x - x0) * uy);
      const width = (CONE_WIDTH + behind * 0.05) * this.scaleAt(bullet, travelled);
      // A bright front, and a fainter echo inside it.
      for (let echo = 0; echo < 2; echo++) {
        const start = behind - echo * 110;
        if (start < 0) break;
        const closeness = 1 - Math.abs(distance - start * CONE) / width;
        if (closeness > 0) total += 1.25 * closeness * (1 - behind / CONE_LENGTH) ** 1.3 / (1 + echo * 1.2);
      }
    }
    return Math.min(1, total);
  }

  // The area where glow() can be more than zero, or null.
  glowBox() {
    let box = null;
    for (const bullet of this.bullets) {
      if (this.landed(bullet)) continue;
      const { x, y } = this.position(bullet);
      const { ux, uy } = bullet;
      const spread = CONE_LENGTH * CONE + (CONE_WIDTH + CONE_LENGTH * 0.05) * this.scaleAt(bullet, bullet.travelled);
      const tip = CONE_WIDTH * 2;
      const xs = [x - tip, x + tip];
      const ys = [y - tip, y + tip];
      for (const side of [-1, 1]) {
        xs.push(x - ux * CONE_LENGTH - uy * spread * side);
        ys.push(y - uy * CONE_LENGTH + ux * spread * side);
      }
      box = {
        left: Math.min(box?.left ?? Infinity, ...xs),
        right: Math.max(box?.right ?? -Infinity, ...xs),
        top: Math.min(box?.top ?? Infinity, ...ys),
        bottom: Math.max(box?.bottom ?? -Infinity, ...ys),
      };
    }
    return box;
  }

  // Adds to out the push received by a glyph whose resting place is x, y.
  displace(x, y, out) {
    for (const bullet of this.bullets) {
      const { x: x0, y: y0, ux, uy, travelled, healed } = bullet;
      if (healed >= HEAL) continue;
      const along = (x - x0) * ux + (y - y0) * uy;
      const behind = travelled - along;
      if (along < 0 || behind < 0) continue;
      const across = (y - y0) * ux - (x - x0) * uy;
      const distance = Math.abs(across);
      const scale = this.scaleAt(bullet, along);
      const reach = REACH * scale;
      if (distance >= reach) continue;
      const strength = Math.min(1, behind / 40) * (1 - healed / HEAL);
      // Ripples of air right behind the bullet, then a clean cut.
      const ripple = 0.9 * Math.sin(behind / (15 * scale)) * Math.exp(-behind / 420);
      const push = GAP * scale * strength * (1 + ripple) * (1 - distance / reach) * (across < 0 ? -1 : 1);
      out.x -= uy * push;
      out.y += ux * push;
      out.boost += 0.6 * strength * (1 - distance / reach) * Math.exp(-behind / 420);
    }
  }
}
