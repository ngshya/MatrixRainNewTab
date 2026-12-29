import test from 'node:test';
import assert from 'node:assert/strict';
import { formatLinks, normalizeUrl, parseLinks } from '../../extension/js/core/links.js';

test('normalizeUrl adds https and rejects anything that is not the web', () => {
  assert.equal(normalizeUrl('github.com'), 'https://github.com/');
  assert.equal(normalizeUrl('http://localhost:3000/a'), 'http://localhost:3000/a');
  assert.equal(normalizeUrl('localhost:3000'), 'https://localhost:3000/');
  for (const bad of ['', '   ', 'javascript:alert(1)', 'data:text/html,x', 'file:///etc/passwd', 'chrome://settings', 'two words', null]) {
    assert.equal(normalizeUrl(bad), null, String(bad));
  }
});

test('parseLinks reads one link per line', () => {
  assert.deepEqual(parseLinks('GitHub | github.com\n\nhttps://www.example.org/x\nbad | javascript:1'), [
    { label: 'GitHub', url: 'https://github.com/' },
    { label: 'example.org', url: 'https://www.example.org/x' },
  ]);
});

test('formatLinks round-trips', () => {
  const links = [{ label: 'A', url: 'https://a.com/' }, { label: 'B', url: 'https://b.com/?q=1|2' }];
  assert.deepEqual(parseLinks(formatLinks(links)), links);
});
