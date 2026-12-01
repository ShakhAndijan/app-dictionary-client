// Bundles lab/ts-runtime.js with the TypeScript compiler and the ES2022 lib files into src/pages/tsLab.gen.js
// (a self-contained Web Worker script). Runs before `dev` and `build`.
import { readFileSync, readdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import * as esbuild from 'esbuild';

const root = (p) => fileURLToPath(new URL('../' + p, import.meta.url));

const source = readFileSync(root('src/pages/devLab.ts'), 'utf8');
const from = source.indexOf('const show = ');
const to = source.indexOf('self.onmessage');
if (from < 0 || to < from) throw new Error('devLab.ts worker source not found');
const helpers = source.slice(from, to).replace(/\\\\/g, '\\');

// lib.es5 .. lib.es2022 and the decorator files they reference; no DOM.
const libDir = root('node_modules/typescript/lib');
const wanted = (f) => /^lib\.(es5|es2015|es2016|es2017|es2018|es2019|es2020|es2021|es2022|decorators)[.\w]*\.d\.ts$/.test(f) && !f.includes('.full.');
const libs = Object.fromEntries(readdirSync(libDir).filter(wanted).map((f) => [f, readFileSync(libDir + '/' + f, 'utf8')]));

await esbuild.build({
  entryPoints: [root('lab/ts-runtime.js')],
  outfile: root('src/pages/tsLab.gen.js'),
  bundle: true,
  format: 'iife',
  platform: 'browser',
  target: 'es2020',
  minify: true,
  legalComments: 'none',
  define: { __TS_LIBS__: JSON.stringify(libs) },
  banner: { js: helpers },
  logLevel: 'warning',
});
