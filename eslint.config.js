const rules = {
  'no-undef': 'error',
  'no-unused-vars': 'error',
  'no-var': 'error',
  'prefer-const': 'error',
  eqeqeq: 'error',
  'no-eval': 'error',
  'no-implied-eval': 'error',
};
const names = (list) => Object.fromEntries(list.split(' ').map((name) => [name, 'readonly']));
const browser = names('window console document Event navigator location requestAnimationFrame cancelAnimationFrame performance setTimeout clearTimeout setInterval clearInterval matchMedia devicePixelRatio innerWidth innerHeight addEventListener getComputedStyle URL FormData Intl');
const node = names('process console URL setTimeout Buffer');

export default [
  { ignores: ['node_modules/', 'dist/', 'test-results/', 'playwright-report/'] },
  // Core stays free of browser globals on purpose; no-undef enforces it.
  { files: ['extension/js/core/**/*.js'], languageOptions: { globals: names('URL') }, rules: { ...rules, 'no-restricted-properties': ['error', { object: 'Math', property: 'random' }, { object: 'Date', property: 'now' }] } },
  { files: ['extension/js/{render,ui}/**/*.js', 'extension/js/main.js'], languageOptions: { globals: browser }, rules },
  { files: ['extension/js/platform.js'], languageOptions: { globals: { ...browser, chrome: 'readonly' } }, rules },
  { files: ['tests/e2e/**/*.js'], languageOptions: { globals: { ...node, ...browser, chrome: 'readonly' } }, rules },
  { files: ['store/art/*.js'], languageOptions: { globals: { ...browser, Image: 'readonly' } }, rules },
  { files: ['scripts/store-images.js'], languageOptions: { globals: { ...node, ...browser, chrome: 'readonly' } }, rules },
  { files: ['tests/unit/**/*.js', 'scripts/**/*.js', '*.config.js'], ignores: ['scripts/store-images.js'], languageOptions: { globals: node }, rules },
];
