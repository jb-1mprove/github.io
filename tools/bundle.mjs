// Writes the whole app as one HTML file, for previewing where nothing else can
// be loaded (such as a sandboxed iframe): node tools/bundle.mjs <output.html>
// It is never needed to run the app itself.
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('..', import.meta.url));
const read = (f) => readFileSync(root + f, 'utf8');
const out = process.argv[2];
if (!out) throw new Error('Usage: node tools/bundle.mjs <output.html>');

// Modules are joined into one scope, dependencies first. That only works while
// no two files use the same name at the top level, so that is checked.
const order = [];
const seen = new Set();
const names = new Map();
const IMPORT = /^import\s+\{[^}]*\}\s+from\s+'\.\/([\w-]+\.js)';\n?/gm;
(function visit(file) {
  if (seen.has(file)) return;
  seen.add(file);
  const source = read(`js/${file}`);
  for (const [, dep] of source.matchAll(IMPORT)) visit(dep);
  const body = source.replace(IMPORT, '');
  if (/^import\b/m.test(body)) throw new Error(`${file}: only "import { a } from './b.js'" can be bundled`);
  for (const [, a, b] of body.matchAll(/^(?:export )?(?:(?:async )?function (\w+)|(?:const|let) (\w+))/gm)) {
    const name = a ?? b;
    if (names.has(name)) throw new Error(`"${name}" is in both ${names.get(name)} and ${file}`);
    names.set(name, file);
  }
  order.push(body.replace(/^export /gm, ''));
})('app.js');

const inline = (code) => code.replace(/<\/script/gi, '<\\/script');
const css = read('styles.css').replace(/url\((fonts\/[^)]+)\)/g, (_, f) => `url(data:font/woff2;base64,${readFileSync(root + f).toString('base64')})`);
const html = read('index.html')
  .replace(/<meta http-equiv="Content-Security-Policy"[^>]*>\n/, '')
  .replace(/<link rel="(?:manifest|icon|apple-touch-icon|preload)"[^>]*>\n/g, '')
  .replace('<link rel="stylesheet" href="styles.css">', () => `<style>\n${css}</style>`)
  .replace('<script src="js/theme.js"></script>', () => `<script>\n${inline(read('js/theme.js'))}</script>`)
  .replace('<script type="module" src="js/app.js"></script>', () => `<script type="module">\n${inline(order.join('\n'))}</script>`)
  .replace('<script type="module" src="js/offline.js"></script>\n', '');
if (/(?:src|href)="(?!#|data:)[^"]/.test(html.replace(/<script[\s\S]*?<\/script>/g, ''))) throw new Error('Something still loads from outside');

mkdirSync(dirname(resolve(out)), { recursive: true });
writeFileSync(out, html);
console.log(`${out} (${Math.round(html.length / 1024)} KB)`);
