import test from 'node:test';
import assert from 'node:assert/strict';
import { createRng } from '../../extension/js/core/rng.js';
import { Ballistics } from '../../extension/js/core/ballistics.js';
import { Sparks } from '../../extension/js/core/sparks.js';
import { QUOTES } from '../../extension/js/core/quotes.js';

const target = { x: 640, y: 300 };
const make = () => new Ballistics({ rng: createRng(3) });
const view = { width: 1280, height: 800 };
const FRAME = 1 / 60;
const shift = (b, x, y) => { const out = { x, y, boost: 0 }; b.displace(x, y, out); return out; };

test('a shot is fired only while time is held, and another follows', () => {
  const b = make();
  for (let i = 0; i < 300; i++) b.step(FRAME, FRAME, false, target, view);
  assert.equal(b.bullets.length, 0);
  let shots = 0, before = 0;
  for (let i = 0; i < 60 * 6; i++) {
    b.step(FRAME, FRAME * 0.04, true, target, view);
    if (b.fired > before) { shots++; before = b.fired; }
  }
  assert.ok(shots >= 2 && shots <= 6, String(shots));
});

test('the bullet ignores slow time and flies through the target', () => {
  const b = make();
  b.fire(target, view);
  const [bullet] = b.bullets;
  let closest = Infinity, frames = 0;
  while (!b.landed(bullet) && frames < 600) {
    b.step(FRAME, 0, false, target, view);
    const { x, y } = b.position(bullet);
    closest = Math.min(closest, Math.hypot(x - target.x, y - target.y));
    frames++;
  }
  assert.ok(closest < 20, String(closest));
  assert.ok(frames / 60 < 2, 'crosses in under two seconds even with the world frozen');
});

test('it opens a gap in the rain, which heals only as the world moves on', () => {
  const b = make();
  b.fire(target, view);
  const [bullet] = b.bullets;
  assert.deepEqual(shift(b, 640, 300), { x: 640, y: 300, boost: 0 }, 'nothing before it arrives');
  while (!b.landed(bullet)) b.step(FRAME, 0, false, target, view);
  // Sample across the path: no glyph may remain close to it.
  const gap = () => Math.min(...Array.from({ length: 81 }, (_, i) => {
    const p = shift(b, target.x - bullet.uy * (i - 40.5), target.y + bullet.ux * (i - 40.5));
    return Math.hypot(p.x - target.x, p.y - target.y);
  }));
  assert.ok(gap() > 7, String(gap()));
  assert.equal(shift(b, 640, 700).y, 700, 'far away nothing moves');
  for (let i = 0; i < 60; i++) b.step(FRAME, 0, false, target, view);
  assert.ok(gap() > 7, 'still open while the world stands still');
  for (let i = 0; i < 120; i++) b.step(FRAME, FRAME, false, target, view);
  assert.equal(b.bullets.length, 0);
  assert.equal(shift(b, 640, 301).y, 301);
});

test('it comes from afar: it grows along the way, and so does its cut', () => {
  const b = make();
  b.fire(target, view);
  const [bullet] = b.bullets;
  assert.ok(b.scaleAt(bullet, bullet.total * 0.9) > b.scaleAt(bullet, bullet.total * 0.1) * 1.8);
  assert.ok(b.scaleAt(bullet, 0) > 0.2 && b.scaleAt(bullet, bullet.total) < 3);
});

test('the shockwave lights a V that opens behind the tip and fades, nothing ahead of it', () => {
  const b = make();
  b.fire(target, view);
  const [bullet] = b.bullets;
  while (bullet.travelled < bullet.total / 2) b.step(FRAME, 0, false, target, view);
  const { x, y } = b.position(bullet);
  const glow = (behind, across) => b.glow(x - bullet.ux * behind - bullet.uy * across, y - bullet.uy * behind + bullet.ux * across);
  assert.equal(glow(-60, 0), 0);
  const peak = (behind) => { let best = 0; for (let d = 0; d < 300; d++) if (glow(behind, d) > glow(behind, best)) best = d; return best; };
  assert.ok(peak(100) > 10 && peak(300) > peak(100) * 2, `${peak(100)} ${peak(300)}`);
  assert.ok(glow(100, peak(100)) > glow(400, peak(400)));
  assert.ok(Math.abs(glow(200, 50) - glow(200, -50)) < 1e-9, 'symmetric');
  assert.equal(glow(100, 400), 0);
  for (let d = -300; d < 300; d += 7) for (let k = 0; k < 900; k += 50) assert.ok(glow(k, d) >= 0 && glow(k, d) <= 1);
  while (!b.landed(bullet)) b.step(FRAME, 0, false, target, view);
  assert.equal(b.glow(x, y), 0);
});

test('glowBox contains everything the shockwave lights', () => {
  const b = make();
  assert.equal(b.glowBox(), null);
  for (let shot = 0; shot < 12; shot++) {
    b.clear();
    b.fire(target, view);
    for (let i = 0; i < 40 + shot * 2; i++) b.step(FRAME, 0, false, target, view);
    const box = b.glowBox();
    for (let x = -400; x < 1700; x += 23) {
      for (let y = -400; y < 1200; y += 23) {
        if (b.glow(x, y) > 0) assert.ok(x >= box.left && x <= box.right && y >= box.top && y <= box.bottom);
      }
    }
  }
});

test('sparks fly, fall, fade and stay bounded', () => {
  const sparks = new Sparks({ rng: createRng(1) });
  sparks.burst(100, 100, 30);
  const mean = () => { let y = 0, n = 0; sparks.forEach((_x, sy) => { y += sy; n++; }); return n ? y / n : 0; };
  sparks.step(0);
  assert.equal(mean(), 100);
  for (let i = 0; i < 40; i++) sparks.step(FRAME);
  sparks.forEach((x, y, level, glyph) => assert.ok(level > 0 && level <= 1 && glyph >= 0 && glyph < 1));
  assert.ok(mean() > 100, 'gravity');
  for (let i = 0; i < 300; i++) sparks.step(FRAME);
  assert.equal(sparks.size, 0);
  for (let i = 0; i < 100; i++) sparks.burst(0, 0, 50);
  assert.ok(sparks.size <= 500);
});

test('the quotes are short, unique, and credited', () => {
  assert.ok(QUOTES.length >= 24);
  assert.equal(new Set(QUOTES.map((q) => q.text.toLowerCase())).size, QUOTES.length);
  for (const { text, by } of QUOTES) assert.ok(text.length <= 60 && by, text);
  assert.ok(QUOTES.some((q) => q.text === 'What do you think I am? Human?' && q.by === 'The Architect'));
  for (const word of ['rabbit', 'wake up', 'spoon', 'human']) assert.ok(QUOTES.some((q) => q.text.toLowerCase().includes(word)), word);
});
