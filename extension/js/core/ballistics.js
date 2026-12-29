const SPEED = 1150;
const FIRST_SHOT = 0.45;
const MARGIN = 140;
const WIDTH = 32;
const HEAL = 0.8;
const MAX_ANGLE = 0.2;

// Bullets live in real time while the rain is in slow motion. Each one leaves a
// straight cut along its path, which closes in the time of the rain. The bullet
// itself is never drawn. CSS pixels, seconds.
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
      bullet.travelled = Math.min(bullet.total, bullet.travelled + SPEED * real);
      bullet.healed += world;
    }
    this.bullets = this.bullets.filter((bullet) => !this.landed(bullet) || bullet.healed < HEAL);
  }

  // The open cuts, each from where the bullet came in to where it is now.
  cuts() {
    return this.bullets.filter(({ healed }) => healed < HEAL).map((bullet) => {
      const { x, y } = this.position(bullet);
      return { x1: bullet.x, y1: bullet.y, x2: x, y2: y, width: WIDTH * (1 - bullet.healed / HEAL) };
    });
  }
}
