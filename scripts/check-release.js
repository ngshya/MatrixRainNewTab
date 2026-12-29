// Fails when develop is not ready to be released. Needs the repository tags.
import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { checkRelease } from './release-lib.js';

const read = (path) => readFileSync(new URL(`../${path}`, import.meta.url), 'utf8');
const problems = checkRelease({
  manifest: JSON.parse(read('extension/manifest.json')).version,
  pkg: JSON.parse(read('package.json')).version,
  changelog: read('CHANGELOG.md'),
  tags: execFileSync('git', ['tag', '--list'], { encoding: 'utf8' }).split('\n'),
});
for (const problem of problems) console.error(`- ${problem}`);
if (problems.length) process.exit(1);
console.log('Ready to release.');
