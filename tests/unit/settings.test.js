import test from 'node:test';
import assert from 'node:assert/strict';
import { DEFAULTS, sanitize } from '../../extension/js/core/settings.js';

test('missing or corrupt settings fall back to defaults', () => {
  for (const raw of [undefined, null, 42, 'x', [], {}]) assert.deepEqual(sanitize(raw), DEFAULTS);
  assert.deepEqual(sanitize({ theme: 'nope', speed: 'fast', clock: 'yes', pill: 'green', view: 4, phrases: 'x', links: {} }), DEFAULTS);
});

test('valid values survive and unknown keys are dropped', () => {
  const out = sanitize({ theme: 'amber', speed: 2, clock: false, pill: 'blue', view: '3d', evil: 1 });
  assert.equal(out.theme, 'amber');
  assert.equal(out.speed, 2);
  assert.equal(out.clock, false);
  assert.equal(out.pill, 'blue');
  assert.equal(out.view, '3d');
  assert.ok(!('evil' in out));
});

test('numbers are clamped', () => {
  assert.equal(sanitize({ speed: 99 }).speed, 3);
  assert.equal(sanitize({ speed: 0 }).speed, 0.25);
  assert.equal(sanitize({ density: -1 }).density, 0.2);
  assert.equal(sanitize({ speed: NaN }).speed, DEFAULTS.speed);
});

test('phrases are trimmed, limited and may be emptied', () => {
  const out = sanitize({ phrases: ['  hi\u0000 there ', '', 7, 'x'.repeat(100), ...Array(50).fill('a')] });
  assert.equal(out.phrases[0], 'hi there');
  assert.equal(out.phrases[1].length, 40);
  assert.equal(out.phrases.length, 20);
  assert.deepEqual(sanitize({ phrases: [] }).phrases, []);
});

test('links keep only web addresses', () => {
  const out = sanitize({ links: [{ label: 'ok', url: 'https://a.com/' }, { label: 'bad', url: 'javascript:alert(1)' }, null] });
  assert.deepEqual(out.links, [{ label: 'ok', url: 'https://a.com/' }]);
});

test('the largest possible settings fit in one synced storage item', () => {
  const out = sanitize({
    name: '界'.repeat(99),
    phrases: Array(20).fill('界'.repeat(40)),
    links: Array.from({ length: 20 }, () => ({ label: '界'.repeat(60), url: `https://a.com/${'x'.repeat(2000)}` })).concat(
      Array.from({ length: 20 }, () => ({ label: '界'.repeat(60), url: `https://a.com/${'x'.repeat(280)}` }))),
  });
  assert.equal(out.links.length, 8);
  assert.ok(Buffer.byteLength(JSON.stringify(out)) + 'settings'.length < 8192);
});

test('sanitize never shares mutable state with the defaults', () => {
  sanitize({}).phrases.push('x');
  assert.ok(!DEFAULTS.phrases.includes('x'));
});

test('the sample phrases of 2.0 are dropped, now that the film quotes are built in', () => {
  const old = ['Wake up', 'Follow the white rabbit', 'There is no spoon', 'Free your mind', 'Knock, knock'];
  assert.deepEqual(sanitize({ phrases: old }).phrases, []);
  assert.deepEqual(sanitize({ phrases: [...old, 'mine'] }).phrases, [...old, 'mine']);
});
