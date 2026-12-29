import test from 'node:test';
import assert from 'node:assert/strict';
import { createRng } from '../../extension/js/core/rng.js';
import { ClockOverlay, clockMask, formatTime } from '../../extension/js/core/clock.js';
import { MessageDirector } from '../../extension/js/core/messages.js';
import { DejaVu } from '../../extension/js/core/dejavu.js';
import { Infection } from '../../extension/js/core/infection.js';
import { rollEasterEgg } from '../../extension/js/core/easter.js';

test('formatTime', () => {
  assert.equal(formatTime(9, 5, true), '09:05');
  assert.equal(formatTime(0, 0, false), '12:00');
  assert.equal(formatTime(13, 7, false), '1:07');
  assert.equal(formatTime(12, 30, false), '12:30');
});

test('the clock mask draws distinct digits, centred and in bounds', () => {
  const shapes = new Set();
  for (let d = 0; d < 10; d++) shapes.add([...clockMask(String(d), 40, 40).cells].join());
  assert.equal(shapes.size, 10);
  const { cells, box } = clockMask('12:34', 90, 56);
  for (const index of cells) assert.ok(index >= 0 && index < 90 * 56);
  assert.ok(Math.abs((box.left + box.right) / 2 - 44.5) <= 1);
  assert.ok(box.right - box.left > 40, 'scales up when there is room');
  assert.equal(clockMask('12:34', 10, 5).cells.size, 0, 'hidden when it cannot fit');
});

test('the clock emerges over time and old digits fade out', () => {
  const clock = new ClockOverlay({ rng: createRng(3) });
  const none = () => -1;
  clock.setMask(clockMask('11:11', 90, 56), 90);
  assert.equal(clock.count(), 0);
  clock.step(0.1, none);
  const early = clock.count();
  for (let i = 0; i < 60; i++) clock.step(0.05, none);
  assert.ok(early < clock.count());
  assert.deepEqual(new Set(clock.levels.keys()), clockMask('11:11', 90, 56).cells);
  clock.setMask(clockMask('22:22', 90, 56), 90);
  for (let i = 0; i < 100; i++) clock.step(0.05, none);
  assert.deepEqual(new Set(clock.levels.keys()), clockMask('22:22', 90, 56).cells);
});

test('falling rain lights the clock, and settle shows it at once', () => {
  const clock = new ClockOverlay({ rng: () => 0.999999 });
  const mask = clockMask('11:11', 90, 56);
  clock.setMask(mask, 90);
  const [first] = mask.cells;
  clock.step(0.01, (col) => (col === first % 90 ? Math.floor(first / 90) : -1));
  assert.ok(clock.levels.has(first));
  clock.settle();
  assert.equal(clock.count(), mask.cells.size);
});

const advance = (item, seconds, dt = 0.05) => { for (let t = 0; t < seconds; t += dt) item.step(dt); };

test('messages form, hold, dissolve and come back', () => {
  const director = new MessageDirector({ rng: createRng(2), phrases: ['Wake up'], cols: 90, rows: 56 });
  assert.equal(director.cells().length, 0);
  director.show('Hi you');
  director.step(0.01);
  assert.ok(director.cells().some((c) => c.char === null), 'scrambled at first');
  advance(director, 3);
  assert.equal(director.cells().map((c) => c.char).join(''), 'Hiyou');
  assert.ok(director.covers(director.cells()[0].col, director.cells()[0].row));
  advance(director, 6);
  assert.equal(director.cells().length, 0);
  let seen = false;
  for (let i = 0; i < 2000 && !seen; i++) { director.step(0.05); seen = director.cells().length > 0; }
  assert.ok(seen, 'the next one arrives by itself');
});

test('messages that do not fit, or no phrases, never show', () => {
  const small = new MessageDirector({ rng: createRng(2), phrases: ['far too long to fit here'], cols: 10, rows: 20 });
  assert.equal(small.show('far too long to fit here'), false);
  advance(small, 120);
  assert.equal(small.cells().length, 0);
  const empty = new MessageDirector({ rng: createRng(2), phrases: [], cols: 90, rows: 50 });
  advance(empty, 120);
  assert.equal(empty.cells().length, 0);
});

test('full Unicode characters are not split', () => {
  const director = new MessageDirector({ rng: createRng(2), phrases: [], cols: 90, rows: 50 });
  director.show('你好𝕏');
  advance(director, 3);
  assert.deepEqual(director.cells().map((c) => c.char), ['你', '好', '𝕏']);
});

test('the cat crosses twice, identically, then leaves', () => {
  const cat = new DejaVu({ cols: 90, rows: 50 });
  assert.equal(cat.active, false);
  cat.start();
  const passes = [];
  let visible = false;
  for (let i = 0; i < 400; i++) {
    cat.step(0.05);
    let count = 0;
    cat.forEach((col, row, kind) => { count++; assert.ok(col >= 0 && col < 90 && row >= 0 && row < 50); assert.ok(['body', 'edge', 'eye'].includes(kind)); });
    if (count && !visible) passes.push(0);
    if (count) passes[passes.length - 1] = Math.max(passes.at(-1), count);
    visible = count > 0;
  }
  assert.equal(passes.length, 2);
  assert.equal(passes[0], passes[1]);
  assert.equal(cat.active, false);
});

test('the infection spreads to neighbours, stays bounded and clears', () => {
  const infection = new Infection({ cols: 50, rng: createRng(4) });
  infection.start();
  assert.equal(infection.size, 1);
  advance(infection, 3);
  assert.ok(infection.size > 3 && infection.size <= 20);
  const cols = [...Array(50).keys()].filter((c) => infection.has(c));
  assert.equal(cols.at(-1) - cols[0] + 1, cols.length, 'contiguous');
  advance(infection, 20);
  assert.equal(infection.size, 0);
});

test('easter eggs are rare and scheduled shortly after opening', () => {
  const rng = createRng(9);
  const eggs = Array.from({ length: 5000 }, () => rollEasterEgg(rng)).filter(Boolean);
  assert.ok(eggs.length > 200 && eggs.length < 600);
  assert.deepEqual(new Set(eggs.map((e) => e.type)), new Set(['smith', 'dejavu']));
  for (const egg of eggs) assert.ok(egg.after >= 5 && egg.after <= 20);
});
