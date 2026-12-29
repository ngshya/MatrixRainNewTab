import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync, readdirSync } from 'node:fs';

const root = new URL('../../', import.meta.url);
const read = (path) => readFileSync(new URL(path, root), 'utf8');
const manifest = JSON.parse(read('extension/manifest.json'));

test('Manifest V3 with only the approved permissions', () => {
  assert.equal(manifest.manifest_version, 3);
  assert.deepEqual([...manifest.permissions].sort(), ['search', 'storage']);
  for (const key of ['host_permissions', 'optional_permissions', 'content_scripts', 'background']) assert.ok(!(key in manifest), key);
  assert.ok(manifest.description.length <= 132);
});

test('it is called Matrix Rain New Tab and credits the film', () => {
  assert.equal(manifest.name, 'Matrix Rain New Tab');
  for (const file of ['README.md', 'extension/newtab.html']) assert.match(read(file), /not affiliated with/i, file);
});

test('the version is the same everywhere', () => {
  assert.equal(manifest.version, JSON.parse(read('package.json')).version);
});

test('referenced files exist', () => {
  for (const file of [manifest.chrome_url_overrides.newtab, ...Object.values(manifest.icons)]) {
    assert.ok(existsSync(new URL(`extension/${file}`, root)), file);
  }
});

test('nothing in the extension parses strings as markup or code, and chrome.* stays in platform.js', () => {
  const files = readdirSync(new URL('extension/', root), { recursive: true }).filter((f) => f.endsWith('.js'));
  assert.ok(files.length > 10);
  for (const file of files) {
    const code = read(`extension/${file}`);
    assert.doesNotMatch(code, /innerHTML|outerHTML|insertAdjacentHTML|document\.write|\beval\(/, file);
    if (!file.endsWith('platform.js')) assert.doesNotMatch(code, /\bchrome\./, file);
  }
});
