// Build tools labs, lessons 6-9. Plain JavaScript labs checked by lab-check.cjs (solution passes, starter fails).
// S(title, task, starter, solution, [[call, expect]], hint). Code is written with String.raw so backslashes stay as typed;
// never write a dollar sign followed by an opening brace inside String.raw code.
const R = String.raw;

// A small glob helper shared by several labs (given to the learner, not part of the task).
const GLOB = R`// tayyor yordamchi: '**/' '**' '*' '?' va '{a,b}' ni qo'llaydi
const esc = (s) => s.replace(/[.+^$()|[\]\\]/g, '\\$&');
function globToRegExp(glob) {
  let re = '';
  for (let i = 0; i < glob.length; i++) {
    const c = glob[i];
    if (c === '*') {
      if (glob[i + 1] === '*') {
        if (glob[i + 2] === '/') { re += '(?:.*/)?'; i += 2; } else { re += '.*'; i += 1; }
      } else re += '[^/]*';
    } else if (c === '?') re += '[^/]';
    else if (c === '{') {
      const end = glob.indexOf('}', i);
      re += '(?:' + glob.slice(i + 1, end).split(',').map(esc).join('|') + ')';
      i = end;
    } else re += esc(c);
  }
  return new RegExp('^' + re + '$');
}`;

const STRIP = R`// tayyor yordamchi
function stripHash(file) {
  return file.replace(/-[A-Za-z0-9_-]{8}(?=\.)/, '');
}`;

const COMMIT_RE = R`/^(\w+)(?:\(([^()]+)\))?(!)?: (.+)$/`;

module.exports = ({ S }) => ({
  6: [
    S('Build chiqishini o\'qish', "`parseBuildOutput(text)` Vite chiqishidan fayllar ro'yxatini yasasin: `{ file, size, gzip }` (kB da, son). Minglik ajratuvchi vergul (`1,612.40`) bo'lishi mumkin, gzip bo'lmasa `null`. Fayl qatori bo'lmaganlar (`vite v7...`, `✓ 42 modules`) o'tkazib yuborilsin.",
      R`function parseBuildOutput(text) {
  return text.split('\n').map((line) => {
    const p = line.trim().split(/\s+/);
    return { file: p[0], size: parseFloat(p[1]), gzip: parseFloat(p[5]) };
  });
}`,
      R`function parseBuildOutput(text) {
  const out = [];
  const num = (s) => Number(s.replace(/,/g, ''));
  for (const line of text.split('\n')) {
    const m = /^(\S+)\s+([\d,.]+) kB(?:\s*│\s*gzip:\s*([\d,.]+) kB)?/.exec(line.trim());
    if (!m) continue;
    out.push({ file: m[1], size: num(m[2]), gzip: m[3] ? num(m[3]) : null });
  }
  return out;
}`,
      [["parseBuildOutput('vite v7.0.0 building for production...\\n✓ 42 modules transformed.\\ndist/index.html                    0.46 kB │ gzip:   0.30 kB\\ndist/assets/index-B7x9Qa2c.js  1,612.40 kB │ gzip: 498.66 kB │ map: 2,100.10 kB\\ndist/assets/logo-a1b2c3d4.png    12.00 kB')",
        "[{ file: 'dist/index.html', size: 0.46, gzip: 0.3 }, { file: 'dist/assets/index-B7x9Qa2c.js', size: 1612.4, gzip: 498.66 }, { file: 'dist/assets/logo-a1b2c3d4.png', size: 12, gzip: null }]"],
        ["parseBuildOutput('✓ built in 2.1s')", '[]']],
      "Qatorni regex bilan tekshiring: fayl, son, `kB`, ixtiyoriy gzip qismi."),
    S('Eng katta modullar', "`topModules(modules, n)`: `[{ id, size }]` dan hajmi bo'yicha eng katta `n` tasini (teng bo'lsa id alifbo tartibida) `'react-dom 43.3%'` ko'rinishida qaytaring: foiz — umumiy hajmdan, 1 ta kasr bilan. Kirish massivi o'zgarmasin.",
      R`function topModules(modules, n) {
  const total = modules.reduce((s, m) => s + m.size, 0);
  return modules.sort((a, b) => b.size - a.size).slice(0, n).map((m) => m.id + ' ' + Math.round((m.size / total) * 100) + '%');
}`,
      R`function topModules(modules, n) {
  const total = modules.reduce((s, m) => s + m.size, 0);
  return [...modules]
    .sort((a, b) => b.size - a.size || (a.id < b.id ? -1 : 1))
    .slice(0, n)
    .map((m) => m.id + ' ' + ((m.size / total) * 100).toFixed(1) + '%');
}`,
      [["topModules([{ id: 'react-dom', size: 130 }, { id: 'dayjs', size: 50 }, { id: 'lodash', size: 70 }, { id: 'app', size: 50 }], 3)", "['react-dom 43.3%', 'lodash 23.3%', 'app 16.7%']"],
        ["(() => { const m = [{ id: 'a', size: 1 }, { id: 'b', size: 2 }]; topModules(m, 1); return m[0].id; })()", "'a'"]],
      "Nusxa oling, ikki darajali solishtiring, toFixed(1)."),
    S("Paket bo'yicha hajm", "`sizeByPackage(modules)`: `[{ id, size }]`, `id` — fayl yo'li. Paket nomi — oxirgi `node_modules/` dan keyingi qism (`@scope/nom` ham), ilova kodi — `'(app)'`. Windows `\\` yo'llari ham. `[[nom, hajm], ...]` ni hajm kamayishi (teng bo'lsa nom) bo'yicha qaytaring.",
      R`function sizeByPackage(modules) {
  const out = {};
  for (const m of modules) {
    const name = m.id.split('node_modules/')[1].split('/')[0];
    out[name] = (out[name] || 0) + m.size;
  }
  return Object.entries(out);
}`,
      R`function sizeByPackage(modules) {
  const sums = new Map();
  for (const m of modules) {
    const p = m.id.replace(/\\/g, '/');
    const i = p.lastIndexOf('/node_modules/');
    let name = '(app)';
    if (i >= 0) {
      const parts = p.slice(i + 14).split('/');
      name = parts[0].startsWith('@') ? parts[0] + '/' + parts[1] : parts[0];
    }
    sums.set(name, (sums.get(name) || 0) + m.size);
  }
  return [...sums].sort((a, b) => b[1] - a[1] || (a[0] < b[0] ? -1 : 1));
}`,
      [["sizeByPackage([{ id: '/p/node_modules/react-dom/cjs/a.js', size: 120 }, { id: '/p/node_modules/react-dom/client.js', size: 10 }, { id: '/p/src/App.tsx', size: 30 }, { id: '/p/node_modules/@tanstack/react-query/build/x.js', size: 40 }, { id: 'C:\\\\p\\\\node_modules\\\\lodash-es\\\\debounce.js', size: 30 }])",
        "[['react-dom', 130], ['@tanstack/react-query', 40], ['(app)', 30], ['lodash-es', 30]]"],
        ["sizeByPackage([{ id: '/p/node_modules/.pnpm/a@1/node_modules/a/i.js', size: 5 }])", "[['a', 5]]"]],
      "Yo'lni normallashtiring, oxirgi node_modules ni toping, scoped nomni ikki qismdan yig'ing."),
    S('Takrorlangan versiyalar', "`findDuplicates(pkgs)`: `[{ name, version }]` dan ikki va undan ko'p TURLI versiyasi bor paketlarni `{ nom: [versiyalar] }` ko'rinishida qaytaring; versiyalar semver bo'yicha o'sish tartibida (`2.9.1` < `2.10.0`).",
      R`function findDuplicates(pkgs) {
  const out = {};
  for (const p of pkgs) (out[p.name] = out[p.name] || []).push(p.version);
  for (const k in out) {
    if (out[k].length < 2) delete out[k];
    else out[k].sort();
  }
  return out;
}`,
      R`function findDuplicates(pkgs) {
  const map = {};
  for (const p of pkgs) (map[p.name] = map[p.name] || new Set()).add(p.version);
  const cmp = (a, b) => {
    const x = a.split('.').map(Number);
    const y = b.split('.').map(Number);
    for (let i = 0; i < 3; i++) if (x[i] !== y[i]) return x[i] - y[i];
    return 0;
  };
  const out = {};
  for (const [name, set] of Object.entries(map)) if (set.size > 1) out[name] = [...set].sort(cmp);
  return out;
}`,
      [["findDuplicates([{ name: 'react', version: '18.3.1' }, { name: 'react', version: '17.0.2' }, { name: 'lodash', version: '4.17.21' }, { name: 'lodash', version: '4.17.21' }, { name: 'tslib', version: '2.10.0' }, { name: 'tslib', version: '2.9.1' }])",
        "({ react: ['17.0.2', '18.3.1'], tslib: ['2.9.1', '2.10.0'] })"],
        ["findDuplicates([{ name: 'a', version: '1.0.0' }])", '({})']],
      "Bir xil versiya takror emas: Set. Satr sort '2.10' ni '2.9' dan oldin qo'yadi."),
    S('Hash ni olib tashlash', "`stripHash(file)`: nomdagi `-` + 8 ta `[A-Za-z0-9_-]` belgi + nuqta ko'rinishidagi hash ni olib tashlang: `index-B7x9Qa2c.js` → `index.js`, `vendor-react-D1f0aa9e.js` → `vendor-react.js`, `index-B7x9Qa2c.js.map` → `index.js.map`. Hash siz nomlar (`my-component.js`) o'zgarmasin.",
      R`function stripHash(file) {
  const ext = file.slice(file.indexOf('.'));
  return file.split('-')[0] + ext;
}`,
      R`function stripHash(file) {
  return file.replace(/-[A-Za-z0-9_-]{8}(?=\.)/, '');
}`,
      [["stripHash('index-B7x9Qa2c.js')", "'index.js'"], ["stripHash('vendor-react-D1f0aa9e.js')", "'vendor-react.js'"], ["stripHash('logo.svg')", "'logo.svg'"],
        ["stripHash('index-B7x9Qa2c.js.map')", "'index.js.map'"], ["stripHash('my-component.js')", "'my-component.js'"], ["stripHash('assets/Admin-3f9a_c2b.css')", "'assets/Admin.css'"]],
      "Lookahead `(?=\\.)` hash dan keyin nuqta kelishini talab qiladi."),
    S('Ikki build ni solishtirish', "`compareBuilds(before, after)`: `[{ file, gzip }]` ro'yxatlari. Nomni `stripHash` bilan tozalab, har bir nom uchun `{ name, before, after, diff }` qaytaring (yo'q tomoni 0, `diff = after - before` 2 kasrgacha yaxlitlangan), nom bo'yicha saralangan.",
      R`${STRIP}
function compareBuilds(before, after) {
  return after.map((a) => {
    const b = before.find((x) => x.file === a.file);
    return { name: a.file, before: b ? b.gzip : 0, after: a.gzip, diff: a.gzip - (b ? b.gzip : 0) };
  });
}`,
      R`${STRIP}
function compareBuilds(before, after) {
  const rows = new Map();
  const row = (name) => {
    if (!rows.has(name)) rows.set(name, { name, before: 0, after: 0, diff: 0 });
    return rows.get(name);
  };
  before.forEach((f) => { row(stripHash(f.file)).before = f.gzip; });
  after.forEach((f) => { row(stripHash(f.file)).after = f.gzip; });
  rows.forEach((r) => { r.diff = Math.round((r.after - r.before) * 100) / 100; });
  return [...rows.values()].sort((a, b) => (a.name < b.name ? -1 : 1));
}`,
      [["compareBuilds([{ file: 'index-B7x9Qa2c.js', gzip: 198.66 }, { file: 'Admin-3f9a1c2b.js', gzip: 13.05 }], [{ file: 'index-K2m1Zz9a.js', gzip: 201.1 }, { file: 'Chart-77aa88bb.js', gzip: 40 }])",
        "[{ name: 'Admin.js', before: 13.05, after: 0, diff: -13.05 }, { name: 'Chart.js', before: 0, after: 40, diff: 40 }, { name: 'index.js', before: 198.66, after: 201.1, diff: 2.44 }]"]],
      "Hash li nomlar hech qachon teng bo'lmaydi: avval tozalang. 201.1 - 198.66 aniq 2.44 emas."),
    S('Yengilroq alternativa', "`suggestReplacements(imports)`: `moment` va `moment/...` → `'moment → dayjs'`; aynan `lodash` → `'lodash → lodash-es'`; `lodash/x` → `'lodash/x → lodash-es/x'`. Takrorlanmasin, birinchi uchragan tartibda. `lodash-es` ning o'ziga tegmang.",
      R`function suggestReplacements(imports) {
  const out = [];
  for (const i of imports) {
    if (i.includes('moment')) out.push('moment → dayjs');
    if (i.includes('lodash')) out.push(i + ' → lodash-es');
  }
  return out;
}`,
      R`function suggestReplacements(imports) {
  const out = [];
  const add = (s) => { if (!out.includes(s)) out.push(s); };
  for (const i of imports) {
    if (i === 'moment' || i.startsWith('moment/')) add('moment → dayjs');
    else if (i === 'lodash') add('lodash → lodash-es');
    else if (i.startsWith('lodash/')) add(i + ' → lodash-es/' + i.slice(7));
  }
  return out;
}`,
      [["suggestReplacements(['react', 'moment', 'moment/locale/uz', 'lodash/debounce', 'lodash', 'lodash-es', 'lodash/debounce'])", "['moment → dayjs', 'lodash/debounce → lodash-es/debounce', 'lodash → lodash-es']"],
        ["suggestReplacements(['momentum-ui'])", '[]']],
      "includes('moment') `momentum-ui` ni ham ushlaydi: aniq nom yoki `nom/` bilan tekshiring."),
    S('Butun kutubxona import i', "`wholeLibraryImports(code, libs)`: `libs` dagi kutubxonalardan default import (`import _ from`), namespace import (`import * as X from`) yoki ikkalasi aralash (`import _, { a } from`) qilingan bo'lsa, kutubxona nomini qaytaring (tartib bilan, takrorlanmasdan). Faqat nomli import (`import { a } from`) — muammo emas.",
      R`function wholeLibraryImports(code, libs) {
  return libs.filter((l) => code.includes("'" + l + "'"));
}`,
      R`function wholeLibraryImports(code, libs) {
  const out = [];
  const re = /import\s+([^'";]+?)\s+from\s+['"]([^'"]+)['"]/g;
  let m;
  while ((m = re.exec(code))) {
    const clause = m[1].trim();
    const lib = m[2];
    if (!libs.includes(lib) || out.includes(lib)) continue;
    if (clause.startsWith('*') || !clause.startsWith('{')) out.push(lib);
  }
  return out;
}`,
      [["wholeLibraryImports(\"import _ from 'lodash';\\nimport * as Icons from 'lucide-react';\\nimport { Home } from 'lucide-react';\\nimport dayjs from 'dayjs';\", ['lodash', 'lucide-react', 'moment'])", "['lodash', 'lucide-react']"],
        ["wholeLibraryImports(\"import { debounce } from 'lodash';\", ['lodash'])", '[]'],
        ["wholeLibraryImports(\"import _, { map } from 'lodash';\", ['lodash'])", "['lodash']"]],
      "import va from orasidagi qismni oling: `{` bilan boshlansa — faqat nomli."),
    S('DEV bloklarini olib tashlash', "`removeDevBlocks(code)`: `if (import.meta.env.DEV) { ... }` bloklarini (ichma-ich `{}` bilan) olib tashlang. Keyin `else { ... }` kelsa, uning o'rniga else ichidagi kod (chetlari kesilgan) qoladi. `import.meta.env.DEVTOOLS` kabi boshqa nomlarga tegmang.",
      R`function removeDevBlocks(code) {
  return code.replace(/if \(import\.meta\.env\.DEV\) \{[^}]*\}/g, '');
}`,
      R`function blockEnd(code, open) {
  let depth = 0;
  for (let i = open; i < code.length; i++) {
    if (code[i] === '{') depth++;
    else if (code[i] === '}' && --depth === 0) return i + 1;
  }
  return code.length;
}
function removeDevBlocks(code) {
  const re = /if\s*\(\s*import\.meta\.env\.DEV\s*\)\s*\{/g;
  let m;
  while ((m = re.exec(code))) {
    const end = blockEnd(code, re.lastIndex - 1);
    let replacement = '';
    let stop = end;
    const rest = /^\s*else\s*\{/.exec(code.slice(end));
    if (rest) {
      const open = end + rest[0].length - 1;
      stop = blockEnd(code, open);
      replacement = code.slice(open + 1, stop - 1).trim();
    }
    code = code.slice(0, m.index) + replacement + code.slice(stop);
    re.lastIndex = m.index + replacement.length;
  }
  return code;
}`,
      [["removeDevBlocks('a();\\nif (import.meta.env.DEV) { mount({ x: 1 }); }\\nb();')", "'a();\\n\\nb();'"],
        ["removeDevBlocks('if (import.meta.env.DEV) { log(); } else { track(); }')", "'track();'"],
        ["removeDevBlocks('if (import.meta.env.DEVTOOLS) { x(); }')", "'if (import.meta.env.DEVTOOLS) { x(); }'"]],
      "Yopuvchi `}` ni chuqurlik hisoblagichi bilan toping."),
    S('Versiyalarni birlashtirish (dedupe)', "`dedupe(ranges, available)`: har bir diapazon uchun versiya tanlang: avval allaqachon tanlanganlardan mosining eng kattasi, bo'lmasa `available` dan mosining eng kattasi (u tanlanganlarga qo'shiladi), hech biri bo'lmasa `null`. `^1.2.3` — major bir xil va ≥ (major 0 bo'lsa minor ham bir xil), `~1.2.3` — major.minor bir xil va ≥, aks holda aniq teng.",
      R`function dedupe(ranges, available) {
  const out = {};
  for (const r of ranges) {
    const base = r.replace(/^[\^~]/, '');
    const ok = available.filter((v) => v.split('.')[0] === base.split('.')[0] && v >= base).sort();
    out[r] = ok.pop() || null;
  }
  return out;
}`,
      R`const parse = (v) => v.split('.').map(Number);
const cmp = (a, b) => {
  const x = parse(a);
  const y = parse(b);
  for (let i = 0; i < 3; i++) if (x[i] !== y[i]) return x[i] - y[i];
  return 0;
};
function satisfies(v, range) {
  const op = range[0];
  if (op !== '^' && op !== '~') return v === range;
  const base = range.slice(1);
  const [M, m] = parse(base);
  const [vM, vm] = parse(v);
  if (cmp(v, base) < 0) return false;
  if (op === '~') return vM === M && vm === m;
  return M === 0 ? vM === 0 && vm === m : vM === M;
}
function dedupe(ranges, available) {
  const chosen = [];
  const out = {};
  const best = (list, r) => list.filter((v) => satisfies(v, r)).sort(cmp).pop() || null;
  for (const r of ranges) {
    let v = best(chosen, r);
    if (!v) {
      v = best(available, r);
      if (v) chosen.push(v);
    }
    out[r] = v;
  }
  return out;
}`,
      [["dedupe(['^18.2.0', '^18.3.0', '17.0.2', '~18.2.0'], ['17.0.2', '18.2.0', '18.2.5', '18.3.1'])", "({ '^18.2.0': '18.3.1', '^18.3.0': '18.3.1', '17.0.2': '17.0.2', '~18.2.0': '18.2.5' })"],
        ["dedupe(['^0.2.0', '^0.3.0'], ['0.2.9', '0.3.1', '1.0.0'])", "({ '^0.2.0': '0.2.9', '^0.3.0': '0.3.1' })"],
        ["dedupe(['^2.0.0'], ['1.9.0'])", "({ '^2.0.0': null })"]],
      "Versiyalarni son sifatida solishtiring va caret ning 0.x qoidasini unutmang."),
  ],

  7: [
    S('Qoida darajasi', "`severity(value)`: `'off'`/0 → 0, `'warn'`/1 → 1, `'error'`/2 → 2; massiv bo'lsa birinchi elementi. Boshqa qiymat — `Error('Invalid severity: ' + qiymat)`.",
      R`function severity(value) {
  const MAP = { off: 0, warn: 1, error: 2 };
  return MAP[value];
}`,
      R`function severity(value) {
  const v = Array.isArray(value) ? value[0] : value;
  const MAP = { off: 0, warn: 1, error: 2, 0: 0, 1: 1, 2: 2 };
  if ((typeof v !== 'string' && typeof v !== 'number') || !Object.prototype.hasOwnProperty.call(MAP, v)) {
    throw new Error('Invalid severity: ' + v);
  }
  return MAP[v];
}`,
      [["severity('off')", '0'], ["severity(2)", '2'], ["severity(['warn', { allow: ['error'] }])", '1'], ["severity([0])", '0'],
        ["(() => { try { severity('fatal'); return 'ok'; } catch (e) { return e.message; } })()", "'Invalid severity: fatal'"],
        ["(() => { try { severity('toString'); return 'ok'; } catch (e) { return e.message; } })()", "'Invalid severity: toString'"]],
      "Massivni ochib, son va satrni bitta jadvalda tekshiring; `in` prototipdagi kalitlarni ham ko'radi."),
    S('Glob → RegExp', "`globToRegExp(glob)`: `**/` — istalgan (bo'sh ham) papkalar, `**` — hamma narsa, `*` — `/` dan tashqari istalgan belgilar, `?` — bitta belgi (`/` emas), `{a,b}` — variantlar. Qolgan belgilar (`.` ham) aynan o'zi. RegExp butun yo'lga mos kelishi kerak.",
      R`function globToRegExp(glob) {
  return new RegExp('^' + glob.replace(/\*/g, '.*') + '$');
}`,
      GLOB,
      [["globToRegExp('**/*.ts').test('src/a/b.ts')", 'true'], ["globToRegExp('**/*.ts').test('b.ts')", 'true'], ["globToRegExp('*.ts').test('src/b.ts')", 'false'],
        ["globToRegExp('src/*.{ts,tsx}').test('src/App.tsx')", 'true'], ["globToRegExp('src/?.js').test('src/ab.js')", 'false'], ["globToRegExp('*.ts').test('a.tsx')", 'false'],
        ["globToRegExp('*.ts').test('axts')", 'false'], ["globToRegExp('dist/**').test('dist/assets/a.js')", 'true']],
      "Glob ni belgima-belgi o'qib, har birini regex bo'lagiga aylantiring; nuqtani ekranlang."),
    S('Flat config: fayl qoidalari', "`rulesFor(configs, file)`: faqat `ignores` kaliti bor obyekt — global ignore (mos kelsa `null`). Boshqa obyektlar: `files` bo'lsa biror glob mos kelishi kerak, `ignores` bo'lsa hech biri mos kelmasligi kerak. Mos obyektlarning `rules` lari tartib bilan birlashtiriladi (keyingisi ustun).",
      R`${GLOB}
const CONFIGS = [
  { ignores: ['dist/**'] },
  { rules: { 'no-console': 'warn', eqeqeq: 'error' } },
  { files: ['**/*.ts'], rules: { 'no-console': 'error' } },
  { files: ['**/*.test.ts'], rules: { 'no-console': 'off' } },
  { files: ['scripts/**'], ignores: ['scripts/legacy/**'], rules: { eqeqeq: 'off' } },
];
function rulesFor(configs, file) {
  return Object.assign({}, ...configs.map((c) => c.rules || {}));
}`,
      R`${GLOB}
const CONFIGS = [
  { ignores: ['dist/**'] },
  { rules: { 'no-console': 'warn', eqeqeq: 'error' } },
  { files: ['**/*.ts'], rules: { 'no-console': 'error' } },
  { files: ['**/*.test.ts'], rules: { 'no-console': 'off' } },
  { files: ['scripts/**'], ignores: ['scripts/legacy/**'], rules: { eqeqeq: 'off' } },
];
function rulesFor(configs, file) {
  const hit = (globs) => globs.some((g) => globToRegExp(g).test(file));
  const rules = {};
  for (const c of configs) {
    const keys = Object.keys(c);
    if (keys.length === 1 && keys[0] === 'ignores') {
      if (hit(c.ignores)) return null;
      continue;
    }
    if (c.files && !hit(c.files)) continue;
    if (c.ignores && hit(c.ignores)) continue;
    Object.assign(rules, c.rules);
  }
  return rules;
}`,
      [["rulesFor(CONFIGS, 'src/a.ts')", "({ 'no-console': 'error', eqeqeq: 'error' })"], ["rulesFor(CONFIGS, 'src/a.test.ts')", "({ 'no-console': 'off', eqeqeq: 'error' })"],
        ["rulesFor(CONFIGS, 'dist/a.ts')", 'null'], ["rulesFor(CONFIGS, 'scripts/build.js')", "({ 'no-console': 'warn', eqeqeq: 'off' })"],
        ["rulesFor(CONFIGS, 'scripts/legacy/old.js')", "({ 'no-console': 'warn', eqeqeq: 'error' })"]],
      "Global ignore ni boshqa kaliti yo'qligidan taniysiz."),
    S('no-console qoidasi', "`noConsole(code, allow)`: `console.metod(` chaqirilgan qatorlar raqamlarini (1 dan) qaytaring, `allow` dagi metodlar bundan mustasno. `//` izohdan keyingi qism hisobga olinmaydi, `myconsole.log` kabi nomlar — boshqa narsa. Har qator bir marta.",
      R`function noConsole(code, allow) {
  const out = [];
  code.split('\n').forEach((l, i) => { if (l.includes('console.')) out.push(i + 1); });
  return out;
}`,
      R`function noConsole(code, allow) {
  const out = [];
  code.split('\n').forEach((line, i) => {
    const text = line.split('//')[0];
    const re = /(?<![\w$.])console\.(\w+)\(/g;
    let m;
    while ((m = re.exec(text))) {
      if (!allow.includes(m[1])) { out.push(i + 1); break; }
    }
  });
  return out;
}`,
      [["noConsole('console.log(1);\\nconsole.error(e);\\n// console.log(2)\\nfoo(); console.warn(3)\\nmyconsole.log(4)', ['error'])", '[1, 4]'],
        ["noConsole('console.error(1); console.log(2)', ['error'])", '[1]']],
      "Izohni kesib, so'z chegarasi bilan qidiring."),
    S('eqeqeq qoidasi', "`eqeqeq(code, mode)`: `==` va `!=` (lekin `===`/`!==` emas) uchun `{ line, op }` ro'yxati. Satr ichidagi matn hisobga olinmaydi. `mode === 'smart'` da `== null`/`!= null` va chap tomoni `typeof x` bo'lgan solishtirishlar ruxsat.",
      R`function eqeqeq(code, mode) {
  const out = [];
  code.split('\n').forEach((l, i) => {
    if (l.includes('==')) out.push({ line: i + 1, op: '==' });
  });
  return out;
}`,
      R`function eqeqeq(code, mode) {
  const out = [];
  code.split('\n').forEach((raw, i) => {
    const line = raw.replace(/'(?:\\.|[^'\\])*'|"(?:\\.|[^"\\])*"|` + '`' + R`(?:\\.|[^` + '`' + R`\\])*` + '`' + R`/g, '""');
    const re = /(?<![=!<>])(==|!=)(?!=)/g;
    let m;
    while ((m = re.exec(line))) {
      if (mode === 'smart') {
        const after = line.slice(m.index + 2).trim();
        const before = line.slice(0, m.index);
        if (/^null\b/.test(after) || /typeof\s+[\w$.]+\s*$/.test(before)) continue;
      }
      out.push({ line: i + 1, op: m[1] });
    }
  });
  return out;
}`,
      [["eqeqeq(\"if (a == b) x();\\nif (c != null) y();\\nif (typeof v == 'string') z();\\nconst s = 'a == b';\\nif (d === e || f !== g) w();\", 'always')", "[{ line: 1, op: '==' }, { line: 2, op: '!=' }, { line: 3, op: '==' }]"],
        ["eqeqeq(\"if (a == b) x();\\nif (c != null) y();\\nif (typeof v == 'string') z();\\nconst s = 'a == b';\\nif (d === e || f !== g) w();\", 'smart')", "[{ line: 1, op: '==' }]"]],
      "Avval satrlarni bo'sh satrga almashtiring, keyin `=` qo'shnilari yo'q operatorni qidiring."),
    S('disable izohlari', "`applyDisable(messages, code)`: `{ line, rule }` xabarlarini filtrlang. `// eslint-disable-next-line [qoidalar]` — keyingi qator, `// eslint-disable-line [qoidalar]` — shu qator, `/* eslint-disable [qoidalar] */` — shu qatordan `/* eslint-enable [qoidalar] */` gacha. Qoidalar vergul bilan; qoida yozilmasa — hammasi.",
      R`const CODE = [
  'a();',
  '// eslint-disable-next-line no-console',
  'console.log(1);',
  'console.log(2); // eslint-disable-line',
  '/* eslint-disable eqeqeq */',
  'if (x == y) {}',
  '/* eslint-enable eqeqeq */',
  'if (p == q) {}',
  'console.log(3); // eslint-disable-line eqeqeq',
].join('\n');
function applyDisable(messages, code) {
  const lines = code.split('\n');
  return messages.filter((m) => !(lines[m.line - 2] || '').includes('eslint-disable-next-line'));
}`,
      R`const CODE = [
  'a();',
  '// eslint-disable-next-line no-console',
  'console.log(1);',
  'console.log(2); // eslint-disable-line',
  '/* eslint-disable eqeqeq */',
  'if (x == y) {}',
  '/* eslint-enable eqeqeq */',
  'if (p == q) {}',
  'console.log(3); // eslint-disable-line eqeqeq',
].join('\n');
function applyDisable(messages, code) {
  const lines = code.split('\n');
  const parse = (s) => (s || '').split(',').map((r) => r.trim()).filter(Boolean);
  const blocked = [];
  let block = null;
  lines.forEach((l, i) => {
    let m;
    if ((m = /\/\*\s*eslint-disable\s*([^*]*?)\s*\*\//.exec(l))) {
      const r = parse(m[1]);
      block = r.length ? { all: false, rules: new Set([...(block ? block.rules : []), ...r]) } : { all: true, rules: new Set() };
    }
    if ((m = /\/\*\s*eslint-enable\s*([^*]*?)\s*\*\//.exec(l))) {
      const r = parse(m[1]);
      if (!r.length || !block) block = null;
      else {
        r.forEach((x) => block.rules.delete(x));
        if (!block.all && !block.rules.size) block = null;
      }
    }
    blocked[i] = block ? { all: block.all, rules: new Set(block.rules) } : null;
  });
  const lineDirs = lines.map(() => []);
  lines.forEach((l, i) => {
    let m;
    if ((m = /\/\/\s*eslint-disable-next-line\b(.*)$/.exec(l))) {
      if (i + 1 < lines.length) lineDirs[i + 1].push(parse(m[1]));
    } else if ((m = /\/\/\s*eslint-disable-line\b(.*)$/.exec(l))) lineDirs[i].push(parse(m[1]));
  });
  return messages.filter((msg) => {
    const i = msg.line - 1;
    const b = blocked[i];
    if (b && (b.all || b.rules.has(msg.rule))) return false;
    return !(lineDirs[i] || []).some((r) => !r.length || r.includes(msg.rule));
  });
}`,
      [["applyDisable([{ line: 3, rule: 'no-console' }, { line: 3, rule: 'semi' }, { line: 4, rule: 'no-console' }, { line: 6, rule: 'eqeqeq' }, { line: 6, rule: 'no-empty' }, { line: 8, rule: 'eqeqeq' }, { line: 9, rule: 'no-console' }], CODE)",
        "[{ line: 3, rule: 'semi' }, { line: 6, rule: 'no-empty' }, { line: 8, rule: 'eqeqeq' }, { line: 9, rule: 'no-console' }]"],
        ["applyDisable([{ line: 1, rule: 'x' }], 'a(); // eslint-disable-line')", '[]']],
      "Avval har bir qator uchun blok holatini, keyin qator direktivalarini yig'ing."),
    S('ESLint exit code', "`exitCode(results, maxWarnings = -1)`: biror natijada `fatal: true` — 2. Error lar yig'indisi > 0 — 1. `maxWarnings >= 0` va warning lar yig'indisi undan ko'p — 1. Aks holda 0.",
      R`function exitCode(results, maxWarnings = -1) {
  return results.some((r) => r.errorCount) ? 1 : 0;
}`,
      R`function exitCode(results, maxWarnings = -1) {
  if (results.some((r) => r.fatal)) return 2;
  const errors = results.reduce((s, r) => s + r.errorCount, 0);
  const warnings = results.reduce((s, r) => s + r.warningCount, 0);
  if (errors > 0) return 1;
  if (maxWarnings >= 0 && warnings > maxWarnings) return 1;
  return 0;
}`,
      [["exitCode([{ errorCount: 0, warningCount: 3 }])", '0'], ["exitCode([{ errorCount: 0, warningCount: 3 }], 0)", '1'],
        ["exitCode([{ errorCount: 0, warningCount: 1 }, { errorCount: 0, warningCount: 1 }], 2)", '0'],
        ["exitCode([{ errorCount: 1, warningCount: 0 }, { errorCount: 0, warningCount: 0, fatal: true }])", '2'], ["exitCode([{ errorCount: 2, warningCount: 0 }], 10)", '1']],
      "fatal birinchi tekshiriladi."),
    S('stylish formatlovchi', "`stylish(results)`: xabari bor har bir fayl uchun: fayl yo'li, keyin har bir xabar `  qator:ustun  error|warning  matn  qoida`, keyin bo'sh qator. Oxirida `✖ N problem(s) (E error(s), W warning(s))` — birlik/ko'plik: `1 problem`, `2 problems`, `1 error`, `0 errors`, `1 warning`. Muammo yo'q bo'lsa `''`. Qatorlar `\\n` bilan.",
      R`function stylish(results) {
  const lines = [];
  for (const r of results) {
    lines.push(r.filePath);
    for (const m of r.messages) lines.push('  ' + m.line + ':' + m.column + '  ' + m.message);
  }
  return lines.join('\n');
}`,
      R`function stylish(results) {
  const lines = [];
  let errors = 0;
  let warnings = 0;
  const plural = (n, w) => n + ' ' + w + (n === 1 ? '' : 's');
  for (const r of results) {
    if (!r.messages.length) continue;
    lines.push(r.filePath);
    for (const m of r.messages) {
      if (m.severity === 2) errors++;
      else warnings++;
      lines.push('  ' + m.line + ':' + m.column + '  ' + (m.severity === 2 ? 'error' : 'warning') + '  ' + m.message + '  ' + m.ruleId);
    }
    lines.push('');
  }
  const total = errors + warnings;
  if (!total) return '';
  lines.push('✖ ' + plural(total, 'problem') + ' (' + plural(errors, 'error') + ', ' + plural(warnings, 'warning') + ')');
  return lines.join('\n');
}`,
      [["stylish([{ filePath: 'src/a.ts', messages: [{ line: 3, column: 5, severity: 2, message: \"'x' is defined but never used\", ruleId: 'no-unused-vars' }, { line: 7, column: 1, severity: 1, message: 'Unexpected console statement', ruleId: 'no-console' }] }, { filePath: 'src/b.ts', messages: [] }])",
        "\"src/a.ts\\n  3:5  error  'x' is defined but never used  no-unused-vars\\n  7:1  warning  Unexpected console statement  no-console\\n\\n✖ 2 problems (1 error, 1 warning)\""],
        ["stylish([{ filePath: 'a.ts', messages: [{ line: 1, column: 1, severity: 2, message: 'm', ruleId: 'r' }] }])", "'a.ts\\n  1:1  error  m  r\\n\\n✖ 1 problem (1 error, 0 warnings)'"],
        ["stylish([{ filePath: 'a.ts', messages: [] }])", "''"]],
      "Xabarsiz faylni o'tkazib yuboring; ko'plik qo'shimchasini alohida funksiya qiling."),
    S('Tuzatishlarni qo\'llash', "`applyFixes(code, fixes)`: `fixes` — `[{ range: [start, end], text }]`. Ularni `start` bo'yicha saralang va ketma-ket qo'llang; oldin qabul qilingan tuzatish bilan kesishgani (`start < oldingi end`) o'tkazib yuboriladi. `{ output, applied }` qaytaring.",
      R`function applyFixes(code, fixes) {
  let output = code;
  for (const f of fixes) output = output.slice(0, f.range[0]) + f.text + output.slice(f.range[1]);
  return { output, applied: fixes.length };
}`,
      R`function applyFixes(code, fixes) {
  const sorted = [...fixes].sort((a, b) => a.range[0] - b.range[0]);
  let output = '';
  let last = 0;
  let applied = 0;
  for (const f of sorted) {
    if (f.range[0] < last) continue;
    output += code.slice(last, f.range[0]) + f.text;
    last = f.range[1];
    applied++;
  }
  return { output: output + code.slice(last), applied };
}`,
      [["applyFixes('let a = 1; let b = 2;', [{ range: [11, 14], text: 'const' }, { range: [0, 3], text: 'const' }])", "({ output: 'const a = 1; const b = 2;', applied: 2 })"],
        ["applyFixes('a == b', [{ range: [2, 4], text: '===' }, { range: [0, 6], text: 'x' }])", "({ output: 'x', applied: 1 })"],
        ["applyFixes('abc', [])", "({ output: 'abc', applied: 0 })"]],
      "Diapazonlar ASL kod bo'yicha: natijani bo'laklardan yig'ing, shunda siljish muammosi bo'lmaydi."),
    S('prefer-const', "`preferConst(code)`: `let nom = ...` bilan e'lon qilingan va keyin hech qayerda qayta qiymat olmagan (`nom =`, `nom +=` va boshqa `op=`, `nom++`, `--nom`) nomlarni e'lon tartibida qaytaring. `nom == 5` va `nom.push()` — qayta tayinlash emas. Qiymatsiz `let x;` hisobga olinmaydi.",
      R`function preferConst(code) {
  return [...code.matchAll(/let\s+(\w+)/g)].map((m) => m[1]);
}`,
      R`function preferConst(code) {
  const out = [];
  const re = /\blet\s+([A-Za-z_$][\w$]*)\s*=(?!=)/g;
  let m;
  while ((m = re.exec(code))) {
    const name = m[1];
    const rest = code.slice(0, m.index) + code.slice(re.lastIndex);
    const n = name.replace(/\$/g, '\\$');
    const assign = new RegExp('(?<![\\w$.])' + n + '\\s*(?:[-+*/%&|^]|\\*\\*|<<|>>>?|\\?\\?|&&|\\|\\|)?=(?!=)');
    const incdec = new RegExp('(?<![\\w$.])' + n + '\\s*(?:\\+\\+|--)|(?:\\+\\+|--)\\s*' + n + '(?![\\w$])');
    if (!assign.test(rest) && !incdec.test(rest)) out.push(name);
  }
  return out;
}`,
      [["preferConst('let a = 1;\\nlet b = 2;\\nb += 1;\\nlet c = [];\\nc.push(1);\\nlet d = 0;\\nd++;\\nlet e = 5;\\nif (e == 5) {}\\nlet f;\\nf = 1;')", "['a', 'c', 'e']"],
        ["preferConst('let n = 0;\\n--n;\\nlet total = 1;\\ntotal ??= 2;')", '[]']],
      "Har bir nom uchun e'londan tashqaridagi kodda tayinlash andozasini qidiring."),
  ],

  8: [
    S('Prettier sozlamalarini hisoblash', "`resolveOptions(rc, file)`: `DEFAULTS` ← `rc` (overrides siz) ← mos `overrides` lar (tartib bilan). `files`/`excludeFiles` satr yoki massiv; glob da `/` bo'lmasa fayl nomiga, bo'lsa to'liq yo'lga solishtiriladi. Natijada `overrides` kaliti bo'lmasin.",
      R`${GLOB}
const DEFAULTS = { printWidth: 80, tabWidth: 2, useTabs: false, semi: true, singleQuote: false, trailingComma: 'all' };
const RC = {
  singleQuote: true,
  overrides: [
    { files: '*.md', options: { printWidth: 100, proseWrap: 'always' } },
    { files: ['legacy/**/*.js'], excludeFiles: 'legacy/vendor/**', options: { semi: false } },
  ],
};
function resolveOptions(rc, file) {
  return { ...DEFAULTS, ...rc };
}`,
      R`${GLOB}
const DEFAULTS = { printWidth: 80, tabWidth: 2, useTabs: false, semi: true, singleQuote: false, trailingComma: 'all' };
const RC = {
  singleQuote: true,
  overrides: [
    { files: '*.md', options: { printWidth: 100, proseWrap: 'always' } },
    { files: ['legacy/**/*.js'], excludeFiles: 'legacy/vendor/**', options: { semi: false } },
  ],
};
function resolveOptions(rc, file) {
  const { overrides = [], ...base } = rc;
  const list = (v) => (v === undefined ? [] : Array.isArray(v) ? v : [v]);
  const name = file.split('/').pop();
  const hit = (g) => globToRegExp(g).test(g.includes('/') ? file : name);
  const out = { ...DEFAULTS, ...base };
  for (const o of overrides) {
    if (list(o.files).some(hit) && !list(o.excludeFiles).some(hit)) Object.assign(out, o.options);
  }
  return out;
}`,
      [["resolveOptions(RC, 'docs/README.md')", "({ printWidth: 100, tabWidth: 2, useTabs: false, semi: true, singleQuote: true, trailingComma: 'all', proseWrap: 'always' })"],
        ["resolveOptions(RC, 'legacy/a/b.js')", "({ printWidth: 80, tabWidth: 2, useTabs: false, semi: false, singleQuote: true, trailingComma: 'all' })"],
        ["resolveOptions(RC, 'legacy/vendor/x.js')", "({ printWidth: 80, tabWidth: 2, useTabs: false, semi: true, singleQuote: true, trailingComma: 'all' })"]],
      "Destrukturlash bilan overrides ni ajrating; satrni massivga aylantiruvchi yordamchi qiling."),
    S('Tirnoq tanlash', "`quoteString(content, singleQuote)`: afzal tirnoq — `singleQuote` bo'yicha. Agar matnda afzal tirnoq boshqasidan KO'P bo'lsa, boshqasi tanlanadi. Tanlangan tirnoq matn ichida `\\` bilan ekranlanadi.",
      R`function quoteString(content, singleQuote) {
  const q = singleQuote ? "'" : '"';
  return q + content + q;
}`,
      R`function quoteString(content, singleQuote) {
  const pref = singleQuote ? "'" : '"';
  const alt = singleQuote ? '"' : "'";
  const count = (ch) => content.split(ch).length - 1;
  const q = count(pref) > count(alt) ? alt : pref;
  return q + content.split(q).join('\\' + q) + q;
}`,
      [[`quoteString("It's", true)`, `"\\"It's\\""`], [`quoteString('say "hi"', false)`, `"'say \\"hi\\"'"`], [`quoteString('a', true)`, `"'a'"`],
        [`quoteString('it\\'s "x"', true)`, `"'it\\\\'s \\"x\\"'"`], [`quoteString('', false)`, `'""'`]],
      "Teng bo'lsa afzal tirnoq qoladi."),
    S('Massivni chop etish', "`printArray(items, printWidth, indent, trailingComma)`: bo'sh — `'[]'`. Bir qatorli ko'rinish `'[a, b]'` va `indent + uzunlik <= printWidth` bo'lsa — shu. Aks holda har element alohida qatorda `indent + 2` bo'sh joy bilan, oxirgi elementdan keyin vergul (`trailingComma !== 'none'` bo'lsa), yopuvchi `]` — `indent` bo'sh joy bilan.",
      R`function printArray(items, printWidth, indent, trailingComma) {
  const one = '[' + items.join(', ') + ']';
  if (one.length < printWidth) return one;
  return '[\n' + items.map((i) => '  ' + i).join(',\n') + '\n]';
}`,
      R`function printArray(items, printWidth, indent, trailingComma) {
  if (!items.length) return '[]';
  const one = '[' + items.join(', ') + ']';
  if (indent + one.length <= printWidth) return one;
  const pad = ' '.repeat(indent + 2);
  return '[\n' + items.map((i) => pad + i).join(',\n') + (trailingComma === 'none' ? '' : ',') + '\n' + ' '.repeat(indent) + ']';
}`,
      [["printArray(['1', '2', '3'], 80, 0, 'all')", "'[1, 2, 3]'"], ["printArray(['ab', 'cd'], 8, 0, 'all')", "'[ab, cd]'"],
        ["printArray(['\"alpha\"', '\"beta\"', '\"gamma\"'], 20, 2, 'all')", "'[\\n    \"alpha\",\\n    \"beta\",\\n    \"gamma\",\\n  ]'"],
        ["printArray(['\"alpha\"', '\"beta\"', '\"gamma\"'], 20, 2, 'none')", "'[\\n    \"alpha\",\\n    \"beta\",\\n    \"gamma\"\\n  ]'"], ["printArray([], 10, 0, 'all')", "'[]'"]],
      "Qator kengligiga chekinish ham kiradi va chegara qat'iy emas (<=)."),
    S('Qator oxiri', "`normalizeEol(text, endOfLine)`: `'lf'` → `\\n`, `'crlf'` → `\\r\\n`, `'auto'` → matndagi birinchi uchragan qator oxiri (yo'q bo'lsa `\\n`). Barcha `\\r\\n`, `\\r`, `\\n` shunga almashsin, oxiridagi bo'sh qatorlar olib tashlanib, aynan bitta qator oxiri qo'shilsin. Bo'sh matn — `''`.",
      R`function normalizeEol(text, endOfLine) {
  return text.replace(/\r\n/g, '\n') + '\n';
}`,
      R`function normalizeEol(text, endOfLine) {
  if (!text) return '';
  let eol = endOfLine === 'crlf' ? '\r\n' : '\n';
  if (endOfLine === 'auto') {
    const m = /\r\n|\r|\n/.exec(text);
    eol = m ? m[0] : '\n';
  }
  const lines = text.split(/\r\n|\r|\n/);
  while (lines.length && lines[lines.length - 1] === '') lines.pop();
  return lines.join(eol) + eol;
}`,
      [["normalizeEol('a\\r\\nb\\nc', 'lf')", "'a\\nb\\nc\\n'"], ["normalizeEol('a\\nb\\n\\n\\n', 'crlf')", "'a\\r\\nb\\r\\n'"],
        ["normalizeEol('a\\r\\nb\\nc', 'auto')", "'a\\r\\nb\\r\\nc\\r\\n'"], ["normalizeEol('', 'lf')", "''"]],
      "Qatorlarga bo'lib, oxirgi bo'shlarini olib tashlang va kerakli belgi bilan qayta ulang."),
    S('Chekinishni almashtirish', "`reindent(text, { useTabs, tabWidth })`: har qator boshidagi bo'shliq kengligini hisoblang (bo'sh joy — 1, tab — `tabWidth`). `useTabs` bo'lsa — `kenglik / tabWidth` ta tab va qoldiq bo'sh joylar, aks holda faqat bo'sh joylar. Faqat bo'shliqdan iborat qator — `''`.",
      R`function reindent(text, opts) {
  return text.replace(/\t/g, '  ');
}`,
      R`function reindent(text, opts) {
  return text.split('\n').map((line) => {
    const m = /^[ \t]*/.exec(line)[0];
    const body = line.slice(m.length);
    if (!body) return '';
    let width = 0;
    for (const ch of m) width += ch === '\t' ? opts.tabWidth : 1;
    const lead = opts.useTabs ? '\t'.repeat(Math.floor(width / opts.tabWidth)) + ' '.repeat(width % opts.tabWidth) : ' '.repeat(width);
    return lead + body;
  }).join('\n');
}`,
      [["reindent('\\tif (a) {\\n\\t\\tb();\\n\\t}', { useTabs: false, tabWidth: 2 })", "'  if (a) {\\n    b();\\n  }'"],
        ["reindent('    x\\n      y\\n   \\nz', { useTabs: true, tabWidth: 4 })", "'\\tx\\n\\t  y\\n\\nz'"]],
      "Avval kenglikni son qilib oling, keyin kerakli belgilar bilan qayta yasang."),
    S('.prettierignore', "`isIgnored(path, text)`: gitignore qoidalari. `#` — izoh, `!` — inkor (qaytadan qo'shish). Oxiri `/` — faqat papka. Ichida `/` bo'lgan andoza ildizga bog'langan (oldidagi `/` olib tashlanadi) va yo'l boshiga mos kelishi kerak; aks holda istalgan papka yoki fayl nomiga mos keladi. Oxirgi mos qoida yutadi.",
      R`${GLOB}
const IGNORE = '# build\ndist/\n*.min.js\n!keep.min.js\n/coverage\nsrc/generated/*.ts\nlogs';
function isIgnored(path, text) {
  return text.split('\n').some((l) => l && !l.startsWith('#') && path.includes(l.replace(/[/!*]/g, '')));
}`,
      R`${GLOB}
const IGNORE = '# build\ndist/\n*.min.js\n!keep.min.js\n/coverage\nsrc/generated/*.ts\nlogs';
function matches(pattern, path) {
  let p = pattern;
  let dirOnly = false;
  if (p.endsWith('/')) { dirOnly = true; p = p.slice(0, -1); }
  const anchored = p.includes('/');
  p = p.replace(/^\//, '');
  const re = globToRegExp(p);
  const parts = path.split('/');
  if (anchored) {
    for (let i = 1; i <= parts.length; i++) {
      if (re.test(parts.slice(0, i).join('/')) && (i < parts.length || !dirOnly)) return true;
    }
    return false;
  }
  return parts.some((seg, i) => re.test(seg) && (i < parts.length - 1 || !dirOnly));
}
function isIgnored(path, text) {
  let ignored = false;
  for (const raw of text.split('\n')) {
    const line = raw.trim();
    if (!line || line.startsWith('#')) continue;
    const neg = line.startsWith('!');
    if (matches(neg ? line.slice(1) : line, path)) ignored = !neg;
  }
  return ignored;
}`,
      [["isIgnored('dist/assets/a.js', IGNORE)", 'true'], ["isIgnored('packages/ui/dist/x.js', IGNORE)", 'true'], ["isIgnored('src/vendor/jquery.min.js', IGNORE)", 'true'],
        ["isIgnored('src/keep.min.js', IGNORE)", 'false'], ["isIgnored('coverage/index.html', IGNORE)", 'true'], ["isIgnored('src/coverage/x.ts', IGNORE)", 'false'],
        ["isIgnored('src/generated/api.ts', IGNORE)", 'true'], ["isIgnored('src/generated/deep/api.ts', IGNORE)", 'false'], ["isIgnored('dist', IGNORE)", 'false'],
        ["isIgnored('app/logs/today.txt', IGNORE)", 'true']],
      "Har bir qoida uchun moslikni tekshiring va natijani qayta yozib boring (oxirgisi yutadi)."),
    S('prettier --check', "`checkFiles(files, format, ignored = [])`: `files` — `{ nom: mazmun }`. Nomlarni alifbo tartibida aylaning, `ignored` dagilarni o'tkazing. `format` xato tashlasa — `errors` ga, natija mazmundan farq qilsa — `unformatted` ga. `exitCode`: xato bo'lsa 2, formatlanmagan bo'lsa 1, aks holda 0.",
      R`function checkFiles(files, format, ignored = []) {
  const unformatted = Object.keys(files).filter((n) => format(files[n]) !== files[n]);
  return { unformatted, errors: [], exitCode: unformatted.length ? 1 : 0 };
}`,
      R`function checkFiles(files, format, ignored = []) {
  const unformatted = [];
  const errors = [];
  for (const name of Object.keys(files).sort()) {
    if (ignored.includes(name)) continue;
    try {
      if (format(files[name]) !== files[name]) unformatted.push(name);
    } catch (e) {
      errors.push(name);
    }
  }
  return { unformatted, errors, exitCode: errors.length ? 2 : unformatted.length ? 1 : 0 };
}`,
      [["checkFiles({ 'b.ts': 'x  =1', 'a.ts': 'ok', 'c.ts': 'BROKEN' }, (s) => { if (s === 'BROKEN') throw new Error('syntax'); return s.replace(/\\s*=\\s*/, ' = '); })", "({ unformatted: ['b.ts'], errors: ['c.ts'], exitCode: 2 })"],
        ["checkFiles({ 'a.ts': 'ok', 'gen.ts': 'x  =1' }, (s) => s.replace(/\\s*=\\s*/, ' = '), ['gen.ts'])", "({ unformatted: [], errors: [], exitCode: 0 })"],
        ["checkFiles({ 'z.ts': 'a=1', 'y.ts': 'b=2' }, (s) => s.replace(/\\s*=\\s*/, ' = '))", "({ unformatted: ['y.ts', 'z.ts'], errors: [], exitCode: 1 })"]],
      "try/catch bilan formatlash xatosini alohida ushlang."),
    S('eslint-config-prettier', "`turnOffConflicts(rules)`: `CONFLICTS` dagi qoidalar va `@stylistic/` bilan boshlanadigan barcha qoidalar `'off'` bo'lsin, qolganlari o'zgarmasin. Asl obyekt o'zgartirilmasin.",
      R`const CONFLICTS = ['indent', 'quotes', 'semi', 'max-len', 'comma-dangle', 'arrow-parens', 'object-curly-spacing', 'react/jsx-indent'];
function turnOffConflicts(rules) {
  for (const k of CONFLICTS) if (k in rules) rules[k] = 'off';
  return rules;
}`,
      R`const CONFLICTS = ['indent', 'quotes', 'semi', 'max-len', 'comma-dangle', 'arrow-parens', 'object-curly-spacing', 'react/jsx-indent'];
function turnOffConflicts(rules) {
  const out = {};
  for (const [k, v] of Object.entries(rules)) out[k] = CONFLICTS.includes(k) || k.startsWith('@stylistic/') ? 'off' : v;
  return out;
}`,
      [["turnOffConflicts({ indent: ['error', 2], eqeqeq: 'error', '@stylistic/semi': 'error', 'no-console': 'warn', 'react/jsx-indent': 'warn' })", "({ indent: 'off', eqeqeq: 'error', '@stylistic/semi': 'off', 'no-console': 'warn', 'react/jsx-indent': 'off' })"],
        ["(() => { const r = { semi: 'error' }; turnOffConflicts(r); return r.semi; })()", "'error'"]],
      "Yangi obyekt yasang va prefiks bo'yicha ham tekshiring."),
    S('.editorconfig', "`editorconfigFor(text, file)`: `[glob]` bo'limlari va `kalit = qiymat` qatorlari (kalit va qiymat kichik harfga, chetlari kesilgan; bo'limdan oldingi `root` hisobga olinmaydi). Glob da `/` bo'lmasa fayl nomiga, bo'lsa yo'lga solishtiriladi. Mos bo'limlar tartib bilan qo'llanadi — keyingisi ustun.",
      R`${GLOB}
const EC = 'root = true\n\n[*]\nindent_style = space\nindent_size = 2\nend_of_line = lf\n\n[*.{md,txt}]\ntrim_trailing_whitespace = false\n\n[Makefile]\nindent_style = tab\n\n[src/legacy/**]\nindent_size = 4';
function editorconfigFor(text, file) {
  const out = {};
  const part = text.split('[*]')[1].split('[')[0];
  for (const line of part.split('\n')) {
    const [k, v] = line.split('=');
    if (v) out[k.trim()] = v.trim();
  }
  return out;
}`,
      R`${GLOB}
const EC = 'root = true\n\n[*]\nindent_style = space\nindent_size = 2\nend_of_line = lf\n\n[*.{md,txt}]\ntrim_trailing_whitespace = false\n\n[Makefile]\nindent_style = tab\n\n[src/legacy/**]\nindent_size = 4';
function editorconfigFor(text, file) {
  const out = {};
  const name = file.split('/').pop();
  let active = false;
  for (const raw of text.split('\n')) {
    const line = raw.trim();
    if (!line || line.startsWith('#') || line.startsWith(';')) continue;
    const sec = /^\[(.+)\]$/.exec(line);
    if (sec) {
      const g = sec[1].replace(/^\//, '');
      active = globToRegExp(g).test(g.includes('/') ? file : name);
      continue;
    }
    const i = line.indexOf('=');
    if (!active || i < 0) continue;
    out[line.slice(0, i).trim().toLowerCase()] = line.slice(i + 1).trim().toLowerCase();
  }
  return out;
}`,
      [["editorconfigFor(EC, 'src/App.tsx')", "({ indent_style: 'space', indent_size: '2', end_of_line: 'lf' })"],
        ["editorconfigFor(EC, 'docs/notes.md')", "({ indent_style: 'space', indent_size: '2', end_of_line: 'lf', trim_trailing_whitespace: 'false' })"],
        ["editorconfigFor(EC, 'Makefile')", "({ indent_style: 'tab', indent_size: '2', end_of_line: 'lf' })"],
        ["editorconfigFor(EC, 'src/legacy/a/b.js')", "({ indent_style: 'space', indent_size: '4', end_of_line: 'lf' })"]],
      "Qatorma-qator yuring: bo'lim sarlavhasi `active` holatini o'zgartiradi."),
    S('Prettier → Biome', "`prettierToBiome(opts)`: berilmagan qiymatlar uchun Prettier standartlari (printWidth 80, tabWidth 2, useTabs false, semi true, singleQuote false, trailingComma 'all'). Natija: `{ formatter: { indentStyle, indentWidth, lineWidth }, javascript: { formatter: { quoteStyle, semicolons, trailingCommas } } }` — `'tab'/'space'`, `'single'/'double'`, `'always'/'asNeeded'`.",
      R`function prettierToBiome(opts) {
  return {
    formatter: { indentStyle: opts.useTabs ? 'tab' : 'space', indentWidth: opts.tabWidth, lineWidth: opts.printWidth },
    javascript: { formatter: { quoteStyle: opts.singleQuote ? 'single' : 'double', semicolons: opts.semi ? 'always' : 'asNeeded', trailingCommas: opts.trailingComma } },
  };
}`,
      R`const DEFAULTS = { printWidth: 80, tabWidth: 2, useTabs: false, semi: true, singleQuote: false, trailingComma: 'all' };
function prettierToBiome(opts) {
  const o = { ...DEFAULTS, ...opts };
  return {
    formatter: { indentStyle: o.useTabs ? 'tab' : 'space', indentWidth: o.tabWidth, lineWidth: o.printWidth },
    javascript: { formatter: { quoteStyle: o.singleQuote ? 'single' : 'double', semicolons: o.semi ? 'always' : 'asNeeded', trailingCommas: o.trailingComma } },
  };
}`,
      [["prettierToBiome({ singleQuote: true, semi: false, printWidth: 100 })", "({ formatter: { indentStyle: 'space', indentWidth: 2, lineWidth: 100 }, javascript: { formatter: { quoteStyle: 'single', semicolons: 'asNeeded', trailingCommas: 'all' } } })"],
        ["prettierToBiome({ useTabs: true, trailingComma: 'es5' })", "({ formatter: { indentStyle: 'tab', indentWidth: 2, lineWidth: 80 }, javascript: { formatter: { quoteStyle: 'double', semicolons: 'always', trailingCommas: 'es5' } } })"]],
      "Avval standartlar bilan birlashtiring: `semi` berilmasa — true."),
  ],

  9: [
    S('Commit xabarini tahlil qilish', "`parseCommit(msg)`: birinchi qator `type(scope)!: subject` (scope va `!` ixtiyoriy, `:` dan keyin bitta bo'sh joy shart). `{ type, scope, breaking, subject }` qaytaring (scope yo'q — `null`). Keyingi qatorlardan biri `BREAKING CHANGE: ` bilan boshlansa ham `breaking: true`. Mos kelmasa — `null`.",
      R`function parseCommit(msg) {
  const [type, subject] = msg.split(':');
  return { type, scope: null, breaking: false, subject: subject.trim() };
}`,
      R`function parseCommit(msg) {
  const [header, ...rest] = msg.split('\n');
  const m = ${COMMIT_RE}.exec(header);
  if (!m) return null;
  const breaking = !!m[3] || rest.some((l) => /^BREAKING[ -]CHANGE: /.test(l));
  return { type: m[1], scope: m[2] || null, breaking, subject: m[4] };
}`,
      [["parseCommit('feat(cart): chegirma kodi')", "({ type: 'feat', scope: 'cart', breaking: false, subject: 'chegirma kodi' })"],
        ["parseCommit('fix!: eski API olib tashlandi')", "({ type: 'fix', scope: null, breaking: true, subject: 'eski API olib tashlandi' })"],
        ["parseCommit('refactor: auth\\n\\nBREAKING CHANGE: token formati')", "({ type: 'refactor', scope: null, breaking: true, subject: 'auth' })"],
        ["parseCommit('Fixed bug')", 'null'], ["parseCommit('feat:no space')", 'null']],
      "Sarlavhani bitta regex bilan, guruhlar orqali ajrating."),
    S('commitlint', "`lintCommit(msg)`: xatolar ro'yxati shu tartibda. Sarlavha andozaga mos kelmasa — faqat `['header-format']`. Type kichik harfda emas — `type-case`; kichik harfga o'tkazilgan type `TYPES` da yo'q — `type-enum`; subject `.` bilan tugasa — `subject-full-stop`; sarlavha 72 belgidan uzun — `header-max-length`; ikkinchi qator bo'sh bo'lmasa — `body-leading-blank`.",
      R`const TYPES = ['feat', 'fix', 'docs', 'style', 'refactor', 'perf', 'test', 'build', 'ci', 'chore', 'revert'];
function lintCommit(msg) {
  const type = msg.split(':')[0];
  return TYPES.includes(type) ? [] : ['type-enum'];
}`,
      R`const TYPES = ['feat', 'fix', 'docs', 'style', 'refactor', 'perf', 'test', 'build', 'ci', 'chore', 'revert'];
function lintCommit(msg) {
  const lines = msg.split('\n');
  const header = lines[0];
  const m = /^([A-Za-z]+)(?:\(([^()]+)\))?(!)?: (.+)$/.exec(header);
  if (!m) return ['header-format'];
  const errors = [];
  if (m[1] !== m[1].toLowerCase()) errors.push('type-case');
  if (!TYPES.includes(m[1].toLowerCase())) errors.push('type-enum');
  if (m[4].endsWith('.')) errors.push('subject-full-stop');
  if (header.length > 72) errors.push('header-max-length');
  if (lines.length > 1 && lines[1] !== '') errors.push('body-leading-blank');
  return errors;
}`,
      [["lintCommit('feat(ui): tugma rangi')", '[]'], ["lintCommit('Feat: tugma.')", "['type-case', 'subject-full-stop']"], ["lintCommit('feature: yangi')", "['type-enum']"],
        ["lintCommit('fix: ' + 'a'.repeat(70))", "['header-max-length']"], ["lintCommit('fix: x\\nbody')", "['body-leading-blank']"], ["lintCommit('wip')", "['header-format']"]],
      "Avval sarlavha andozasi, keyin har bir qoida alohida if."),
    S('Staged fayllar', "`stagedFiles(out)`: `git diff --cached --name-status` chiqishi (ustunlar tab bilan). `A`, `M`, `T` — yo'l; `R100`/`C75` (qayta nomlash/nusxa) — YANGI yo'l (uchinchi ustun); `D` — kirmaydi. Bo'sh qatorlar o'tkazilsin.",
      R`function stagedFiles(out) {
  return out.split('\n').map((l) => l.split('\t')[1]);
}`,
      R`function stagedFiles(out) {
  const files = [];
  for (const line of out.split('\n')) {
    if (!line.trim()) continue;
    const cols = line.split('\t');
    const s = cols[0][0];
    if (s === 'D') continue;
    if (s === 'R' || s === 'C') files.push(cols[2]);
    else if (s === 'A' || s === 'M' || s === 'T') files.push(cols[1]);
  }
  return files;
}`,
      [["stagedFiles('M\\tsrc/a.ts\\nA\\tb.css\\nD\\told.ts\\nR100\\tsrc/x.ts\\tsrc/y.ts\\nC75\\ta.js\\tcopy.js\\n')", "['src/a.ts', 'b.css', 'src/y.ts', 'copy.js']"], ["stagedFiles('')", '[]']],
      "Holat kodining birinchi harfiga qarang."),
    S('lint-staged buyruqlari', "`matchStaged(files, config)`: har bir glob uchun (config tartibida) mos fayllarni toping — glob da `/` bo'lmasa fayl nomiga, bo'lsa to'liq yo'lga. Mos fayl bo'lsa `{ glob, commands }`: har bir buyruq (satr yoki massiv) oxiriga fayllar bo'sh joy bilan qo'shiladi.",
      R`${GLOB}
function matchStaged(files, config) {
  return Object.entries(config).map(([glob, cmd]) => {
    const hit = files.filter((f) => f.endsWith(glob.slice(1)));
    return { glob, commands: [cmd + ' ' + hit.join(' ')] };
  });
}`,
      R`${GLOB}
function matchStaged(files, config) {
  const out = [];
  for (const [glob, cmd] of Object.entries(config)) {
    const re = globToRegExp(glob);
    const hit = files.filter((f) => re.test(glob.includes('/') ? f : f.split('/').pop()));
    if (!hit.length) continue;
    const cmds = Array.isArray(cmd) ? cmd : [cmd];
    out.push({ glob, commands: cmds.map((c) => c + ' ' + hit.join(' ')) });
  }
  return out;
}`,
      [["matchStaged(['src/App.tsx', 'src/util.ts', 'README.md', 'styles/main.css'], { '*.{ts,tsx}': ['eslint --fix', 'prettier --write'], '*.css': 'stylelint', 'docs/**/*.md': 'markdownlint' })",
        "[{ glob: '*.{ts,tsx}', commands: ['eslint --fix src/App.tsx src/util.ts', 'prettier --write src/App.tsx src/util.ts'] }, { glob: '*.css', commands: ['stylelint styles/main.css'] }]"]],
      "Glob ga mos kelmagan guruhni natijaga qo'shmang."),
    S('Uzun buyruqni bo\'lish', "`chunkCommands(cmd, files, maxLen)`: fayllarni ketma-ket guruhlarga bo'ling: `cmd + ' ' + fayllar.join(' ')` uzunligi `maxLen` dan oshmasin. Bitta fayl o'zi oshsa ham — alohida buyruq. Fayl yo'q — `[]`.",
      R`function chunkCommands(cmd, files, maxLen) {
  return [cmd + ' ' + files.join(' ')];
}`,
      R`function chunkCommands(cmd, files, maxLen) {
  const out = [];
  let cur = [];
  for (const f of files) {
    const next = cmd + ' ' + [...cur, f].join(' ');
    if (cur.length && next.length > maxLen) {
      out.push(cmd + ' ' + cur.join(' '));
      cur = [f];
    } else cur.push(f);
  }
  if (cur.length) out.push(cmd + ' ' + cur.join(' '));
  return out;
}`,
      [["chunkCommands('eslint', ['a.ts', 'bb.ts', 'ccc.ts'], 20)", "['eslint a.ts bb.ts', 'eslint ccc.ts']"], ["chunkCommands('eslint', ['very-long-file-name.ts'], 10)", "['eslint very-long-file-name.ts']"],
        ["chunkCommands('x', [], 10)", '[]']],
      "Joriy guruhga qo'shib ko'ring: sig'masa, guruhni yoping."),
    S('CI qadamlari', "`runSteps(steps)`: GitHub Actions qoidasi. `if` — `'success'` (standart: oldin xato yo'q bo'lsa), `'always'`, `'failure'` (oldin xato bo'lsa). `run()` false qaytarsa yoki xato tashlasa — qadam muvaffaqiyatsiz; `continueOnError` bo'lsa ish xatoli hisoblanmaydi. Jurnal: `'nom: ok'`, `'nom: failed'`, `'nom: skipped'`.",
      R`function runSteps(steps) {
  let failed = false;
  const log = [];
  for (const s of steps) {
    const ok = s.run();
    log.push(s.name + ': ' + (ok ? 'ok' : 'failed'));
    if (!ok) failed = true;
  }
  return { result: failed ? 'failure' : 'success', log };
}`,
      R`function runSteps(steps) {
  let failed = false;
  const log = [];
  for (const s of steps) {
    const cond = s.if || 'success';
    const go = cond === 'always' || (cond === 'success' && !failed) || (cond === 'failure' && failed);
    if (!go) { log.push(s.name + ': skipped'); continue; }
    let ok;
    try { ok = !!s.run(); } catch (e) { ok = false; }
    log.push(s.name + ': ' + (ok ? 'ok' : 'failed'));
    if (!ok && !s.continueOnError) failed = true;
  }
  return { result: failed ? 'failure' : 'success', log };
}`,
      [["runSteps([{ name: 'install', run: () => true }, { name: 'lint', run: () => false }, { name: 'test', run: () => true }, { name: 'notify', if: 'failure', run: () => true }, { name: 'cleanup', if: 'always', run: () => true }])",
        "({ result: 'failure', log: ['install: ok', 'lint: failed', 'test: skipped', 'notify: ok', 'cleanup: ok'] })"],
        ["runSteps([{ name: 'audit', run: () => { throw new Error('x'); }, continueOnError: true }, { name: 'build', run: () => true }, { name: 'notify', if: 'failure', run: () => true }])",
          "({ result: 'success', log: ['audit: failed', 'build: ok', 'notify: skipped'] })"]],
      "Holat bitta `failed` o'zgaruvchisida; har qadamdan oldin shartni tekshiring."),
    S('Matrix', "`expandMatrix(matrix)`: `include`/`exclude` dan boshqa kalitlar bo'yicha barcha kombinatsiyalar (birinchi kalit tashqi sikl). `exclude` dagi element barcha kalitlari mos kelgan kombinatsiyani olib tashlaydi. Keyin `include`: matritsa kalitlaridagi qiymatlari mos kelgan kombinatsiyalarga qo'shimcha kalitlari qo'shiladi; hech biriga mos kelmasa — yangi kombinatsiya bo'lib oxiriga qo'shiladi.",
      R`function expandMatrix(matrix) {
  let combos = [{}];
  for (const [k, values] of Object.entries(matrix)) combos = combos.flatMap((c) => values.map((v) => ({ ...c, [k]: v })));
  return combos;
}`,
      R`function expandMatrix(matrix) {
  const { include = [], exclude = [], ...axes } = matrix;
  const keys = Object.keys(axes);
  let combos = [{}];
  for (const k of keys) combos = combos.flatMap((c) => axes[k].map((v) => ({ ...c, [k]: v })));
  combos = combos.filter((c) => !exclude.some((e) => Object.keys(e).every((k) => c[k] === e[k])));
  const base = combos.length;
  for (const inc of include) {
    let used = false;
    for (let i = 0; i < base; i++) {
      const c = combos[i];
      if (keys.every((k) => !(k in inc) || inc[k] === c[k])) {
        Object.assign(c, inc);
        used = true;
      }
    }
    if (!used) combos.push({ ...inc });
  }
  return combos;
}`,
      [["expandMatrix({ node: [20, 22], os: ['ubuntu', 'windows'], exclude: [{ node: 20, os: 'windows' }], include: [{ node: 22, os: 'ubuntu', coverage: true }, { node: 18, os: 'ubuntu' }] })",
        "[{ node: 20, os: 'ubuntu' }, { node: 22, os: 'ubuntu', coverage: true }, { node: 22, os: 'windows' }, { node: 18, os: 'ubuntu' }]"],
        ["expandMatrix({ node: [20] })", '[{ node: 20 }]'],
        ["expandMatrix({ node: [20, 22], include: [{ lint: true }] })", '[{ node: 20, lint: true }, { node: 22, lint: true }]']],
      "include va exclude ni destrukturlash bilan ajrating, tartib: ko'paytma → exclude → include."),
    S('Kesh tiklash', "`restoreCache(key, restoreKeys, caches)`: `caches` — mavjud kesh kalitlari (eng yangisi birinchi). Aniq mos — `{ key, hit: true }`. Aks holda `restoreKeys` tartibida har bir prefiks uchun u bilan boshlanadigan birinchi kesh — `{ key: o'sha, hit: false }`. Hech narsa — `null`.",
      R`function restoreCache(key, restoreKeys, caches) {
  const found = caches.find((c) => c.startsWith(key));
  return found ? { key: found, hit: true } : null;
}`,
      R`function restoreCache(key, restoreKeys, caches) {
  if (caches.includes(key)) return { key, hit: true };
  for (const prefix of restoreKeys) {
    const found = caches.find((c) => c.startsWith(prefix));
    if (found) return { key: found, hit: false };
  }
  return null;
}`,
      [["restoreCache('linux-node-abc', ['linux-node-'], ['linux-node-abc2', 'linux-node-abc', 'win-node-abc'])", "({ key: 'linux-node-abc', hit: true })"],
        ["restoreCache('linux-node-new', ['linux-node-', 'linux-'], ['linux-node-abc', 'linux-node-old1', 'win-node-abc'])", "({ key: 'linux-node-abc', hit: false })"],
        ["restoreCache('mac-node-x', ['mac-'], ['linux-node-abc'])", 'null']],
      "Avval aniq moslik, keyin prefikslar — ular ham o'z tartibida."),
    S('Workflow qachon ishga tushadi?', "`shouldTrigger(event, on)`: `event = { name, branch, files }`. `on` da hodisa nomi bo'lmasa — false; qiymati `null` yoki `{}` — true. `branches` bo'lsa shox biror globga mos kelishi kerak (`*` `/` ni o'tkazmaydi). `paths` bo'lsa kamida bitta fayl mos kelishi kerak.",
      R`${GLOB}
const ON = { push: { branches: ['main', 'release/*'], paths: ['src/**', 'package.json'] }, pull_request: {}, workflow_dispatch: null };
function shouldTrigger(event, on) {
  const cfg = on[event.name];
  if (!cfg) return false;
  return !cfg.branches || cfg.branches.includes(event.branch);
}`,
      R`${GLOB}
const ON = { push: { branches: ['main', 'release/*'], paths: ['src/**', 'package.json'] }, pull_request: {}, workflow_dispatch: null };
function shouldTrigger(event, on) {
  if (!(event.name in on)) return false;
  const cfg = on[event.name] || {};
  const any = (globs, s) => globs.some((g) => globToRegExp(g).test(s));
  if (cfg.branches && !any(cfg.branches, event.branch)) return false;
  if (cfg.paths && !event.files.some((f) => any(cfg.paths, f))) return false;
  return true;
}`,
      [["shouldTrigger({ name: 'push', branch: 'main', files: ['src/a.ts'] }, ON)", 'true'], ["shouldTrigger({ name: 'push', branch: 'release/1.2', files: ['package.json'] }, ON)", 'true'],
        ["shouldTrigger({ name: 'push', branch: 'release/1.2/hotfix', files: ['src/a.ts'] }, ON)", 'false'], ["shouldTrigger({ name: 'push', branch: 'main', files: ['README.md'] }, ON)", 'false'],
        ["shouldTrigger({ name: 'pull_request', branch: 'feature/x', files: ['README.md'] }, ON)", 'true'], ["shouldTrigger({ name: 'workflow_dispatch', branch: 'main', files: [] }, ON)", 'true'],
        ["shouldTrigger({ name: 'schedule', branch: 'main', files: [] }, ON)", 'false']],
      "`in` bilan kalit borligini, `|| {}` bilan null qiymatni hal qiling."),
    S('Keyingi versiya', "`nextVersion(current, commits)`: Conventional Commits bo'yicha: biror commit breaking (`!` yoki `BREAKING CHANGE:` qatori) — major (`3.0.0`), aks holda `feat` — minor, aks holda `fix` yoki `perf` — patch. Reliz kerak bo'lmasa `null`.",
      R`function nextVersion(current, commits) {
  const [M, m, p] = current.split('.').map(Number);
  if (commits.some((c) => c.includes('feat'))) return M + '.' + (m + 1) + '.0';
  if (commits.some((c) => c.includes('fix'))) return M + '.' + m + '.' + (p + 1);
  return null;
}`,
      R`function nextVersion(current, commits) {
  const [M, m, p] = current.split('.').map(Number);
  let level = 0;
  for (const c of commits) {
    const [header, ...rest] = c.split('\n');
    const h = ${COMMIT_RE}.exec(header);
    if (!h) continue;
    if (h[3] || rest.some((l) => /^BREAKING[ -]CHANGE: /.test(l))) level = Math.max(level, 3);
    else if (h[1] === 'feat') level = Math.max(level, 2);
    else if (h[1] === 'fix' || h[1] === 'perf') level = Math.max(level, 1);
  }
  if (level === 3) return (M + 1) + '.0.0';
  if (level === 2) return M + '.' + (m + 1) + '.0';
  if (level === 1) return M + '.' + m + '.' + (p + 1);
  return null;
}`,
      [["nextVersion('2.4.1', ['fix: a', 'feat: b', 'docs: c'])", "'2.5.0'"], ["nextVersion('2.4.1', ['fix: a', 'feat(api)!: c'])", "'3.0.0'"],
        ["nextVersion('2.4.1', ['chore: deps', 'docs: readme'])", 'null'], ["nextVersion('2.4.1', ['perf: tez', 'refactor: x\\n\\nBREAKING CHANGE: y'])", "'3.0.0'"],
        ["nextVersion('0.9.3', ['fix: x'])", "'0.9.4'"], ["nextVersion('1.0.0', ['docs: feat haqida'])", 'null']],
      "Har bir commit uchun daraja hisoblab, eng kattasini oling."),
  ],
});
