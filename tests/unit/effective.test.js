import test from 'node:test';
import assert from 'node:assert/strict';
import { effective } from '../../extension/js/core/effective.js';
import { DEFAULTS } from '../../extension/js/core/settings.js';

test('the red pill applies the settings as they are', () => {
  const out = effective({ ...DEFAULTS, ambient: false }, 14);
  assert.equal(out.density, DEFAULTS.density);
  assert.equal(out.speed, 1);
  assert.equal(out.brightness, 1);
  assert.ok(out.pointer && out.bulletTime && out.messages && out.easterEggs);
});

test('the blue pill is calm, whatever the settings', () => {
  const red = effective(DEFAULTS, 2), blue = effective({ ...DEFAULTS, pill: 'blue' }, 2);
  assert.ok(blue.speed < red.speed && blue.density < red.density);
  for (const key of ['pointer', 'bulletTime', 'messages', 'easterEggs']) assert.equal(blue[key], false, key);
  assert.equal(blue.clock, true);
});

test('the time of day matters only when enabled', () => {
  assert.ok(effective(DEFAULTS, 14).density < effective(DEFAULTS, 2).density);
  const off = { ...DEFAULTS, ambient: false };
  assert.deepEqual(effective(off, 14), effective(off, 2));
});
