// Prints the changelog section of the current version.
import { readFileSync } from 'node:fs';
import { notesFor } from './release-lib.js';

const read = (path) => readFileSync(new URL(`../${path}`, import.meta.url), 'utf8');
const { version } = JSON.parse(read('extension/manifest.json'));
const notes = notesFor(read('CHANGELOG.md'), version);
if (!notes) throw new Error(`No changelog section for ${version}`);
console.log(notes);
