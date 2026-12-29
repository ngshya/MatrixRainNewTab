// Zips extension/ with the manifest at the root, as the Chrome Web Store wants it.
import { execFileSync } from 'node:child_process';
import { mkdirSync, readFileSync, rmSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('..', import.meta.url));
const { version } = JSON.parse(readFileSync(`${root}extension/manifest.json`, 'utf8'));
const target = `${root}dist/matrix-rain-new-tab-${version}.zip`;
mkdirSync(`${root}dist`, { recursive: true });
rmSync(target, { force: true });
execFileSync('zip', ['-rqX', target, '.', '-x', '.*', '*/.*'], { cwd: `${root}extension`, stdio: 'inherit' });
console.log(target);
