import { cp, mkdir, rm, stat } from 'node:fs/promises';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const electronRoot = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const projectRoot = resolve(electronRoot, '..', '..');
const source = join(projectRoot, 'dist');
const destination = join(electronRoot, 'web');

const entry = await stat(join(source, 'index.html'));
if (!entry.isFile()) throw new Error('Root dist/index.html is missing. Run the root build first.');

await rm(destination, { recursive: true, force: true });
await mkdir(destination, { recursive: true });
await cp(source, destination, { recursive: true });
console.log('Electron web assets synchronized from root dist/.');
