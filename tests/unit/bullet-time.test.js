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

const fly = (b, bullet) => { while (!b.landed(bullet)) b.step(FRAME, 0, false, target, view); };
const wait = (b, seconds, world = 0) => { for (let i = 0; i < seconds * 60; i++) b.step(FRAME, FRAME * world, false, target, view); };

test('the world holds together for a moment, then its halves slide along the cut', () => {
  const b = make();
  b.fire(target, view);
  const [bullet] = b.bullets;
  assert.equal(b.slip(bullet), 0);
  fly(b, bullet);
  assert.equal(b.slip(bullet), 0, 'a beat of silence');
  let last = 0;
  for (let i = 0; i < 90; i++) {
    b.step(FRAME, 0, false, target, view);
    assert.ok(Math.abs(b.slip(bullet)) >= Math.abs(last) - 1e-9, 'never springs back');
    last = b.slip(bullet);
  }
  assert.ok(Math.abs(last) >= 30 && Math.abs(last) <= 60, String(last));
  wait(b, 2);
  assert.equal(b.slip(bullet), last, 'still open while the world stands still');
  wait(b, 0.4, 1);
  assert.ok(Math.abs(b.slip(bullet)) < Math.abs(last));
  wait(b, 1, 1);
  assert.equal(b.bullets.length, 0, 'whole again');
});

test('every cut is a clear diagonal', () => {
  const b = make();
  for (let i = 0; i < 40; i++) {
    b.clear();
    b.fire(target, view);
    const slope = Math.abs(b.bullets[0].uy);
    assert.ok(slope > 0.1 && slope < 0.45, String(slope));
  }
});

test('light flashes from the crack, then only an ember is left until it closes', () => {
  const b = make();
  b.fire(target, view);
  const [bullet] = b.bullets;
  assert.equal(b.leak(bullet), 0);
  fly(b, bullet);
  let flash = 0;
  for (let i = 0; i < 20; i++) {
    wait(b, FRAME);
    flash = Math.max(flash, b.leak(bullet));
  }
  assert.ok(flash > 0.5 && flash <= 1, String(flash));
  wait(b, 2);
  const open = b.leak(bullet);
  assert.ok(open > 0.05 && open < 0.2, String(open));
  wait(b, 0.4, 1);
  assert.ok(b.leak(bullet) < open);
});

test('the halves can slide either way', () => {
  const b = make();
  const signs = new Set();
  for (let i = 0; i < 20; i++) {
    b.clear();
    b.fire(target, view);
    fly(b, b.bullets[0]);
    wait(b, 1);
    signs.add(Math.sign(b.slip(b.bullets[0])));
  }
  assert.deepEqual([...signs].sort(), [-1, 1]);
});

test('however long time is held, only a few cuts stay open', () => {
  const b = make();
  for (let i = 0; i < 60 * 30; i++) {
    b.step(FRAME, 0, true, target, view);
    assert.ok(b.bullets.length <= 5, String(b.bullets.length));
  }
  assert.ok(b.fired > 10);
});

test('light runs along the path: straight, brightest at the tip, dark ahead', () => {
  const b = make();
  b.fire(target, view);
  const [bullet] = b.bullets;
  while (bullet.travelled < bullet.total * 0.6) b.step(FRAME, 0, false, target, view);
  assert.equal(b.heat(bullet, -5, 0), 0);
  assert.ok(b.heat(bullet, 5, 0) > 0.9);
  assert.ok(b.heat(bullet, 200, 0) < b.heat(bullet, 50, 0));
  assert.ok(b.heat(bullet, 50, 15) < b.heat(bullet, 50, 0));
  assert.equal(b.heat(bullet, 50, 15), b.heat(bullet, 50, -15));
  assert.equal(b.heat(bullet, 50, 200), 0);
  assert.ok(b.heat(bullet, 3, 25) < b.heat(bullet, 60, 25), 'a pointed tip');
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

test('the quotes are many, short, unique, and do not say who speaks', () => {
  assert.ok(QUOTES.length >= 60, String(QUOTES.length));
  assert.equal(new Set(QUOTES.map((text) => text.toLowerCase())).size, QUOTES.length);
  for (const text of QUOTES) assert.ok(typeof text === 'string' && text.length <= 60, JSON.stringify(text));
  for (const word of ['rabbit', 'wake up', 'spoon', 'human', 'inevitab']) assert.ok(QUOTES.some((text) => text.toLowerCase().includes(word)), word);
});
