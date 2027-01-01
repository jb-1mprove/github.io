// The service worker only ships a new release when VERSION changes, so VERSION
// is a hash of the files it serves. Check: `node tests/version.mjs`.
// Update after any change: `node tests/version.mjs --write`.
import { createHash } from 'node:crypto';
import { readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('..', import.meta.url));
const sw = readFileSync(`${root}sw.js`, 'utf8');
const body = sw.replace(/const VERSION = '[^']*';/, '');
const shell = [...sw.match(/const SHELL = \[([^\]]*)\]/)[1].matchAll(/'([^']+)'/g)].map((m) => m[1]);
const missing = readdirSync(`${root}js`).filter((f) => !shell.includes(`js/${f}`));
if (missing.length) throw new Error(`Not in SHELL: ${missing}`);

const hash = createHash('sha256').update(body);
for (const f of shell) hash.update(f).update(readFileSync(root + (f === './' ? 'index.html' : f)));
const version = hash.digest('hex').slice(0, 10);
if (process.argv.includes('--write')) {
  writeFileSync(`${root}sw.js`, sw.replace(/const VERSION = '[^']*';/, `const VERSION = '${version}';`));
  console.log(`VERSION = ${version}`);
} else if (!sw.includes(`'${version}'`)) {
  console.error('VERSION is out of date. Run: node tests/version.mjs --write');
  process.exit(1);
} else console.log('VERSION is up to date');
