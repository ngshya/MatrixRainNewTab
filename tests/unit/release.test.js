import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { checkRelease, notesFor } from '../../scripts/release-lib.js';

const changelog = '# Changelog\n\n## 2.1.0\n\n- New\n\n## 2.0.0\n\n- First\n- Second\n';

test('notesFor extracts exactly one section', () => {
  assert.equal(notesFor(changelog, '2.0.0'), '- First\n- Second');
  assert.equal(notesFor(changelog, '2.1.0'), '- New');
  assert.equal(notesFor(changelog, '2.1'), null);
  assert.equal(notesFor(changelog, '2x1x0'), null);
});

test('checkRelease reports every problem', () => {
  const ok = { manifest: '2.1.0', pkg: '2.1.0', changelog, tags: ['v2.0.0'] };
  assert.deepEqual(checkRelease(ok), []);
  assert.equal(checkRelease({ ...ok, pkg: '2.0.0' }).length, 1);
  assert.equal(checkRelease({ ...ok, tags: ['v2.1.0'] }).length, 1);
  assert.equal(checkRelease({ ...ok, tags: ['v2.10.0'] }).length, 1, 'must be newer, compared as numbers');
  assert.equal(checkRelease({ ...ok, changelog: '' }).length, 1);
});

test('the current version is documented', () => {
  const root = new URL('../../', import.meta.url);
  const { version } = JSON.parse(readFileSync(new URL('package.json', root)));
  assert.ok(notesFor(readFileSync(new URL('CHANGELOG.md', root), 'utf8'), version));
});
