import test from 'node:test';
import assert from 'node:assert/strict';
import { createRng } from '../../extension/js/core/rng.js';
import { Ballistics } from '../../extension/js/core/ballistics.js';
import { forEachBulletGlyph, forEachWakeGlyph } from '../../extension/js/core/bullet-shape.js';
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

test('the bullet is a solid made of glyphs: pointed, lit from above, spinning', () => {
  const shape = (spin) => { const out = []; forEachBulletGlyph(spin, (along, across, light, glyph) => out.push({ along, across, light, glyph })); return out; };
  const points = shape(0);
  assert.ok(points.length > 120 && points.length < 500, String(points.length));
  const width = (from, to) => Math.max(...points.filter((p) => p.along >= from && p.along < to).map((p) => Math.abs(p.across)));
  assert.ok(width(0.4, 0.51) < width(-0.4, 0) * 0.6, 'the nose tapers');
  for (const p of points) assert.ok(Math.abs(p.along) <= 0.5 && p.light >= 0 && p.light <= 1 && p.glyph >= 0 && p.glyph < 1);
  const mean = (list) => list.reduce((sum, p) => sum + p.light, 0) / list.length;
  assert.ok(mean(points.filter((p) => p.across < 0)) > mean(points.filter((p) => p.across > 0)));
  assert.notDeepEqual(shape(0.3), points);
});

test('the wake is rings of glyphs that widen and fade behind it', () => {
  const rings = new Map();
  forEachWakeGlyph(0, (behind, across, level, glyph, ring) => {
    assert.ok(behind > 0 && level > 0 && level < 1 && glyph >= 0 && glyph < 1);
    const r = rings.get(ring) ?? { size: 0, level };
    r.size = Math.max(r.size, Math.abs(across));
    rings.set(ring, r);
  });
  const list = [...rings.values()];
  assert.ok(list.length >= 5);
  assert.ok(list.at(-1).size > list[0].size && list.at(-1).level < list[0].level);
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
