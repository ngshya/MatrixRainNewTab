import test from 'node:test';
import assert from 'node:assert/strict';
import { COMMANDS, parse } from '../../extension/js/core/commands.js';

const set = (patch) => (r) => assert.deepEqual([r.type, r.patch], ['set', patch]);

test('plain text is a search with the text untouched', () => {
  for (const text of ['c++ & c#', '<b>x</b>', '100% legit?', 'github tricks', 'theme park tickets', 'speed of light', 'ghost', 'clock tower', 'say', 'yt', '日本語']) {
    assert.deepEqual(parse(text).type, 'search', text);
    assert.equal(parse(text).text, text);
  }
  assert.equal(parse('  padded  ').text, 'padded');
  assert.equal(parse('   '), null);
});

test('a leading question mark forces a search', () => {
  assert.equal(parse('?help').text, 'help');
  assert.equal(parse('? theme amber').text, 'theme amber');
  assert.equal(parse('?'), null);
});

test('site shortcuts encode the query', () => {
  assert.equal(parse('yt c++ & c#').url, 'https://www.youtube.com/results?search_query=c%2B%2B%20%26%20c%23');
  assert.equal(parse('gh digital rain').url, 'https://github.com/search?q=digital%20rain');
  assert.equal(parse('gh ngshya/MatrixRainNewTab').url, 'https://github.com/ngshya/MatrixRainNewTab');
  assert.equal(parse('wiki Neo').url, 'https://en.wikipedia.org/w/index.php?search=Neo');
  assert.equal(parse('maps Torino').url, 'https://www.google.com/maps/search/?api=1&query=Torino');
});

test('full web addresses open directly, other schemes do not', () => {
  assert.equal(parse('https://a.com/x?y=1').url, 'https://a.com/x?y=1');
  assert.equal(parse('javascript:alert(1)').type, 'search');
});

test('settings commands', () => {
  set({ theme: 'amber' })(parse('theme amber'));
  set({ theme: 'amber' })(parse('THEME Amber'));
  set({ clock: false })(parse('clock off'));
  set({ pill: 'blue' })(parse('pill blue'));
  set({ view: '3d' })(parse('3d on'));
  set({ view: 'flat' })(parse('3d off'));
  set({ speed: 1.5 })(parse('speed 1.5'));
  set({ density: 0.4 })(parse('density 0.4'));
  assert.equal(parse('speed 50').type, 'search');
});

test('effects and panels', () => {
  assert.deepEqual([parse('say Hello You').type, parse('say Hello You').text], ['say', 'Hello You']);
  assert.equal(parse('smith').type, 'smith');
  assert.equal(parse('dejavu').type, 'dejavu');
  assert.equal(parse('quote').type, 'quote');
  assert.equal(parse('help').type, 'help');
  assert.equal(parse('settings').type, 'settings');
});

test('every result has a hint and every documented example is a real command', () => {
  assert.equal(parse('cats').hint, 'Search: cats');
  for (const { example } of COMMANDS) {
    const result = parse(example);
    assert.ok(result.hint, example);
    if (!example.startsWith('?')) assert.notEqual(result.type, 'search', example);
  }
});
