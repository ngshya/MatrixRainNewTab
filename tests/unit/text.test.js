import test from 'node:test';
import assert from 'node:assert/strict';
import { createRng } from '../../extension/js/core/rng.js';
import { TypedDecoder } from '../../extension/js/core/decode.js';
import { KONAMI, createSequence } from '../../extension/js/core/sequence.js';

test('new characters are scrambled, then resolve; earlier ones stay', () => {
  const decoder = new TypedDecoder({ rng: createRng(1), duration: 200 });
  decoder.update('a', 0);
  assert.equal(decoder.display(300), 'a');
  decoder.update('ab', 300);
  const shown = decoder.display(310);
  assert.equal(shown.length, 2);
  assert.equal(shown[0], 'a');
  assert.equal(decoder.done(310), false);
  assert.equal(decoder.display(500), 'ab');
  assert.equal(decoder.done(500), true);
});

test('deleting does not scramble, spaces are preserved', () => {
  const decoder = new TypedDecoder({ rng: createRng(1), duration: 200 });
  decoder.update('a b', 0);
  assert.equal(decoder.display(1)[1], ' ');
  decoder.display(300);
  decoder.update('a ', 300);
  assert.equal(decoder.display(301), 'a ');
});

test('inserting in the middle only scrambles the new part', () => {
  const decoder = new TypedDecoder({ rng: () => 0, duration: 200 });
  decoder.update('acd', 0);
  decoder.update('aXcd', 1000);
  const shown = decoder.display(1001);
  assert.equal(shown[0] + shown.slice(2), 'acd');
});

test('the Konami code is recognised, even after a false start', () => {
  const feed = createSequence(KONAMI);
  const keys = ['ArrowUp', ...KONAMI];
  assert.deepEqual(keys.map(feed).filter(Boolean).length, 1);
  assert.equal(feed('ArrowUp'), false);
  assert.equal(KONAMI.map((k) => (k.length === 1 ? k.toUpperCase() : k)).map(feed).at(-1), true);
});
