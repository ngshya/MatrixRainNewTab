import test from 'node:test';
import assert from 'node:assert/strict';
import { createRng } from '../../extension/js/core/rng.js';
import { Tunnel } from '../../extension/js/core/tunnel.js';

const view = { width: 1440, height: 900 };
const make = () => new Tunnel({ rng: createRng(1), density: 1 });

test('glyphs are projected far to near, with finite size and level', () => {
  const tunnel = make();
  for (let i = 0; i < 200; i++) tunnel.step(0.05);
  let last = 0, count = 0;
  tunnel.forEach(view, (x, y, size, level) => {
    assert.ok(Number.isFinite(x) && Number.isFinite(y));
    assert.ok(size > 0 && size < 260 && level > 0 && level <= 1);
    assert.ok(size >= last - 1e-9, 'painter order');
    last = size; count++;
  });
  assert.ok(count > 300 && count < 6000, String(count));
});

test('moving forward makes things grow, steering shifts the view', () => {
  const tunnel = make();
  const mean = () => { let sx = 0, n = 0; tunnel.forEach(view, (x) => { sx += x; n++; }); return sx / n; };
  const centred = mean();
  tunnel.steer(1, 0);
  for (let i = 0; i < 20; i++) tunnel.step(0.001);
  assert.ok(mean() < centred);
  const z = tunnel.streams.at(-1).z;
  assert.ok(tunnel.streams[0].z >= z, 'sorted');
});
