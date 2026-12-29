import test from 'node:test';
import assert from 'node:assert/strict';
import { createRng } from '../../extension/js/core/rng.js';
import { RainField } from '../../extension/js/core/rain.js';

const make = (options = {}) => new RainField({ cols: 60, rows: 40, density: 1, rng: createRng(1), ...options });
const lit = (field) => { let n = 0; field.forEach(() => n++); return n; };

test('the rng is seeded and uniform enough', () => {
  const a = createRng(5), b = createRng(5);
  let sum = 0;
  for (let i = 0; i < 1000; i++) { const v = a(); assert.equal(v, b()); assert.ok(v >= 0 && v < 1); sum += v; }
  assert.ok(Math.abs(sum / 1000 - 0.5) < 0.05);
});

test('it is already raining at the first frame', () => assert.ok(lit(make()) > 200));

test('cells stay inside the grid with a level between 0 and 1', () => {
  const field = make();
  for (let i = 0; i < 300; i++) {
    field.step(0.05);
    field.forEach((col, row, level) => {
      assert.ok(col >= 0 && col < 60 && row >= 0 && row < 40);
      assert.ok(level > 0 && level <= 1);
    });
  }
  assert.ok(lit(field) > 100, 'streams come back after leaving the screen');
});

test('heads are brighter than the cell right behind them', () => {
  const field = make();
  const levels = new Map(), heads = [];
  field.forEach((col, row, level, head) => { levels.set(`${col},${row}`, level); if (head) heads.push([col, row, level]); });
  assert.ok(heads.length > 10);
  const behind = heads.filter(([col, row, level]) => level > (levels.get(`${col},${row - 1}`) ?? 0));
  assert.ok(behind.length / heads.length > 0.9);
});

test('streams fall at very different, uneven speeds, some columns busier than others', () => {
  const field = make();
  const speeds = field.streams.map((s) => s.speed);
  assert.ok(Math.max(...speeds) / Math.min(...speeds) > 6);
  const perColumn = new Set(Array.from({ length: 60 }, (_, col) => field.streams.filter((s) => s.col === col).length));
  assert.ok(perColumn.size > 1 && !perColumn.has(0));
  // Same stream, equal intervals, different distances.
  const long = new RainField({ cols: 60, rows: 4000, density: 1, rng: createRng(1) });
  const stream = long.streams.find((s) => s.y > 0 && s.y < 1000);
  const steps = [];
  for (let i = 0; i < 60; i++) { const y = stream.y; long.step(0.1); steps.push(stream.y - y); }
  assert.ok(steps.every((d) => d >= 0), 'never upwards');
  assert.ok(Math.max(...steps) > Math.min(...steps) * 1.3);
});

test('no motion when time does not advance', () => {
  const field = make();
  const shot = () => { const out = []; field.forEach((...cell) => out.push(cell.join())); return out; };
  const before = shot();
  field.step(0);
  assert.deepEqual(shot(), before);
});

test('density changes how much it rains', () => {
  const average = (density) => { const f = make({ density }); let n = 0; for (let i = 0; i < 400; i++) { f.step(0.05); n += lit(f); } return n; };
  assert.ok(average(0.2) < average(1) * 0.7);
});

test('resizing keeps the streams that still fit', () => {
  const field = make();
  const column = () => { const out = []; field.forEach((col, row, level) => col === 10 && out.push([row, level])); return out; };
  const before = column();
  field.resize(80, 40);
  assert.deepEqual(column(), before);
  field.resize(5, 5);
  field.forEach((col, row) => assert.ok(col < 5 && row < 5));
  field.resize(0, 0);
  field.step(0.1);
  assert.equal(lit(field), 0);
});
