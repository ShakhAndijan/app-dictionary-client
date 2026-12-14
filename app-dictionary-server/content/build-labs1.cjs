// Build tools labs, lessons 1-5. Plain JavaScript labs checked by lab-check.cjs (solution passes, starter fails).
// S(title, task, starter, solution, [[call, expect]], hint). Code is written with String.raw so backslashes stay as typed;
// never write a dollar sign followed by an opening brace inside String.raw code.
const R = String.raw;

const B64 = R`const B64 = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/';`;
const DECODE = R`function decodeVLQ(str) {
  const out = [];
  let value = 0;
  let shift = 0;
  for (const ch of str) {
    const d = B64.indexOf(ch);
    value += (d & 31) << shift;
    if (d & 32) { shift += 5; continue; }
    out.push(value & 1 ? -(value >>> 1) : value >>> 1);
    value = 0;
    shift = 0;
  }
  return out;
}`;

const G = { main: ['app', 'react'], app: ['header', 'cart'], header: ['format'], cart: ['format'], format: [], react: [], old: ['format'] };
const GRAPH = `const GRAPH = ${JSON.stringify(G)};`;

module.exports = ({ S }) => ({
  1: [
    S('Import larni topish', "`parseImports(code)` koddagi barcha modul manzillarini paydo bo'lish tartibida qaytarsin: `import x from '...'`, `import { a } from \"...\"` (ko'p qatorli ham), `import './x.css'`, `export { b } from '...'` va dinamik `import('...')`.",
      R`function parseImports(code) {
  return [...code.matchAll(/import \w+ from '([^']+)'/g)].map((m) => m[1]);
}`,
      R`function parseImports(code) {
  const re = /(?:import|export)\s[^'"]*?from\s*['"]([^'"]+)['"]|import\s*['"]([^'"]+)['"]|import\(\s*['"]([^'"]+)['"]\s*\)/g;
  return [...code.matchAll(re)].map((m) => m[1] || m[2] || m[3]);
}`,
      [["parseImports(\"import React from 'react';\\nimport { a } from './a.js';\")", "['react', './a.js']"],
        ["parseImports(\"import './styles.css';\\nexport { b } from './b';\")", "['./styles.css', './b']"],
        ["parseImports(\"const Page = lazy(() => import('./Page'));\")", "['./Page']"],
        ["parseImports('import {\\n  x,\\n  y\\n} from \"./multi\";')", "['./multi']"]],
      "Uch xil andoza kerak: `... from '...'`, yalang'och `import '...'` va `import('...')`."),
    S("Nisbiy yo'lni hal qilish", "`resolvePath(from, spec)`: `from` — import qilayotgan fayl (`/src/components/Cart.tsx`). `./` va `../` li manzil to'liq yo'lga aylansin (`.` va `..` segmentlari hisoblanadi). `/` bilan boshlangani o'zgarmaydi, yalang'och nom (`react`) ham o'zgarmaydi.",
      R`function resolvePath(from, spec) {
  return from.slice(0, from.lastIndexOf('/')) + '/' + spec;
}`,
      R`function resolvePath(from, spec) {
  if (!spec.startsWith('./') && !spec.startsWith('../')) return spec;
  const parts = from.split('/').slice(0, -1);
  for (const seg of spec.split('/')) {
    if (seg === '..') parts.pop();
    else if (seg !== '.' && seg !== '') parts.push(seg);
  }
  return parts.join('/');
}`,
      [["resolvePath('/src/components/Cart.tsx', './Price')", "'/src/components/Price'"],
        ["resolvePath('/src/components/Cart.tsx', '../utils/format')", "'/src/utils/format'"],
        ["resolvePath('/src/a/b/c.ts', '../../x/./y')", "'/src/x/y'"],
        ["resolvePath('/src/main.ts', 'react')", "'react'"],
        ["resolvePath('/src/main.ts', '/src/env.ts')", "'/src/env.ts'"]],
      "Importer papkasining segmentlaridan boshlang va `..` da oxirgisini olib tashlang."),
    S('Yetib boriladigan modullar', "`reachable(entry, graph)`: `graph` — `{ modul: [import lari] }`. Entry dan yetib boriladigan barcha modullarni birinchi ko'rilgan tartibida (DFS, chuqurlik bo'yicha) qaytaring, har biri bir marta. Grafda kaliti yo'q modul — bog'liqliksiz.",
      R`${GRAPH}
function reachable(entry, graph) {
  return [entry, ...graph[entry]];
}`,
      R`${GRAPH}
function reachable(entry, graph) {
  const seen = [];
  const walk = (id) => {
    if (seen.includes(id)) return;
    seen.push(id);
    (graph[id] || []).forEach(walk);
  };
  walk(entry);
  return seen;
}`,
      [["reachable('main', GRAPH)", "['main', 'app', 'header', 'format', 'cart', 'react']"],
        ["reachable('a', { a: ['b'], b: ['a'] })", "['a', 'b']"],
        ["reachable('a', { a: ['b'] })", "['a', 'b']"]],
      "Ko'rilganlar ro'yxati sikl va takrorlanishdan saqlaydi."),
    S('Bajarilish tartibi', "`executionOrder(entry, graph)`: modullar bajariladigan tartib — har bir modul o'z bog'liqliklaridan KEYIN keladi (post-order), har biri bir marta. Siklda allaqachon boshlangan modulga qaytilmaydi.",
      R`${GRAPH}
function executionOrder(entry, graph) {
  return Object.keys(graph);
}`,
      R`${GRAPH}
function executionOrder(entry, graph) {
  const out = [];
  const started = new Set();
  const walk = (id) => {
    if (started.has(id)) return;
    started.add(id);
    (graph[id] || []).forEach(walk);
    out.push(id);
  };
  walk(entry);
  return out;
}`,
      [["executionOrder('main', GRAPH)", "['format', 'header', 'cart', 'app', 'react', 'main']"],
        ["executionOrder('a', { a: ['b'], b: ['a'] })", "['b', 'a']"],
        ["executionOrder('x', { x: [] })", "['x']"]],
      "Modulni ro'yxatga bog'liqliklarini aylanib chiqqandan keyin qo'shing."),
    S('Siklik import ni topish', "`findCycle(graph)` birinchi topilgan siklni yo'l ko'rinishida qaytarsin, masalan `['a', 'b', 'c', 'a']`; sikl yo'q bo'lsa `null`. Kalitlar tartibida qidiring. Diqqat: romb (`a→b→d`, `a→c→d`) — sikl emas. Hozirgi kod uni sikl deb o'ylaydi.",
      R`function findCycle(graph) {
  const seen = new Set();
  const path = [];
  function dfs(n) {
    if (seen.has(n)) return [...path, n];
    seen.add(n);
    path.push(n);
    for (const d of graph[n] || []) {
      const c = dfs(d);
      if (c) return c;
    }
    path.pop();
    return null;
  }
  for (const n of Object.keys(graph)) {
    const c = dfs(n);
    if (c) return c;
  }
  return null;
}`,
      R`function findCycle(graph) {
  const done = new Set();
  const path = [];
  function dfs(n) {
    const i = path.indexOf(n);
    if (i >= 0) return [...path.slice(i), n];
    if (done.has(n)) return null;
    path.push(n);
    for (const d of graph[n] || []) {
      const c = dfs(d);
      if (c) return c;
    }
    path.pop();
    done.add(n);
    return null;
  }
  for (const n of Object.keys(graph)) {
    const c = dfs(n);
    if (c) return c;
  }
  return null;
}`,
      [["findCycle({ a: ['b'], b: ['c'], c: ['a'] })", "['a', 'b', 'c', 'a']"],
        ["findCycle({ a: ['b', 'c'], b: ['d'], c: ['d'], d: [] })", 'null'],
        ["findCycle({ x: ['y'], y: ['z'], z: ['y'] })", "['y', 'z', 'y']"]],
      "Hozirgi yo'lda (stek) turgan modul va oldin to'liq tekshirilgan modulni farqlang."),
    S("Yalang'och import", "`isBareImport(spec)`: npm paket nomi bo'lsa true (`react`, `@tanstack/react-query`, `lodash-es/debounce`). `./`, `../`, `/` bilan boshlangan yo'l va `https:`, `data:` kabi sxemali URL — false.",
      R`function isBareImport(spec) {
  return !spec.startsWith('.');
}`,
      R`function isBareImport(spec) {
  return !/^(\.{1,2}\/|\/|[a-z][a-z0-9+.-]*:)/i.test(spec);
}`,
      [["isBareImport('react')", 'true'], ["isBareImport('@tanstack/react-query')", 'true'], ["isBareImport('lodash-es/debounce')", 'true'],
        ["isBareImport('./a')", 'false'], ["isBareImport('/src/main.ts')", 'false'], ["isBareImport('https://esm.sh/react')", 'false'], ["isBareImport('data:text/javascript,1')", 'false']],
      "Yo'l va sxemani bitta regex bilan tekshirish mumkin."),
    S('Mini bundler: require', "`miniBundle(modules, entry)`: `modules` — `{ id: (require, module, exports) => {...} }`. `require(id)` modulni faqat BIRINCHI chaqiruvda bajarsin (kesh), keyin `module.exports` ni qaytarsin. Noma'lum id — `Error('Cannot find module ' + id)`. Natija — entry ning `module.exports`.",
      R`function miniBundle(modules, entry) {
  function require(id) {
    const module = { exports: {} };
    modules[id](require, module, module.exports);
    return module.exports;
  }
  return require(entry);
}`,
      R`function miniBundle(modules, entry) {
  const cache = {};
  function require(id) {
    if (cache[id]) return cache[id].exports;
    if (!modules[id]) throw new Error('Cannot find module ' + id);
    const module = { exports: {} };
    cache[id] = module;
    modules[id](require, module, module.exports);
    return module.exports;
  }
  return require(entry);
}`,
      [["(() => { let runs = 0; const m = { main: (req, module) => { module.exports = req('a').n + req('a').n; }, a: (req, module) => { runs++; module.exports = { n: 2 }; } }; return [miniBundle(m, 'main'), runs]; })()", '[4, 1]'],
        ["miniBundle({ main: (req, module, exports) => { exports.x = req('b'); }, b: (req, module) => { module.exports = 5; } }, 'main')", '({ x: 5 })'],
        ["(() => { try { miniBundle({ main: (req) => { req('nope'); } }, 'main'); return 'no'; } catch (e) { return e.message; } })()", "'Cannot find module nope'"]],
      "Keshga modulni bajarishdan OLDIN yozing — shunda siklik require ham to'xtab qolmaydi."),
    S('Izohlarni olib tashlash', "`stripComments(code)` `//` va `/* */` izohlarni olib tashlasin, lekin satr ichidagilarga (`'...'`, `\"...\"`, `` `...` ``) tegmasin. `//` izohdan keyingi yangi qator saqlanadi.",
      R`function stripComments(code) {
  return code.replace(/\/\/.*$/gm, '').replace(/\/\*[\s\S]*?\*\//g, '');
}`,
      R`function stripComments(code) {
  let out = '';
  let i = 0;
  while (i < code.length) {
    const c = code[i];
    const n = code[i + 1];
    if (c === '/' && n === '/') {
      while (i < code.length && code[i] !== '\n') i++;
      continue;
    }
    if (c === '/' && n === '*') {
      const e = code.indexOf('*/', i + 2);
      i = e < 0 ? code.length : e + 2;
      continue;
    }
    if (c === '"' || c === "'" || c === '\x60') {
      let j = i + 1;
      while (j < code.length && code[j] !== c) {
        if (code[j] === '\\') j++;
        j++;
      }
      out += code.slice(i, j + 1);
      i = j + 1;
      continue;
    }
    out += c;
    i++;
  }
  return out;
}`,
      [["stripComments('const a = 1; // izoh')", "'const a = 1; '"],
        ["stripComments(\"const u = 'http://x.uz'; /* b */ f();\")", "\"const u = 'http://x.uz';  f();\""],
        ["stripComments('const s = \"/* emas */\"; // ha')", "'const s = \"/* emas */\"; '"],
        ["stripComments('a /* ko\\nqator */ b\\n// x\\nc')", "'a  b\\n\\nc'"]],
      "Belgilar bo'ylab yuring: satr ichidamisiz yoki yo'qligini kuzating."),
    S("Hajmni chiroyli yozish", "`formatSize(bytes)` Vite kabi 1000 lik birliklarda yozsin: 1000 dan kichik — `'512 B'`, 1 000 000 dan kichik — `'612.40 kB'`, aks holda `'1.50 MB'` (2 ta kasr).",
      R`function formatSize(bytes) {
  return (bytes / 1024).toFixed(1) + ' kB';
}`,
      R`function formatSize(bytes) {
  if (bytes < 1000) return bytes + ' B';
  if (bytes < 1e6) return (bytes / 1000).toFixed(2) + ' kB';
  return (bytes / 1e6).toFixed(2) + ' MB';
}`,
      [["formatSize(512)", "'512 B'"], ["formatSize(612400)", "'612.40 kB'"], ["formatSize(1000)", "'1.00 kB'"], ["formatSize(1500000)", "'1.50 MB'"]],
      "Vite kB ni 1000 bayt deb hisoblaydi, 1024 emas."),
    S('Bundle hajmi', "`bundleSize(graph, sizes, entry)`: entry dan yetib boriladigan modullar hajmining yig'indisi. Har bir modul bir marta sanalsin (ikki joydan import qilinsa ham), yetib bo'lmaydiganlar sanalmasin, sikl osilib qolmasin.",
      R`function bundleSize(graph, sizes, entry) {
  return sizes[entry] + (graph[entry] || []).reduce((sum, d) => sum + bundleSize(graph, sizes, d), 0);
}`,
      R`function bundleSize(graph, sizes, entry) {
  const seen = new Set();
  const walk = (id) => {
    if (seen.has(id)) return;
    seen.add(id);
    (graph[id] || []).forEach(walk);
  };
  walk(entry);
  let total = 0;
  seen.forEach((id) => { total += sizes[id] || 0; });
  return total;
}`,
      [["bundleSize({ main: ['a', 'b'], a: ['c'], b: ['c'], c: [], old: ['c'] }, { main: 10, a: 20, b: 30, c: 40, old: 100 }, 'main')", '100'],
        ["bundleSize({ x: ['y'], y: ['x'] }, { x: 1, y: 2 }, 'x')", '3']],
      "Avval modullar to'plamini yig'ing, keyin hajmlarni qo'shing."),
  ],

  2: [
    S('Ishlatilgan export lar', "`usedExports(modules, target)`: `modules` — `{ id: { exports?: [...], imports?: [{ from, names }] } }`. `target` modulning qaysi export lari biror modul tomonidan import qilinganini export e'lon qilingan tartibda qaytaring. `names` da `'*'` — barcha export lar.",
      R`function usedExports(modules, target) {
  for (const id in modules) {
    for (const imp of modules[id].imports || []) if (imp.from === target) return imp.names;
  }
  return [];
}`,
      R`function usedExports(modules, target) {
  const exp = (modules[target] && modules[target].exports) || [];
  const used = new Set();
  for (const id in modules) {
    for (const imp of modules[id].imports || []) {
      if (imp.from !== target) continue;
      imp.names.forEach((n) => {
        if (n === '*') exp.forEach((e) => used.add(e));
        else used.add(n);
      });
    }
  }
  return exp.filter((e) => used.has(e));
}`,
      [["usedExports({ app: { imports: [{ from: 'math', names: ['add'] }] }, cart: { imports: [{ from: 'math', names: ['mul', 'add'] }] }, math: { exports: ['add', 'sub', 'mul'] } }, 'math')", "['add', 'mul']"],
        ["usedExports({ a: { imports: [{ from: 'u', names: ['*'] }] }, u: { exports: ['x', 'y'] } }, 'u')", "['x', 'y']"],
        ["usedExports({ u: { exports: ['x'] } }, 'u')", '[]']],
      "Barcha import qiluvchilarni aylanib, nomlarni bitta Set ga yig'ing."),
    S("Modulni tashlab yuborish mumkinmi?", "`canDrop(pkg, file, usedCount)`: export lari ishlatilmagan (`usedCount === 0`) modulni tashlash mumkinmi? `pkg.sideEffects === false` — ha. Massiv bo'lsa — fayl ro'yxatdagi andozaga mos kelmasa ha (`'*.css'` — fayl nomi oxiri, `'./src/x.js'` — aniq yo'l). `sideEffects` yo'q yoki `true` — yo'q.",
      R`function canDrop(pkg, file, usedCount) {
  return !pkg.sideEffects && usedCount === 0;
}`,
      R`function canDrop(pkg, file, usedCount) {
  if (usedCount > 0) return false;
  const se = pkg.sideEffects;
  if (se === false) return true;
  if (!Array.isArray(se)) return false;
  const name = file.split('/').pop();
  const norm = (p) => p.replace(/^\.\//, '');
  return !se.some((p) => (p.startsWith('*') ? name.endsWith(p.slice(1)) : norm(p) === norm(file)));
}`,
      [["canDrop({ sideEffects: false }, 'src/button.js', 0)", 'true'], ["canDrop({ sideEffects: false }, 'src/button.js', 2)", 'false'],
        ["canDrop({}, 'src/button.js', 0)", 'false'], ["canDrop({ sideEffects: ['*.css'] }, 'src/button.css', 0)", 'false'],
        ["canDrop({ sideEffects: ['*.css'] }, 'src/button.js', 0)", 'true'], ["canDrop({ sideEffects: ['./src/polyfills.js'] }, 'src/polyfills.js', 0)", 'false']],
      "sideEffects yozilmagan bo'lsa, bundler ehtiyot bo'ladi va modulni qoldiradi."),
    S('Content hash', "`contentHash(text)` — FNV-1a 32 bit: `h = 0x811c9dc5`, har bir belgi uchun `h ^= kod; h = Math.imul(h, 0x01000193) >>> 0`. Natija — 8 ta hex belgi (oldidan 0 bilan to'ldirilgan). `hashedName(name, ext, content)` → `'index-1a2b3c4d.js'`.",
      R`function contentHash(text) {
  let h = 0x811c9dc5;
  for (const c of text) {
    h ^= c.charCodeAt(0);
    h = h * 0x01000193;
  }
  return h.toString(16);
}
function hashedName(name, ext, content) {
  return name + '-' + contentHash(content) + '.' + ext;
}`,
      R`function contentHash(text) {
  let h = 0x811c9dc5;
  for (let i = 0; i < text.length; i++) {
    h ^= text.charCodeAt(i);
    h = Math.imul(h, 0x01000193) >>> 0;
  }
  return h.toString(16).padStart(8, '0');
}
function hashedName(name, ext, content) {
  return name + '-' + contentHash(content) + '.' + ext;
}`,
      [["contentHash('')", "'811c9dc5'"], ["contentHash('a')", "'e40c292c'"],
        ["/^index-[0-9a-f]{8}\\.js$/.test(hashedName('index', 'js', 'console.log(1)'))", 'true'],
        ["hashedName('a', 'js', 'x') === hashedName('a', 'js', 'x')", 'true'], ["hashedName('a', 'js', 'x') !== hashedName('a', 'js', 'y')", 'true']],
      "Oddiy ko'paytirish 32 bitdan oshib ketadi: Math.imul va >>> 0 kerak."),
    S("Dinamik import bo'yicha bo'laklash", "`splitChunks(graph, entry)`: `graph` — `{ id: [{ to, dynamic? }] }`. `main` chunk — entry dan statik import lar orqali yetiladigan modullar. Har bir dinamik import nishoni — o'z nomli chunk: undan statik yetiladigan, lekin `main` da yo'q modullar. Tartib — DFS.",
      R`function splitChunks(graph, entry) {
  const list = [];
  const walk = (id) => {
    if (list.includes(id)) return;
    list.push(id);
    (graph[id] || []).forEach((e) => walk(e.to));
  };
  walk(entry);
  return { main: list };
}`,
      R`function splitChunks(graph, entry) {
  const chunks = {};
  const queue = [entry];
  const inMain = new Set();
  while (queue.length) {
    const start = queue.shift();
    const name = start === entry ? 'main' : start;
    if (chunks[name]) continue;
    const list = [];
    const seen = new Set();
    const walk = (id) => {
      if (seen.has(id)) return;
      seen.add(id);
      if (start !== entry && inMain.has(id)) return;
      list.push(id);
      for (const e of graph[id] || []) {
        if (e.dynamic) queue.push(e.to);
        else walk(e.to);
      }
    };
    walk(start);
    if (start === entry) list.forEach((m) => inMain.add(m));
    chunks[name] = list;
  }
  return chunks;
}`,
      [["splitChunks({ main: [{ to: 'app' }], app: [{ to: 'react' }, { to: 'Admin', dynamic: true }], react: [], Admin: [{ to: 'chart' }, { to: 'react' }], chart: [] }, 'main')", "({ main: ['main', 'app', 'react'], Admin: ['Admin', 'chart'] })"],
        ["splitChunks({ main: [{ to: 'P', dynamic: true }], P: [{ to: 'Q', dynamic: true }, { to: 'u' }], Q: [{ to: 'u' }], u: [] }, 'main')", "({ main: ['main'], P: ['P', 'u'], Q: ['Q', 'u'] })"]],
      "Dinamik qirralarni navbatga qo'ying va ularni keyin alohida aylaning."),
    S('Umumiy chunk', "`sharedChunk(chunks)`: ikki yoki undan ko'p chunk da uchraydigan modullar ulardan olib tashlanib, `shared` chunk ga birinchi uchragan tartibida o'tkazilsin. Umumiy modul bo'lmasa, `shared` kaliti qo'shilmasin. Kirish obyekti o'zgartirilmasin.",
      R`function sharedChunk(chunks) {
  const shared = [];
  const seen = new Set();
  for (const list of Object.values(chunks)) {
    for (const m of list) {
      if (seen.has(m)) shared.push(m);
      seen.add(m);
    }
  }
  return { ...chunks, shared };
}`,
      R`function sharedChunk(chunks) {
  const count = new Map();
  for (const list of Object.values(chunks)) {
    for (const m of new Set(list)) count.set(m, (count.get(m) || 0) + 1);
  }
  const shared = [...count.keys()].filter((m) => count.get(m) > 1);
  const out = {};
  for (const [name, list] of Object.entries(chunks)) out[name] = list.filter((m) => count.get(m) < 2);
  if (shared.length) out.shared = shared;
  return out;
}`,
      [["sharedChunk({ main: ['main'], P: ['P', 'u', 'x'], Q: ['Q', 'u', 'x'] })", "({ main: ['main'], P: ['P'], Q: ['Q'], shared: ['u', 'x'] })"],
        ["sharedChunk({ a: ['a'], b: ['b'] })", "({ a: ['a'], b: ['b'] })"],
        ["(() => { const c = { a: ['a', 'z'], b: ['z'] }; sharedChunk(c); return c.a; })()", "['a', 'z']"]],
      "Avval har bir modul nechta chunk da borligini sanang."),
    S('manualChunks', "`manualChunks(id)`: modul `node_modules` dagi `react`, `react-dom` yoki `scheduler` paketidan bo'lsa `'react'`, boshqa paket bo'lsa `'vendor'`, ilova kodi bo'lsa `undefined`. Windows yo'llari (`\\`) ham ishlasin, paket nomi — oxirgi `node_modules/` dan keyingi qism (scoped paket `@a/b`).",
      R`function manualChunks(id) {
  if (id.includes('react')) return 'react';
  if (id.includes('node_modules')) return 'vendor';
}`,
      R`const REACT = ['react', 'react-dom', 'scheduler'];
function manualChunks(id) {
  const p = id.replace(/\\/g, '/');
  const i = p.lastIndexOf('/node_modules/');
  if (i < 0) return undefined;
  const parts = p.slice(i + 14).split('/');
  const name = parts[0].startsWith('@') ? parts[0] + '/' + parts[1] : parts[0];
  return REACT.includes(name) ? 'react' : 'vendor';
}`,
      [["manualChunks('/app/node_modules/react/index.js')", "'react'"], ["manualChunks('C:\\\\app\\\\node_modules\\\\react-dom\\\\client.js')", "'react'"],
        ["manualChunks('/app/node_modules/react-router/dist/index.js')", "'vendor'"], ["manualChunks('/app/src/reactions.tsx')", 'undefined'],
        ["manualChunks('/app/node_modules/.pnpm/react@18.3.1/node_modules/react/index.js')", "'react'"], ["manualChunks('/app/node_modules/@tanstack/react-query/build/index.js')", "'vendor'"]],
      "includes('react') reactions.tsx va react-router ni ham ushlaydi: paket nomini aniq ajrating."),
    S('Nima qayta yuklanadi?', "`changedFiles(oldFiles, newFiles)`: deploy dan oldingi va keyingi hash li fayl nomlari. `{ download, removed }` qaytaring: `download` — yangi ro'yxatda bo'lib, eskisida yo'q fayllar (yangi tartibda), `removed` — eskisida bo'lib, yangisida yo'qlari (eski tartibda).",
      R`function changedFiles(oldFiles, newFiles) {
  return { download: newFiles.filter((f, i) => oldFiles[i] !== f), removed: [] };
}`,
      R`function changedFiles(oldFiles, newFiles) {
  const o = new Set(oldFiles);
  const n = new Set(newFiles);
  return { download: newFiles.filter((f) => !o.has(f)), removed: oldFiles.filter((f) => !n.has(f)) };
}`,
      [["changedFiles(['index-a1.js', 'vendor-v1.js', 'index-c1.css'], ['vendor-v1.js', 'index-a2.js', 'index-c1.css'])", "({ download: ['index-a2.js'], removed: ['index-a1.js'] })"],
        ["changedFiles(['a.js'], ['a.js'])", "({ download: [], removed: [] })"]],
      "Tartib emas, nom muhim: Set bilan solishtiring."),
    S('Cache-Control tanlash', "`cacheHeader(path)`: `/`, `index.html` va kengaytmasiz yo'l (SPA marshruti, masalan `/orders/12`) → `'no-cache'`. Nomi `-` va 8 ta `[A-Za-z0-9_]` belgi bilan tugaydigan fayl (`index-B7x9Qa2c.js`) → `'public, max-age=31536000, immutable'`. Qolgan fayllar → `'public, max-age=86400'`. Query hisobga olinmaydi.",
      R`function cacheHeader(path) {
  return path.startsWith('/assets/') ? 'public, max-age=31536000, immutable' : 'no-cache';
}`,
      R`function cacheHeader(path) {
  const file = path.split('?')[0];
  const name = file.split('/').pop();
  if (file === '/' || name === 'index.html' || !name.includes('.')) return 'no-cache';
  if (/-[A-Za-z0-9_]{8}\.[a-z0-9]+$/.test(name)) return 'public, max-age=31536000, immutable';
  return 'public, max-age=86400';
}`,
      [["cacheHeader('/assets/index-B7x9Qa2c.js')", "'public, max-age=31536000, immutable'"], ["cacheHeader('/assets/logo.png')", "'public, max-age=86400'"],
        ["cacheHeader('/')", "'no-cache'"], ["cacheHeader('/orders/12')", "'no-cache'"], ["cacheHeader('/index.html?v=2')", "'no-cache'"], ["cacheHeader('/robots.txt')", "'public, max-age=86400'"]],
      "assets/ papkasida ham hash siz fayl bo'lishi mumkin: nomga qarang."),
    S('modulepreload ro\'yxati', "`modulePreloads(chunk, imports)`: `imports` — `{ chunk: [statik import qilgan chunk lar] }`. Chunk ning barcha tranzitiv (ichma-ich) statik bog'liqliklarini BFS (eniga qidiruv) tartibida, takrorlanmasdan, chunk ning o'zisiz qaytaring.",
      R`function modulePreloads(chunk, imports) {
  return imports[chunk] || [];
}`,
      R`function modulePreloads(chunk, imports) {
  const out = [];
  const queue = [...(imports[chunk] || [])];
  while (queue.length) {
    const c = queue.shift();
    if (c === chunk || out.includes(c)) continue;
    out.push(c);
    queue.push(...(imports[c] || []));
  }
  return out;
}`,
      [["modulePreloads('index.js', { 'index.js': ['vendor.js', 'utils.js'], 'utils.js': ['vendor.js', 'date.js'], 'vendor.js': [], 'date.js': [] })", "['vendor.js', 'utils.js', 'date.js']"],
        ["modulePreloads('a.js', { 'a.js': ['b.js'], 'b.js': ['a.js'] })", "['b.js']"]],
      "Navbat (queue) bilan eniga yuring."),
    S('Hajm budjeti', "`checkBudget(chunks, budgets)`: `chunks` — `[{ name, gzip }]` (kB), `budgets` — `{ nom: limit }`, `'*'` — qolganlar uchun. Nomdan hash olib tashlanadi (`index-B7x9Qa2c.js` → `index`). Limitdan oshganlar uchun `'index: 198.66 kB > 170 kB'` qatorlarini qaytaring. Limiti yo'q chunk tekshirilmaydi.",
      R`function checkBudget(chunks, budgets) {
  return chunks.filter((c) => c.gzip > budgets[c.name]).map((c) => c.name + ': ' + c.gzip + ' kB > ' + budgets[c.name] + ' kB');
}`,
      R`function checkBudget(chunks, budgets) {
  const out = [];
  for (const c of chunks) {
    const name = c.name.replace(/-[A-Za-z0-9_-]{8}\.\w+$/, '');
    const limit = name in budgets ? budgets[name] : budgets['*'];
    if (limit !== undefined && c.gzip > limit) out.push(name + ': ' + c.gzip + ' kB > ' + limit + ' kB');
  }
  return out;
}`,
      [["checkBudget([{ name: 'index-B7x9Qa2c.js', gzip: 198.66 }, { name: 'Admin-3f9a1c2b.js', gzip: 13.05 }, { name: 'vendor-K1m2n3o4.js', gzip: 61 }], { index: 170, '*': 50 })", "['index: 198.66 kB > 170 kB', 'vendor: 61 kB > 50 kB']"],
        ["checkBudget([{ name: 'index-B7x9Qa2c.js', gzip: 100 }], { index: 170 })", '[]'],
        ["checkBudget([{ name: 'Admin-3f9a1c2b.js', gzip: 99 }], { index: 170 })", '[]']],
      "Avval nomni tozalang, keyin aniq limit yoki '*' ni oling."),
  ],

  3: [
    S("Import larni qayta yozish", "`rewriteImports(code, hash)`: yalang'och import manzili `/node_modules/.vite/deps/<nom>.js?v=<hash>` ga almashsin, nomdagi `/` → `_` (`@tanstack/react-query` → `@tanstack_react-query.js`). Nisbiy va mutlaq yo'llar o'zgarmaydi, tirnoq turi saqlanadi.",
      R`function rewriteImports(code, hash) {
  return code.replace(/from '(\w+)'/g, (m, s) => "from '/node_modules/.vite/deps/" + s + ".js?v=" + hash + "'");
}`,
      R`function rewriteImports(code, hash) {
  return code.replace(/(\bfrom\s*|\bimport\s*)(['"])([^'"]+)\2/g, (m, pre, q, spec) => {
    if (/^(\.{1,2}\/|\/|[a-z]+:)/i.test(spec)) return m;
    return pre + q + '/node_modules/.vite/deps/' + spec.replace(/\//g, '_') + '.js?v=' + hash + q;
  });
}`,
      [["rewriteImports(\"import React from 'react';\\nimport { a } from './a';\", 'ab12')", "\"import React from '/node_modules/.vite/deps/react.js?v=ab12';\\nimport { a } from './a';\""],
        ["rewriteImports(\"import { useQuery } from '@tanstack/react-query';\", 'x')", "\"import { useQuery } from '/node_modules/.vite/deps/@tanstack_react-query.js?v=x';\""],
        ["rewriteImports('import debounce from \"lodash-es/debounce\";', 'x')", "'import debounce from \"/node_modules/.vite/deps/lodash-es_debounce.js?v=x\";'"],
        ["rewriteImports(\"import 'normalize.css';\", 'h')", "\"import '/node_modules/.vite/deps/normalize.css.js?v=h';\""]],
      "Tirnoq ichidagi manzilni ushlang va yalang'och ekanini tekshiring."),
    S('Alias', "`resolveAlias(spec, aliases)`: `aliases` — `{ '@': '/src', '@ui': '/src/components/ui' }`. Manzil alias ga teng bo'lsa yoki `alias + '/'` bilan boshlansa almashtiriladi; eng uzun alias ustun. `@tanstack/react-query` kabi paketlar o'zgarmasin.",
      R`function resolveAlias(spec, aliases) {
  for (const k in aliases) if (spec.startsWith(k)) return aliases[k] + spec.slice(k.length);
  return spec;
}`,
      R`function resolveAlias(spec, aliases) {
  const keys = Object.keys(aliases).sort((a, b) => b.length - a.length);
  for (const k of keys) {
    if (spec === k || spec.startsWith(k + '/')) return aliases[k] + spec.slice(k.length);
  }
  return spec;
}`,
      [["resolveAlias('@/api/client', { '@': '/src', '@ui': '/src/components/ui' })", "'/src/api/client'"],
        ["resolveAlias('@ui/Button', { '@': '/src', '@ui': '/src/components/ui' })", "'/src/components/ui/Button'"],
        ["resolveAlias('@tanstack/react-query', { '@': '/src' })", "'@tanstack/react-query'"],
        ["resolveAlias('@', { '@': '/src' })", "'/src'"]],
      "Segment chegarasini tekshiring: '@' + '/'."),
    S('Dev proxy', "`proxyTarget(url, proxy)`: kalitlar tartibida birinchi mosini toping. Kalit `^` bilan boshlansa — RegExp, aks holda `startsWith`. Qiymat satr (`target`) yoki `{ target, rewrite? }`. Natija — `target` (oxiridagi `/` siz) + (rewrite qilingan) yo'l; mos kelmasa `null`.",
      R`const PROXY = {
  '/api': 'http://localhost:8080/',
  '/ws': { target: 'ws://localhost:8081' },
  '^/img/.*': { target: 'http://cdn.local', rewrite: (p) => p.replace(/^\/img/, '') },
};
function proxyTarget(url, proxy) {
  for (const k in proxy) if (url.startsWith(k)) return proxy[k] + url;
  return null;
}`,
      R`const PROXY = {
  '/api': 'http://localhost:8080/',
  '/ws': { target: 'ws://localhost:8081' },
  '^/img/.*': { target: 'http://cdn.local', rewrite: (p) => p.replace(/^\/img/, '') },
};
function proxyTarget(url, proxy) {
  for (const [key, value] of Object.entries(proxy)) {
    const opts = typeof value === 'string' ? { target: value } : value;
    const hit = key.startsWith('^') ? new RegExp(key).test(url) : url.startsWith(key);
    if (!hit) continue;
    const path = opts.rewrite ? opts.rewrite(url) : url;
    return opts.target.replace(/\/$/, '') + path;
  }
  return null;
}`,
      [["proxyTarget('/api/users?page=2', PROXY)", "'http://localhost:8080/api/users?page=2'"], ["proxyTarget('/img/a.png', PROXY)", "'http://cdn.local/a.png'"],
        ["proxyTarget('/ws', PROXY)", "'ws://localhost:8081/ws'"], ["proxyTarget('/about', PROXY)", 'null']],
      "Qiymatni avval `{ target }` ko'rinishiga keltirib oling."),
    S('HMR chegarasi', "`hmrPlan(importers, accepting, changed)`: `importers` — `{ modul: [uni import qilganlar] }`, `accepting` — o'zini accept qiladigan modullar. O'zgargan moduldan importer lar bo'ylab yuqoriga chiqing: accept qiluvchida to'xtang (chegara). Biror yo'l importer i yo'q modulga chegarasiz yetsa — `'full-reload'`. Aks holda chegaralar ro'yxati (alifbo tartibida).",
      R`function hmrPlan(importers, accepting, changed) {
  const ups = (importers[changed] || []).filter((m) => accepting.includes(m));
  return ups.length ? ups : 'full-reload';
}`,
      R`function hmrPlan(importers, accepting, changed) {
  const acc = new Set(accepting);
  const boundaries = new Set();
  const seen = new Set();
  function walk(m) {
    if (seen.has(m)) return true;
    seen.add(m);
    if (acc.has(m)) { boundaries.add(m); return true; }
    const ups = importers[m] || [];
    if (!ups.length) return false;
    return ups.every(walk);
  }
  return walk(changed) ? [...boundaries].sort() : 'full-reload';
}`,
      [["hmrPlan({ 'format.ts': ['Price.tsx', 'Cart.tsx'], 'Price.tsx': ['App.tsx'], 'Cart.tsx': ['App.tsx'], 'App.tsx': ['main.tsx'], 'main.tsx': [] }, ['Price.tsx', 'Cart.tsx', 'App.tsx'], 'format.ts')", "['Cart.tsx', 'Price.tsx']"],
        ["hmrPlan({ 'config.ts': ['main.tsx'], 'main.tsx': [] }, ['App.tsx'], 'config.ts')", "'full-reload'"],
        ["hmrPlan({ 'App.tsx': ['main.tsx'], 'main.tsx': [] }, ['App.tsx'], 'App.tsx')", "['App.tsx']"],
        ["hmrPlan({ 'u.ts': ['A.tsx', 'main.tsx'], 'A.tsx': ['main.tsx'], 'main.tsx': [] }, ['A.tsx'], 'u.ts')", "'full-reload'"]],
      "Har bir yo'l chegaraga yetishi kerak: every bilan tekshiring."),
    S('mergeConfig', "`mergeConfig(a, b)`: oddiy obyektlar chuqur birlashtirilsin, massivlar ulansin (`a` dan keyin `b`), `b` dagi oddiy qiymat `a` nikini bosadi, `b` dagi `undefined` e'tiborsiz. Kirish obyektlari o'zgarmasin.",
      R`function mergeConfig(a, b) {
  return { ...a, ...b };
}`,
      R`function mergeConfig(a, b) {
  const isObj = (v) => v !== null && typeof v === 'object' && !Array.isArray(v);
  const out = { ...a };
  for (const [k, v] of Object.entries(b)) {
    if (v === undefined) continue;
    const old = out[k];
    if (Array.isArray(old) && Array.isArray(v)) out[k] = [...old, ...v];
    else if (isObj(old) && isObj(v)) out[k] = mergeConfig(old, v);
    else out[k] = v;
  }
  return out;
}`,
      [["mergeConfig({ plugins: ['react'], server: { port: 5173, proxy: { '/api': 'x' } } }, { plugins: ['legacy'], server: { port: 3000 } })", "({ plugins: ['react', 'legacy'], server: { port: 3000, proxy: { '/api': 'x' } } })"],
        ["mergeConfig({ base: '/' }, { base: undefined, build: { outDir: 'out' } })", "({ base: '/', build: { outDir: 'out' } })"],
        ["(() => { const a = { server: { port: 1 } }; mergeConfig(a, { server: { port: 2 } }); return a.server.port; })()", '1']],
      "Rekursiya: ikkala tomon obyekt bo'lsa, ularni ham mergeConfig qiling."),
    S('Plugin tartibi', "`sortPlugins(plugins, command)`: `apply` bo'yicha filtrlang (`'serve'`, `'build'` yoki `(config, env) => boolean`, bu yerda `env = { command }`), keyin tartib: `enforce: 'pre'`, oddiylar, `enforce: 'post'`; guruh ichida asl tartib saqlansin. Nomlarni qaytaring.",
      R`const PLUGINS = [
  { name: 'a' }, { name: 'b', enforce: 'post' }, { name: 'c', enforce: 'pre' }, { name: 'd', apply: 'build' },
  { name: 'e', enforce: 'pre', apply: 'serve' }, { name: 'f', apply: (config, env) => env.command === 'build' },
];
function sortPlugins(plugins, command) {
  return plugins.sort((x, y) => (x.enforce === 'pre' ? -1 : 1)).map((p) => p.name);
}`,
      R`const PLUGINS = [
  { name: 'a' }, { name: 'b', enforce: 'post' }, { name: 'c', enforce: 'pre' }, { name: 'd', apply: 'build' },
  { name: 'e', enforce: 'pre', apply: 'serve' }, { name: 'f', apply: (config, env) => env.command === 'build' },
];
function sortPlugins(plugins, command) {
  const active = plugins.filter((p) => {
    if (!p.apply) return true;
    if (typeof p.apply === 'function') return p.apply({}, { command });
    return p.apply === command;
  });
  const rank = (p) => (p.enforce === 'pre' ? 0 : p.enforce === 'post' ? 2 : 1);
  return [0, 1, 2].flatMap((r) => active.filter((p) => rank(p) === r)).map((p) => p.name);
}`,
      [["sortPlugins(PLUGINS, 'serve')", "['c', 'e', 'a', 'b']"], ["sortPlugins(PLUGINS, 'build')", "['c', 'a', 'd', 'f', 'b']"],
        ["(() => { sortPlugins(PLUGINS, 'build'); return PLUGINS[0].name; })()", "'a'"]],
      "sort massivni joyida o'zgartiradi va bu comparator barqaror tartib bermaydi: guruhlab yig'ing."),
    S('transform zanjiri', "`runTransforms(plugins, code, id)`: plugin lar tartibida `transform(code, id)` chaqirilsin. `filter` (RegExp) bo'lsa va `id` ga mos kelmasa — o'tkazib yuboring. Natija `null`/`undefined` — kod o'zgarmaydi, satr — yangi kod, `{ code }` — yangi kod. `transform` i yo'q plugin o'tkazib yuboriladi.",
      R`function runTransforms(plugins, code, id) {
  return plugins.reduce((c, p) => p.transform(c, id), code);
}`,
      R`function runTransforms(plugins, code, id) {
  let current = code;
  for (const p of plugins) {
    if (!p.transform) continue;
    if (p.filter && !p.filter.test(id)) continue;
    const r = p.transform(current, id);
    if (r == null) continue;
    current = typeof r === 'string' ? r : r.code;
  }
  return current;
}`,
      [["runTransforms([{ transform: (c) => c + '!' }, { transform: () => null }, { transform: (c) => ({ code: c.toUpperCase() }) }], 'hi', 'a.js')", "'HI!'"],
        ["runTransforms([{ filter: /\\.css$/, transform: (c) => 'css:' + c }, { name: 'x' }, { transform: (c, id) => c + '@' + id }], 'x', 'a.ts')", "'x@a.ts'"]],
      "Har bir natija turini alohida ko'rib chiqing."),
    S('defineConfig natijasi', "`resolveConfig(config, command, mode)`: `config` obyekt yoki `({ command, mode }) => obyekt`. `mode` berilmasa: `serve` → `'development'`, `build` → `'production'`. Natijaga `mode` maydonini qo'shing.",
      R`function resolveConfig(config, command, mode) {
  const c = typeof config === 'function' ? config({ command, mode }) : config;
  return { ...c, mode };
}`,
      R`function resolveConfig(config, command, mode) {
  const m = mode || (command === 'build' ? 'production' : 'development');
  const c = typeof config === 'function' ? config({ command, mode: m }) : config;
  return { ...c, mode: m };
}`,
      [["resolveConfig({ base: '/' }, 'build')", "({ base: '/', mode: 'production' })"],
        ["resolveConfig(({ command }) => ({ base: command === 'build' ? '/app/' : '/' }), 'build')", "({ base: '/app/', mode: 'production' })"],
        ["resolveConfig(({ mode }) => ({ x: mode }), 'serve', 'staging')", "({ x: 'staging', mode: 'staging' })"],
        ["resolveConfig(({ mode }) => ({ x: mode }), 'serve')", "({ x: 'development', mode: 'development' })"]],
      "Standart mode ni funksiyani chaqirishdan OLDIN hisoblang."),
    S('Port tanlash', "`pickPort(start, used, strictPort)`: `start` bo'sh bo'lsa uni qaytaring. Band bo'lsa: `strictPort` true — `Error('Port 5173 is already in use')`, aks holda keyingi bo'sh portni toping.",
      R`function pickPort(start, used, strictPort) {
  return used.includes(start) ? start + 1 : start;
}`,
      R`function pickPort(start, used, strictPort) {
  if (!used.includes(start)) return start;
  if (strictPort) throw new Error('Port ' + start + ' is already in use');
  let p = start;
  while (used.includes(p)) p++;
  return p;
}`,
      [["pickPort(5173, [], false)", '5173'], ["pickPort(5173, [5173, 5174], false)", '5175'],
        ["(() => { try { pickPort(5173, [5173], true); return 'ok'; } catch (e) { return e.message; } })()", "'Port 5173 is already in use'"]],
      "Bo'sh port topilguncha sikl bilan oshiring."),
    S('Alias → tsconfig paths', "`toTsPaths(aliases)`: `{ '@': './src', '~': './src/assets/' }` → `{ '@/*': ['./src/*'], '~/*': ['./src/assets/*'] }`. Qiymat oxiridagi `/` olib tashlanadi.",
      R`function toTsPaths(aliases) {
  const out = {};
  for (const k in aliases) out[k] = [aliases[k]];
  return out;
}`,
      R`function toTsPaths(aliases) {
  const out = {};
  for (const [k, v] of Object.entries(aliases)) out[k + '/*'] = [v.replace(/\/$/, '') + '/*'];
  return out;
}`,
      [["toTsPaths({ '@': './src', '~': './src/assets/' })", "({ '@/*': ['./src/*'], '~/*': ['./src/assets/*'] })"], ["toTsPaths({})", '({})']],
      "TypeScript paths da kalit ham, qiymat ham `/*` bilan tugaydi."),
  ],

  4: [
    S('.env ni o\'qish', "`parseEnv(text)`: `KEY=VALUE` qatorlari. Bo'sh va `#` bilan boshlangan qatorlar o'tkazilsin; qiymat birinchi `=` dan keyin; kalit va qiymat chetidagi bo'sh joy olib tashlansin. Qo'shtirnoq yoki bittatirnoq ichidagi qiymat — ichki qismi (qo'shtirnoqda `\\n` → yangi qator). Tirnoqsiz qiymatdagi ` #` dan keyingi qism — izoh.",
      R`function parseEnv(text) {
  const out = {};
  text.split('\n').forEach((line) => {
    const [k, v] = line.split('=');
    if (k) out[k] = v;
  });
  return out;
}`,
      R`function parseEnv(text) {
  const out = {};
  for (const raw of text.split(/\r?\n/)) {
    const line = raw.trim();
    if (!line || line.startsWith('#')) continue;
    const i = line.indexOf('=');
    if (i < 0) continue;
    const key = line.slice(0, i).trim();
    let value = line.slice(i + 1).trim();
    const q = value[0];
    if ((q === '"' || q === "'") && value.length > 1 && value.endsWith(q)) {
      value = value.slice(1, -1);
      if (q === '"') value = value.replace(/\\n/g, '\n');
    } else {
      const h = value.indexOf(' #');
      if (h >= 0) value = value.slice(0, h).trim();
    }
    out[key] = value;
  }
  return out;
}`,
      [["parseEnv(\"# izoh\\nVITE_API=https://x.uz/a=b\\n\\nVITE_NAME = Qadam  \\nDB='p#ss'\")", "({ VITE_API: 'https://x.uz/a=b', VITE_NAME: 'Qadam', DB: 'p#ss' })"],
        ["parseEnv('A=1 # sharh\\nB=\"x\\\\ny\"')", "({ A: '1', B: 'x\\ny' })"]],
      "split('=') qiymatdagi `=` ni ham bo'lib yuboradi: indexOf bilan birinchisini toping."),
    S('Env fayllar ustuvorligi', "`loadEnv(files, mode, processEnv)`: `files` — tahlil qilingan fayllar (`{ '.env': {...}, ... }`). Tartib (keyingisi ustun): `.env`, `.env.local`, `.env.[mode]`, `.env.[mode].local`, va oxirida `processEnv` (terminal) — u hammasidan ustun.",
      R`const FILES = {
  '.env': { VITE_API: 'a', VITE_X: '1' },
  '.env.local': { VITE_API: 'b' },
  '.env.development': { VITE_API: 'c' },
  '.env.production': { VITE_API: 'p' },
  '.env.production.local': { VITE_X: '9' },
};
function loadEnv(files, mode, processEnv) {
  return Object.assign({}, files['.env'], files['.env.' + mode], files['.env.local'], processEnv);
}`,
      R`const FILES = {
  '.env': { VITE_API: 'a', VITE_X: '1' },
  '.env.local': { VITE_API: 'b' },
  '.env.development': { VITE_API: 'c' },
  '.env.production': { VITE_API: 'p' },
  '.env.production.local': { VITE_X: '9' },
};
function loadEnv(files, mode, processEnv) {
  const order = ['.env', '.env.local', '.env.' + mode, '.env.' + mode + '.local'];
  return Object.assign({}, ...order.map((f) => files[f] || {}), processEnv || {});
}`,
      [["loadEnv(FILES, 'development', {})", "({ VITE_API: 'c', VITE_X: '1' })"], ["loadEnv(FILES, 'production', {})", "({ VITE_API: 'p', VITE_X: '9' })"],
        ["loadEnv(FILES, 'staging', { VITE_X: 'cli' })", "({ VITE_API: 'b', VITE_X: 'cli' })"]],
      "Object.assign da keyingi argument oldingisini bosadi."),
    S('Kodga nima tushadi?', "`clientEnv(env, { mode, command, base })`: faqat aynan `VITE_` bilan boshlanadigan kalitlar (katta harf) va `MODE`, `DEV`, `PROD`, `BASE_URL` (standart `'/'`), `SSR: false`. `PROD` — `command === 'build'`, `DEV` — uning teskarisi.",
      R`function clientEnv(env, opts) {
  const out = {};
  for (const k in env) if (k.toUpperCase().startsWith('VITE')) out[k] = env[k];
  return { ...out, MODE: opts.mode, DEV: opts.mode === 'development', PROD: opts.mode === 'production', BASE_URL: opts.base, SSR: false };
}`,
      R`function clientEnv(env, opts) {
  const out = {};
  for (const k in env) if (k.startsWith('VITE_')) out[k] = env[k];
  const prod = opts.command === 'build';
  return { ...out, MODE: opts.mode, DEV: !prod, PROD: prod, BASE_URL: opts.base || '/', SSR: false };
}`,
      [["clientEnv({ VITE_API: 'x', DB_PASS: 's', VITE: 'y', vite_low: 'z' }, { mode: 'staging', command: 'build', base: '/app/' })", "({ VITE_API: 'x', MODE: 'staging', DEV: false, PROD: true, BASE_URL: '/app/', SSR: false })"],
        ["clientEnv({}, { mode: 'development', command: 'serve' })", "({ MODE: 'development', DEV: true, PROD: false, BASE_URL: '/', SSR: false })"]],
      "`vite build --mode staging` ham production build."),
    S("O'zgaruvchini o'zgaruvchi ichida ishlatish", "`expandEnv(env)`: qiymatlardagi `${NOM}` boshqa kalit qiymatiga almashsin (u ham kengaytirilgan bo'lsin), noma'lum nom → bo'sh satr. Oldida teskari chiziq bo'lsa (`\\${X}`) — almashtirilmaydi, faqat teskari chiziq olib tashlanadi.",
      R`function expandEnv(env) {
  const out = {};
  for (const k in env) out[k] = env[k].replace(/\$\{(\w+)\}/g, (m, n) => env[n]);
  return out;
}`,
      R`function expandEnv(env) {
  const out = {};
  const get = (name, depth) => (name in env && depth < 10 ? expand(env[name], depth + 1) : '');
  const expand = (value, depth) => value.replace(/(\\?)\$\{(\w+)\}/g, (m, esc, name) => (esc ? m.slice(1) : get(name, depth)));
  for (const k of Object.keys(env)) out[k] = expand(env[k], 0);
  return out;
}`,
      [["expandEnv({ HOST: 'api.qadam.uz', VITE_API: 'https://${HOST}/v1' })", "({ HOST: 'api.qadam.uz', VITE_API: 'https://api.qadam.uz/v1' })"],
        ["expandEnv({ A: '${B}-x', B: '${C}', C: 'c' })", "({ A: 'c-x', B: 'c', C: 'c' })"],
        ["expandEnv({ P: 'pa\\\\${X}ss', Q: '${MISSING}' })", "({ P: 'pa${X}ss', Q: '' })"]],
      "Qiymatni almashtirishda o'sha qiymatni ham kengaytiring (rekursiya, chuqurlik cheklovi bilan)."),
    S("Asset manzili", "`assetUrl(base, file)`: `base` — `'/'`, `'/app/'`, `'/app'`, `'./'` yoki `'https://cdn.x/'`; `file` — `'assets/logo-a1.png'` (oldida `/` bo'lishi mumkin). Orasida aynan bitta `/` bo'lsin.",
      R`function assetUrl(base, file) {
  return base + file;
}`,
      R`function assetUrl(base, file) {
  return base.replace(/\/+$/, '') + '/' + file.replace(/^\/+/, '');
}`,
      [["assetUrl('/', 'assets/logo-a1.png')", "'/assets/logo-a1.png'"], ["assetUrl('/app/', 'assets/a.js')", "'/app/assets/a.js'"],
        ["assetUrl('/app', 'assets/a.js')", "'/app/assets/a.js'"], ["assetUrl('/app/', '/assets/a.js')", "'/app/assets/a.js'"], ["assetUrl('./', 'assets/a.js')", "'./assets/a.js'"], ["assetUrl('https://cdn.x/', 'assets/a.js')", "'https://cdn.x/assets/a.js'"]],
      "Ikki chetdagi `/` larni olib tashlab, bitta `/` bilan ulang."),
    S('Inline yoki fayl', "`inlineAsset(file, size, limit = 4096)`: `?inline` bilan tugasa — `'inline'`, `?url` — `'file'`. Aks holda `size < limit` bo'lsa `'inline'` (teng bo'lsa — fayl), `limit` 0 bo'lsa hech qachon inline emas.",
      R`function inlineAsset(file, size, limit = 4096) {
  return size <= limit ? 'inline' : 'file';
}`,
      R`function inlineAsset(file, size, limit = 4096) {
  if (file.endsWith('?inline')) return 'inline';
  if (file.endsWith('?url')) return 'file';
  return size < limit ? 'inline' : 'file';
}`,
      [["inlineAsset('icon.svg', 1200)", "'inline'"], ["inlineAsset('photo.jpg', 4096)", "'file'"], ["inlineAsset('photo.jpg', 100, 0)", "'file'"],
        ["inlineAsset('big.png?inline', 90000)", "'inline'"], ["inlineAsset('small.png?url', 100)", "'file'"]],
      "Chegara qat'iy: kichik bo'lsa."),
    S('define almashtirish', "`replaceDefines(code, defines)`: kalitlar (`__APP_VERSION__`, `import.meta.env.DEV`) butun so'z sifatida almashtirilsin: oldida harf, raqam, `$` yoki `.` bo'lsa yoki keyin harf/raqam/`$` kelsa — tegmang. Uzunroq kalit avval.",
      R`function replaceDefines(code, defines) {
  for (const k in defines) code = code.split(k).join(defines[k]);
  return code;
}`,
      R`function replaceDefines(code, defines) {
  const keys = Object.keys(defines).sort((a, b) => b.length - a.length);
  for (const k of keys) {
    const esc = k.replace(/[.*+?^$(){}|[\]\\]/g, '\\$&');
    code = code.replace(new RegExp('(?<![\\w$.])' + esc + '(?![\\w$])', 'g'), defines[k]);
  }
  return code;
}`,
      [["replaceDefines('console.log(__APP_VERSION__, __APP_VERSION__X)', { __APP_VERSION__: '\"1.2.0\"' })", "'console.log(\"1.2.0\", __APP_VERSION__X)'"],
        ["replaceDefines('if (import.meta.env.DEV && import.meta.env.DEVTOOLS) x()', { 'import.meta.env.DEV': 'false' })", "'if (false && import.meta.env.DEVTOOLS) x()'"],
        ["replaceDefines('a.__FLAG__ + __FLAG__', { __FLAG__: 'true' })", "'a.__FLAG__ + true'"]],
      "RegExp da lookbehind va lookahead bilan so'z chegarasini qo'lda belgilang."),
    S('vite-env.d.ts', "`envDts(keys)`: faqat `VITE_` kalitlar, alifbo tartibida, quyidagi matn: `interface ImportMetaEnv {` keyin har biri uchun `  readonly KEY: string;` va `}` (qatorlar `\\n` bilan). Kalit bo'lmasa ichi bo'sh interfeys: `'interface ImportMetaEnv {\\n}'`.",
      R`function envDts(keys) {
  return 'interface ImportMetaEnv {\n' + keys.map((k) => '  ' + k + ': string;').join('\n') + '\n}';
}`,
      R`function envDts(keys) {
  const lines = keys.filter((k) => k.startsWith('VITE_')).sort().map((k) => '  readonly ' + k + ': string;');
  return ['interface ImportMetaEnv {', ...lines, '}'].join('\n');
}`,
      [["envDts(['VITE_B', 'DB', 'VITE_A'])", "'interface ImportMetaEnv {\\n  readonly VITE_A: string;\\n  readonly VITE_B: string;\\n}'"], ["envDts(['SECRET'])", "'interface ImportMetaEnv {\\n}'"]],
      "Filtr, sort va readonly."),
    S('manifest.json dan teglar', "`manifestTags(manifest, entry)`: entry va uning tranzitiv `imports` lari bo'yicha HTML teglar ro'yxati: avval CSS lar (import qilingan chunk lar CSS i chuqurlik bo'yicha, keyin entry niki, takrorlanmasdan) `<link rel=\"stylesheet\" href=\"/...\">`, keyin `<script type=\"module\" src=\"/...\"></script>`, keyin har bir import uchun `<link rel=\"modulepreload\" href=\"/...\">` (DFS, takrorlanmasdan).",
      R`const M = {
  'src/main.tsx': { file: 'assets/main-a1.js', css: ['assets/main-c1.css'], imports: ['_vendor-v1.js', '_utils-u1.js'], isEntry: true },
  '_vendor-v1.js': { file: 'assets/vendor-v1.js', css: ['assets/vendor-c2.css'] },
  '_utils-u1.js': { file: 'assets/utils-u1.js', imports: ['_vendor-v1.js'] },
};
function manifestTags(manifest, entry) {
  const e = manifest[entry];
  return [...(e.css || []).map((c) => '<link rel="stylesheet" href="/' + c + '">'), '<script type="module" src="/' + e.file + '"></script>'];
}`,
      R`const M = {
  'src/main.tsx': { file: 'assets/main-a1.js', css: ['assets/main-c1.css'], imports: ['_vendor-v1.js', '_utils-u1.js'], isEntry: true },
  '_vendor-v1.js': { file: 'assets/vendor-v1.js', css: ['assets/vendor-c2.css'] },
  '_utils-u1.js': { file: 'assets/utils-u1.js', imports: ['_vendor-v1.js'] },
};
function manifestTags(manifest, entry) {
  const css = [];
  const pre = [];
  const seen = new Set();
  const addCss = (list) => (list || []).forEach((c) => { if (!css.includes(c)) css.push(c); });
  const walk = (key) => {
    for (const imp of manifest[key].imports || []) {
      if (seen.has(imp)) continue;
      seen.add(imp);
      pre.push(manifest[imp].file);
      walk(imp);
      addCss(manifest[imp].css);
    }
  };
  walk(entry);
  addCss(manifest[entry].css);
  return [
    ...css.map((c) => '<link rel="stylesheet" href="/' + c + '">'),
    '<script type="module" src="/' + manifest[entry].file + '"></script>',
    ...pre.map((f) => '<link rel="modulepreload" href="/' + f + '">'),
  ];
}`,
      [["manifestTags(M, 'src/main.tsx')", `['<link rel="stylesheet" href="/assets/vendor-c2.css">', '<link rel="stylesheet" href="/assets/main-c1.css">', '<script type="module" src="/assets/main-a1.js"></script>', '<link rel="modulepreload" href="/assets/vendor-v1.js">', '<link rel="modulepreload" href="/assets/utils-u1.js">']`],
        ["manifestTags(M, '_vendor-v1.js')", `['<link rel="stylesheet" href="/assets/vendor-c2.css">', '<script type="module" src="/assets/vendor-v1.js"></script>']`]],
      "Import lar bo'ylab rekursiv yuring, CSS ni ichkaridan tashqariga yig'ing."),
    S("outDir ni tozalash xavfsizmi?", "`shouldEmptyOutDir(root, outDir, flag)`: `flag` boolean bo'lsa — o'sha. Aks holda `outDir` (`root` ga nisbatan yoki mutlaq) `root` ICHIDA bo'lsagina true; `root` ning o'zi yoki tashqarisi — false. `/home/ali/app-old` — `/home/ali/app` ichida emas!",
      R`function shouldEmptyOutDir(root, outDir, flag) {
  return flag ?? !outDir.startsWith('..');
}`,
      R`function shouldEmptyOutDir(root, outDir, flag) {
  if (typeof flag === 'boolean') return flag;
  const parts = outDir.startsWith('/') ? [] : root.split('/').filter(Boolean);
  for (const seg of outDir.split('/')) {
    if (seg === '..') parts.pop();
    else if (seg && seg !== '.') parts.push(seg);
  }
  const abs = '/' + parts.join('/');
  return abs.startsWith(root.replace(/\/$/, '') + '/');
}`,
      [["shouldEmptyOutDir('/home/ali/app', 'dist')", 'true'], ["shouldEmptyOutDir('/home/ali/app', '../server/public')", 'false'],
        ["shouldEmptyOutDir('/home/ali/app', '/home/ali/app-old/dist')", 'false'], ["shouldEmptyOutDir('/home/ali/app', '../server/public', true)", 'true'],
        ["shouldEmptyOutDir('/home/ali/app', '.')", 'false'], ["shouldEmptyOutDir('/home/ali/app', 'dist', false)", 'false']],
      "Avval mutlaq yo'lni hisoblang, keyin `root + '/'` bilan boshlanishini tekshiring."),
  ],

  5: [
    S('VLQ ni ochish', "`decodeVLQ(str)` Base64 VLQ satrini sonlar massiviga aylantirsin. Har bir belgi 6 bit: 32 (eng katta bit) — davomi bor, pastki 5 bit — qiymat (har keyingi belgi 5 bit chapga). Tayyor sonning eng kichik biti — ishora (1 — manfiy), qolgani `>>> 1`.",
      R`${B64}
function decodeVLQ(str) {
  return [...str].map((ch) => {
    const v = B64.indexOf(ch);
    return v & 1 ? -(v >> 1) : v >> 1;
  });
}`,
      `${B64}\n${DECODE}`,
      [["decodeVLQ('AAAA')", '[0, 0, 0, 0]'], ["decodeVLQ('AACA')", '[0, 0, 1, 0]'], ["decodeVLQ('gBAAD')", '[16, 0, 0, -1]'], ["decodeVLQ('2HwB')", '[123, 24]']],
      "Davomi bit (32) bo'lsa, siljishni 5 ga oshirib keyingi belgiga o'ting."),
    S('VLQ ga kodlash', "`encodeVLQ(nums)` — teskari amal: son → `n << 1` (manfiy bo'lsa `(-n << 1) | 1`), keyin 5 bitdan bo'lib, keyingi qismi bor bo'lsa 32 bitini yoqib, Base64 belgiga aylantiring.",
      R`${B64}
function encodeVLQ(nums) {
  return nums.map((n) => B64[n < 0 ? (-n << 1) | 1 : n << 1]).join('');
}`,
      R`${B64}
function encodeVLQ(nums) {
  let s = '';
  for (const n of nums) {
    let v = n < 0 ? (-n << 1) | 1 : n << 1;
    do {
      let d = v & 31;
      v >>>= 5;
      if (v > 0) d |= 32;
      s += B64[d];
    } while (v > 0);
  }
  return s;
}`,
      [["encodeVLQ([0, 0, 1, 0])", "'AACA'"], ["encodeVLQ([16, 0, 0, -1])", "'gBAAD'"], ["encodeVLQ([123, 24])", "'2HwB'"]],
      "do...while — kamida bitta belgi yoziladi."),
    S('mappings ni ochish', "`decodeMappings(mappings)`: `;` — generated qatorlar, `,` — segmentlar. Segment qiymatlari NISBIY: generated ustun har qatorda 0 dan qayta boshlanadi, manba indeksi, manba qatori, manba ustuni va nom indeksi butun fayl bo'ylab yig'iladi. Masalan, 2-qatordagi manba ustuni 1-qatorning oxirgi qiymatidan davom etadi. Natija — mutlaq qiymatlar: `[[ [genCol, src, line, col], ... ], ...]` (1 yoki 5 elementli segmentlar o'z uzunligida).",
      R`${B64}
${DECODE}
function decodeMappings(mappings) {
  let gen = 0, src = 0, line = 0, col = 0;
  return mappings.split(';').map((l) => (l ? l.split(',').map((seg) => {
    const v = decodeVLQ(seg);
    gen += v[0]; src += v[1]; line += v[2]; col += v[3];
    return [gen, src, line, col];
  }) : []));
}`,
      R`${B64}
${DECODE}
function decodeMappings(mappings) {
  let src = 0, line = 0, col = 0, name = 0;
  return mappings.split(';').map((l) => {
    let gen = 0;
    if (!l) return [];
    return l.split(',').map((seg) => {
      const v = decodeVLQ(seg);
      gen += v[0];
      if (v.length === 1) return [gen];
      src += v[1]; line += v[2]; col += v[3];
      if (v.length === 5) { name += v[4]; return [gen, src, line, col, name]; }
      return [gen, src, line, col];
    });
  });
}`,
      [["decodeMappings('AAAA,EAAE;AACA,EAAE')", '[[[0, 0, 0, 0], [2, 0, 0, 2]], [[0, 0, 1, 2], [2, 0, 1, 4]]]'],
        ["decodeMappings('IAAI;;IAAI')", '[[[4, 0, 0, 4]], [], [[4, 0, 0, 8]]]'],
        ["decodeMappings('AAAAA,CAACC')", '[[[0, 0, 0, 0, 0], [1, 0, 0, 1, 1]]]']],
      "Generated ustun hisoblagichini har qator boshida nolga qaytaring."),
    S('Asl joyni topish', "`originalPosition(decoded, genLine, genCol)`: `decoded` — ochilgan mappings (qatorlar 0 dan). Shu qatorda `genCol` dan kichik yoki teng eng katta ustunli segmentni toping va `{ line: manbaQatori + 1, column: manbaUstuni }` qaytaring. Topilmasa `null`.",
      R`function originalPosition(decoded, genLine, genCol) {
  const seg = (decoded[genLine] || []).find((s) => s[0] === genCol);
  return seg ? { line: seg[2] + 1, column: seg[3] } : null;
}`,
      R`function originalPosition(decoded, genLine, genCol) {
  let best = null;
  for (const s of decoded[genLine] || []) {
    if (s.length < 4) continue;
    if (s[0] <= genCol && (!best || s[0] > best[0])) best = s;
  }
  return best ? { line: best[2] + 1, column: best[3] } : null;
}`,
      [["originalPosition([[[0, 0, 0, 0], [10, 0, 2, 4], [25, 0, 3, 0]], [[0, 0, 7, 2]]], 0, 12)", '({ line: 3, column: 4 })'],
        ["originalPosition([[[0, 0, 0, 0], [10, 0, 2, 4], [25, 0, 3, 0]]], 0, 25)", '({ line: 4, column: 0 })'],
        ["originalPosition([[[0, 0, 0, 0]], [[0, 0, 7, 2]]], 1, 0)", '({ line: 8, column: 2 })'],
        ["originalPosition([[[5, 0, 0, 0]]], 0, 2)", 'null'], ["originalPosition([[]], 2, 0)", 'null']],
      "Aniq moslik kam uchraydi: chapdagi eng yaqin segmentni oling."),
    S('Optional chaining ni pasaytirish', "`lowerOptional(expr)`: faqat nom va `.`/`?.` dan iborat ifoda. Har `?.` dan oldingi qism `null` ga tekshiriladi: `a?.b?.c` → `'(a == null || a.b == null ? void 0 : a.b.c)'`. `?.` yo'q bo'lsa — o'zgarmaydi.",
      R`function lowerOptional(expr) {
  return expr.replace(/\?\./g, '.');
}`,
      R`function lowerOptional(expr) {
  const parts = expr.split('?.');
  if (parts.length === 1) return expr;
  const checks = [];
  let acc = parts[0];
  for (let i = 1; i < parts.length; i++) {
    checks.push(acc + ' == null');
    acc += '.' + parts[i];
  }
  return '(' + checks.join(' || ') + ' ? void 0 : ' + acc + ')';
}`,
      [["lowerOptional('user?.name')", "'(user == null ? void 0 : user.name)'"],
        ["lowerOptional('user?.address?.city')", "'(user == null || user.address == null ? void 0 : user.address.city)'"],
        ["lowerOptional('cfg.server?.port')", "'(cfg.server == null ? void 0 : cfg.server.port)'"], ["lowerOptional('a.b.c')", "'a.b.c'"],
        ["(() => { const user = { address: null }; return eval(lowerOptional('user?.address?.city')); })()", 'undefined']],
      "`?.` bo'yicha bo'ling va har qadamda tekshiruv qo'shing."),
    S("Qaysi sintaksis o'giriladi?", "`needsTransform(features, targets)`: `SUPPORT` jadvalida har bir imkoniyat uchun brauzerlarning minimal versiyasi. Target dagi biror brauzer versiyasi minimaldan past bo'lsa yoki jadvalda bu brauzer yo'q bo'lsa — imkoniyat o'giriladi. O'giriladiganlarni kirish tartibida qaytaring.",
      R`const SUPPORT = {
  'optional-chaining': { chrome: 80, firefox: 74, safari: 13.1 },
  'nullish-coalescing': { chrome: 80, firefox: 72, safari: 13.1 },
  'class-static-block': { chrome: 94, firefox: 93, safari: 16.4 },
  'top-level-await': { chrome: 89, firefox: 89, safari: 15 },
};
function needsTransform(features, targets) {
  return features.filter((f) => targets.chrome < SUPPORT[f].chrome);
}`,
      R`const SUPPORT = {
  'optional-chaining': { chrome: 80, firefox: 74, safari: 13.1 },
  'nullish-coalescing': { chrome: 80, firefox: 72, safari: 13.1 },
  'class-static-block': { chrome: 94, firefox: 93, safari: 16.4 },
  'top-level-await': { chrome: 89, firefox: 89, safari: 15 },
};
function needsTransform(features, targets) {
  return features.filter((f) => Object.entries(targets).some(([browser, version]) => {
    const min = SUPPORT[f] && SUPPORT[f][browser];
    return min === undefined || version < min;
  }));
}`,
      [["needsTransform(['optional-chaining', 'class-static-block', 'top-level-await'], { chrome: 90, safari: 15 })", "['class-static-block']"],
        ["needsTransform(['optional-chaining', 'nullish-coalescing'], { safari: 13 })", "['optional-chaining', 'nullish-coalescing']"],
        ["needsTransform(['top-level-await'], { edge: 100 })", "['top-level-await']"]],
      "Har bir target brauzerini tekshiring, faqat chrome ni emas."),
    S('Polyfill lar', "`polyfillsFor(code, targets)`: kodda ishlatilgan API larni toping: `.at(` → `es.array.at` (chrome 92), `structuredClone(` → `web.structured-clone` (98), `Object.hasOwn(` → `es.object.has-own` (93), `.findLast(` → `es.array.find-last` (97). `targets.chrome` minimaldan kichik bo'lganlarini alifbo tartibida qaytaring.",
      R`const APIS = [['at(', 'es.array.at', 92], ['structuredClone(', 'web.structured-clone', 98], ['hasOwn(', 'es.object.has-own', 93], ['findLast(', 'es.array.find-last', 97]];
function polyfillsFor(code, targets) {
  return APIS.filter(([s, , v]) => code.includes(s) && targets.chrome < v).map((a) => a[1]);
}`,
      R`const APIS = [[/\.at\(/, 'es.array.at', 92], [/\bstructuredClone\(/, 'web.structured-clone', 98], [/\bObject\.hasOwn\(/, 'es.object.has-own', 93], [/\.findLast\(/, 'es.array.find-last', 97]];
function polyfillsFor(code, targets) {
  return APIS.filter(([re, , v]) => re.test(code) && targets.chrome < v).map((a) => a[1]).sort();
}`,
      [["polyfillsFor(\"const x = arr.at(-1); Object.hasOwn(o, 'k');\", { chrome: 92 })", "['es.object.has-own']"],
        ["polyfillsFor('structuredClone(state); list.findLast(f); s.at(0)', { chrome: 90 })", "['es.array.at', 'es.array.find-last', 'web.structured-clone']"],
        ["polyfillsFor('const at = 1; format(at)', { chrome: 50 })", '[]']],
      "`format(` ham `at(` bilan tugaydi: oldida nuqta borligini tekshiring."),
    S('esbuild loader', "`loaderFor(file, custom = {})`: kengaytma — oxirgi `/` dan keyingi nomning oxirgi nuqtasidan keyin, kichik harfda. `?raw` bilan tugasa `'text'`. `custom` (`{ '.svg': 'text' }`) ustun. Jadval: js/mjs/cjs → js, jsx, ts/mts/cts → ts, tsx, css, json, png/jpg/svg/woff2 → file. Topilmasa `null`.",
      R`const MAP = { js: 'js', jsx: 'jsx', ts: 'ts', tsx: 'tsx', css: 'css', json: 'json', png: 'file', svg: 'file' };
function loaderFor(file, custom = {}) {
  const ext = file.split('.')[1];
  return MAP[ext] || null;
}`,
      R`const MAP = { js: 'js', mjs: 'js', cjs: 'js', jsx: 'jsx', ts: 'ts', mts: 'ts', cts: 'ts', tsx: 'tsx', css: 'css', json: 'json', png: 'file', jpg: 'file', svg: 'file', woff2: 'file' };
function loaderFor(file, custom = {}) {
  if (file.endsWith('?raw')) return 'text';
  const name = file.split('?')[0].split('/').pop();
  const dot = name.lastIndexOf('.');
  if (dot < 0) return null;
  const ext = name.slice(dot + 1).toLowerCase();
  if (custom['.' + ext]) return custom['.' + ext];
  return MAP[ext] || null;
}`,
      [["loaderFor('src/App.TSX')", "'tsx'"], ["loaderFor('src/types.d.ts')", "'ts'"], ["loaderFor('logo.svg', { '.svg': 'text' })", "'text'"],
        ["loaderFor('readme')", 'null'], ["loaderFor('src/v1.2/data')", 'null'], ["loaderFor('shader.glsl?raw')", "'text'"], ["loaderFor('a.mjs')", "'js'"]],
      "Papka nomidagi nuqta kengaytma emas: avval fayl nomini ajrating."),
    S("console ni olib tashlash", "`dropConsole(code, keep)`: `console.metod(...)` chaqiruvlarini (ichma-ich qavslar bilan, keyingi `;` ham) olib tashlang, `keep` dagi metodlardan tashqari. `myconsole.log` kabi boshqa nomlarga tegmang.",
      R`function dropConsole(code, keep) {
  return code.replace(/console\.\w+\([^)]*\);?/g, '');
}`,
      R`function dropConsole(code, keep) {
  let out = '';
  let i = 0;
  const re = /(?<![\w$.])console\.(\w+)\(/g;
  let m;
  while ((m = re.exec(code))) {
    if (keep.includes(m[1])) continue;
    let depth = 1;
    let j = re.lastIndex;
    while (j < code.length && depth) {
      if (code[j] === '(') depth++;
      else if (code[j] === ')') depth--;
      j++;
    }
    if (code[j] === ';') j++;
    out += code.slice(i, m.index);
    i = j;
    re.lastIndex = j;
  }
  return out + code.slice(i);
}`,
      [["dropConsole('a();\\nconsole.log(fmt(x, (y)));\\nb();', [])", "'a();\\n\\nb();'"],
        ["dropConsole(\"console.error('e'); console.log('l');\", ['error'])", "\"console.error('e'); \""],
        ["dropConsole('myconsole.log(1); console.debug(2)', [])", "'myconsole.log(1); '"]],
      "Qavslar chuqurligini sanab, yopilgan joyni toping."),
    S('Litsenziya izohlari', "`legalComments(code)`: saqlanadigan izohlarni tartib bilan qaytaring: `/*!` yoki `//!` bilan boshlanganlar va ichida `@license` yoki `@preserve` borlar. Oddiy izohlar kirmaydi.",
      R`function legalComments(code) {
  return code.match(/\/\*![\s\S]*?\*\//g) || [];
}`,
      R`function legalComments(code) {
  const all = code.match(/\/\*[\s\S]*?\*\/|\/\/[^\n]*/g) || [];
  return all.filter((c) => c.startsWith('/*!') || c.startsWith('//!') || /@license|@preserve/.test(c));
}`,
      [["legalComments('/*! MIT (c) Ali */\\nvar a=1;/* oddiy */\\n/** @license Apache-2.0 */\\n// @license ISC\\n// oddiy\\n//! saqla')", "['/*! MIT (c) Ali */', '/** @license Apache-2.0 */', '// @license ISC', '//! saqla']"],
        ["legalComments('var a = 1; // x')", '[]']],
      "Avval barcha izohlarni oling, keyin filtrlang."),
  ],
});
