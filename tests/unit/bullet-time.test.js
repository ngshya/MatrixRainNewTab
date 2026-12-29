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

test('it leaves a straight cut of even width, which closes only as the world moves on', () => {
  const b = make();
  assert.deepEqual(b.cuts(), []);
  b.fire(target, view);
  const [bullet] = b.bullets;
  for (let i = 0; i < 20; i++) b.step(FRAME, 0, false, target, view);
  const [early] = b.cuts();
  const tip = b.position(bullet);
  assert.ok(Math.hypot(early.x2 - tip.x, early.y2 - tip.y) < 1e-9, 'it ends at the bullet');
  while (!b.landed(bullet)) b.step(FRAME, 0, false, target, view);
  const [open] = b.cuts();
  assert.equal(open.width, early.width);
  assert.ok(open.width > 12 && open.width < 40);
  assert.ok(Math.min(open.x1, open.x2) <= 0 && Math.max(open.x1, open.x2) >= view.width, 'edge to edge');
  const distance = Math.abs((target.x - open.x1) * (open.y2 - open.y1) - (target.y - open.y1) * (open.x2 - open.x1)) / Math.hypot(open.x2 - open.x1, open.y2 - open.y1);
  assert.ok(distance < 1e-6, 'through the target');
  for (let i = 0; i < 60; i++) b.step(FRAME, 0, false, target, view);
  assert.deepEqual(b.cuts(), [open], 'still open while the world stands still');
  for (let i = 0; i < 24; i++) b.step(FRAME, FRAME, false, target, view);
  assert.ok(b.cuts()[0].width < open.width);
  for (let i = 0; i < 60; i++) b.step(FRAME, FRAME, false, target, view);
  assert.deepEqual(b.cuts(), []);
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
