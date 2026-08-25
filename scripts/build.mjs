import { cp, mkdir, readFile, rm, stat } from 'node:fs/promises';
import { join } from 'node:path';

const root = process.cwd();
const required = [
  'index.html',
  'src/main.js',
  'src/styles.css',
  'src/domain/taxCalculator.js',
  'src/domain/constraintValidator.js',
  'src/domain/familyOptimizer.js',
  'src/domain/policy.js',
  'src/domain/reportBuilder.js',
  'src/domain/sampleFamilies.js',
  'src/ui/format.js',
  'src/ui/templates.js',
];

for (const relativePath of required) {
  const info = await stat(join(root, relativePath));
  if (!info.isFile()) throw new Error(`Missing build input: ${relativePath}`);
}

const html = await readFile(join(root, 'index.html'), 'utf8');
if (!html.includes('./src/main.js')) throw new Error('index.html does not load the relative application entry point');
if (/\b(?:src|href)="\//.test(html)) throw new Error('index.html contains a root-absolute asset URL');

const dist = join(root, 'dist');
await rm(dist, { recursive: true, force: true });
await mkdir(dist, { recursive: true });
await cp(join(root, 'index.html'), join(dist, 'index.html'));
await cp(join(root, 'src'), join(dist, 'src'), {
  recursive: true,
  filter: (source) => !source.endsWith('.test.js'),
});
console.log('Static build created in dist/');
