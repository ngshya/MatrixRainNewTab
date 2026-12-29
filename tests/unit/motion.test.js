import test from 'node:test';
import assert from 'node:assert/strict';
import { TimeControl } from '../../extension/js/core/time-control.js';
import { Forces } from '../../extension/js/core/forces.js';
import { Governor } from '../../extension/js/core/governor.js';
import { ambient } from '../../extension/js/core/ambient.js';

const run = (time, seconds) => { let scale; for (let t = 0; t < seconds; t += 1 / 60) scale = time.step(1 / 60); return scale; };

test('bullet time slows almost to a stop, snaps back, then settles', () => {
  const time = new TimeControl();
  assert.equal(time.step(0.016), 1);
  time.hold();
  assert.ok(run(time, 1) < 0.08);
  time.release();
  assert.ok(time.step(0.016) > 1.5, 'surge');
  assert.ok(Math.abs(run(time, 3) - 1) < 0.02);
});

test('releasing without a real hold does not surge', () => {
  const time = new TimeControl();
  time.release();
  assert.equal(time.step(0.016), 1);
  time.hold(); time.step(0.016); time.release();
  assert.ok(time.step(0.016) <= 1);
});

test('the pointer pushes nearby cells away and leaves the rest alone', () => {
  const forces = new Forces();
  assert.deepEqual({ ...forces.apply(100, 100) }, { x: 100, y: 100, boost: 0, scramble: false });
  forces.pointer = { x: 90, y: 100 };
  const near = { ...forces.apply(100, 100) };
  assert.ok(near.x > 100);
  assert.equal(near.y, 100);
  assert.equal(forces.apply(900, 900).x, 900);
  const centre = forces.apply(90, 100);
  assert.ok(Number.isFinite(centre.x) && Number.isFinite(centre.y));
});

test('a shockwave travels outward, scrambles what it crosses and dies', () => {
  const forces = new Forces();
  forces.addWave(0, 0);
  forces.step(0.2);
  const radius = forces.waves[0].radius;
  const hit = { ...forces.apply(radius, 0) };
  assert.ok(hit.scramble && hit.boost > 0 && hit.x > radius);
  assert.equal(forces.apply(radius + 500, 0).scramble, false);
  forces.step(0.2);
  assert.ok(forces.waves[0].radius > radius);
  for (let i = 0; i < 100; i++) forces.step(0.05);
  assert.equal(forces.waves.length, 0);
});

test('waves are capped', () => {
  const forces = new Forces();
  for (let i = 0; i < 50; i++) forces.addWave(i, i);
  assert.ok(forces.waves.length <= 4);
});

test('the governor lowers quality only when frames are slow for a while', () => {
  const governor = new Governor();
  for (let i = 0; i < 600; i++) governor.sample(16.7);
  assert.equal(governor.level, 2);
  governor.sample(5000);
  assert.equal(governor.level, 2, 'a paused tab is not a slow tab');
  for (let i = 0; i < 200; i++) governor.sample(40);
  assert.equal(governor.level, 1);
  for (let i = 0; i < 1000; i++) governor.sample(40);
  assert.equal(governor.level, 0);
});

test('it rains harder at night', () => {
  const night = ambient(2), noon = ambient(14);
  assert.ok(night.density > noon.density && night.brightness > noon.brightness);
  assert.equal(night.density, 1);
  for (let h = 0; h < 24; h += 0.5) for (const v of Object.values(ambient(h))) assert.ok(v >= 0.5 && v <= 1);
  assert.ok(Math.abs(ambient(0).density - ambient(24).density) < 1e-9);
});
