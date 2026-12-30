import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const root = new URL('../../', import.meta.url);
const read = (path) => readFileSync(new URL(path, root), 'utf8');
const manifest = JSON.parse(read('extension/manifest.json'));

function png(path) {
  const data = readFileSync(new URL(path, root));
  assert.equal(data.toString('latin1', 1, 4), 'PNG', path);
  return { width: data.readUInt32BE(16), height: data.readUInt32BE(20), alpha: data[25] === 6 || data[25] === 4 };
}

test('icons have the size they claim, with transparent corners', () => {
  for (const [size, path] of Object.entries(manifest.icons)) {
    assert.deepEqual(png(`extension/${path}`), { width: Number(size), height: Number(size), alpha: true }, path);
  }
});

test('store pictures have the sizes the store asks for, and no transparency', () => {
  const pictures = {
    '1-bullet-time': [1280, 800],
    '2-shards': [1280, 800],
    '3-flight': [1280, 800],
    '4-terminal': [1280, 800],
    '5-colours': [1280, 800],
    'tile-440x280': [440, 280],
    'banner-1400x560': [1400, 560],
  };
  for (const [name, [width, height]] of Object.entries(pictures)) assert.deepEqual(png(`store/images/${name}.png`), { width, height, alpha: false }, name);
});

test('the store description is not spam, and says it is unofficial', () => {
  const text = read('store/description.txt');
  assert.ok(text.length > 500 && text.length < 16000);
  // The store looks at words repeated more than a few times.
  for (const word of ['matrix', 'new tab', 'chrome', 'rain']) {
    const count = text.toLowerCase().split(word).length - 1;
    assert.ok(count < (word === 'rain' ? 9 : 5), `${word}: ${count}`);
  }
  assert.match(text, /not affiliated with/i);
  assert.doesNotMatch(text, /https?:\/\/(?!github\.com\/ngshya\/)/);
});

test('the privacy policy and the submission notes cover every permission', () => {
  for (const file of ['PRIVACY.md', 'store/README.md']) {
    for (const permission of manifest.permissions) assert.ok(read(file).includes(`\`${permission}\``), `${permission} in ${file}`);
  }
});

test('there is a licence, the same everywhere', () => {
  const licence = read('LICENSE');
  assert.match(licence, /^Matrix Rain New Tab License 1\.0/);
  for (const heading of ['Non-commercial use', 'Sharing the source', 'Commercial use', 'No warranty']) assert.match(licence, new RegExp(`^\\d+\\. ${heading}$`, 'm'), heading);
  assert.match(licence, /github\.com\/ngshya\/MatrixRainNewTab\/issues/);
  assert.equal(JSON.parse(read('package.json')).license, 'SEE LICENSE IN LICENSE');
  assert.match(read('README.md'), /\[Matrix Rain New Tab License 1\.0\]\(LICENSE\)/);
  // Non-commercial terms are not open source, so nothing may claim it.
  for (const file of ['README.md', 'store/description.txt', 'store/README.md']) assert.doesNotMatch(read(file), /open.source/i, file);
});
