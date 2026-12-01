// Runtime of the TypeScript coding labs. scripts/build-ts-lab.mjs bundles it (with the real TypeScript compiler and the
// ES2022 lib files) into src/pages/tsLab.gen.js, which runs inside a Web Worker. `show` and `same` come from
// src/pages/devLab.ts and are prepended by the build, so results compare the same way as in the JavaScript labs.
//
// A test is {call, expect}:
//   expect "type"  -> `call` is TypeScript placed after the learner's code; it must compile without errors.
//   expect "error" -> `call` must NOT compile (a type error is wanted, like // @ts-expect-error).
//   anything else  -> `call` is a JavaScript expression run after the compiled code; its value must equal `expect`.
/* global show, same, __TS_LIBS__ */
import ts from 'typescript';

const LIBS = __TS_LIBS__;
const ENV = `
declare var console: { log(...data: any[]): void; info(...data: any[]): void; warn(...data: any[]): void; error(...data: any[]): void };
declare function setTimeout(handler: (...args: any[]) => void, timeout?: number, ...args: any[]): number;
declare function clearTimeout(id: number | undefined): void;
declare function setInterval(handler: (...args: any[]) => void, timeout?: number, ...args: any[]): number;
declare function clearInterval(id: number | undefined): void;
declare function queueMicrotask(callback: () => void): void;
declare function structuredClone<T>(value: T): T;
/** true when the two types are exactly the same */
type Equal<X, Y> = (<T>() => T extends X ? 1 : 2) extends (<T>() => T extends Y ? 1 : 2) ? true : false;
/** compiles only with true */
type Expect<T extends true> = T;
`;

const OPTIONS = {
  target: ts.ScriptTarget.ES2022,
  lib: ['lib.es2022.d.ts'],
  strict: true,
  noEmit: true,
  skipLibCheck: true,
  noImplicitOverride: true,
  types: [],
};

// Parsed lib files are kept between runs, so only the learner's file is parsed again.
const cache = new Map();
function libFile(name) {
  if (!cache.has(name)) {
    const text = name === 'lab-env.d.ts' ? ENV : LIBS[name];
    cache.set(name, text === undefined ? undefined : ts.createSourceFile(name, text, ts.ScriptTarget.ES2022, true));
  }
  return cache.get(name);
}

function diagnose(text) {
  const host = {
    getSourceFile: (name) => (name === 'main.ts' ? ts.createSourceFile(name, text, ts.ScriptTarget.ES2022, true) : libFile(name)),
    getDefaultLibFileName: () => 'lib.es2022.d.ts',
    writeFile() {},
    getCurrentDirectory: () => '/',
    getDirectories: () => [],
    fileExists: (name) => name === 'main.ts' || name === 'lab-env.d.ts' || name in LIBS,
    readFile: (name) => (name === 'main.ts' ? text : name === 'lab-env.d.ts' ? ENV : LIBS[name]),
    getCanonicalFileName: (name) => name,
    useCaseSensitiveFileNames: () => true,
    getNewLine: () => '\n',
  };
  const program = ts.createProgram(['main.ts', 'lab-env.d.ts'], OPTIONS, host);
  const file = program.getSourceFile('main.ts');
  return [...program.getSyntacticDiagnostics(file), ...program.getSemanticDiagnostics(file)].map((d) => ({
    start: d.start ?? 0,
    code: d.code,
    text: ts.flattenDiagnosticMessageText(d.messageText, '\n'),
  }));
}

const message = (e) => (e && e.name ? e.name + ': ' : '') + (e && e.message ? e.message : String(e));
const lineOf = (text, pos) => text.slice(0, pos).split('\n').length;

async function runTsLab({ setup = '', code = '', tests = [] }) {
  const logs = [];
  const fmt = (args) => args.map((x) => (typeof x === 'string' ? x : show(x))).join(' ');
  const fakeConsole = {
    log: (...a) => { if (logs.length < 50) logs.push(fmt(a)); },
    info: (...a) => { if (logs.length < 50) logs.push(fmt(a)); },
    warn: (...a) => { if (logs.length < 50) logs.push('warn: ' + fmt(a)); },
    error: (...a) => { if (logs.length < 50) logs.push('error: ' + fmt(a)); },
  };

  // One file: the lab's own declarations, the learner's code, then every type test in its own block.
  const head = setup ? setup + '\n' : '';
  let text = head + code + '\n';
  const codeStart = head.length;
  const codeEnd = text.length;
  const regions = tests.map((t) => {
    if (t.expect !== 'type' && t.expect !== 'error') return null;
    text += '{\n';
    const start = text.length;
    text += t.call + '\n';
    const end = text.length;
    text += '}\n';
    return [start, end];
  });

  let diags;
  try {
    diags = diagnose(text);
  } catch (e) {
    return { error: 'Kompilyator ishlamadi: ' + message(e), tests: [], logs };
  }
  const inCode = diags.filter((d) => d.start < codeEnd);
  if (inCode.length) {
    const lines = inCode.slice(0, 3).map((d) => {
      const line = d.start < codeStart ? 0 : lineOf(code, d.start - codeStart);
      return `${line ? line + '-qator' : 'tayyor kod'}: ${d.text} (TS${d.code})`;
    });
    return { error: 'Tip xatosi.\n' + lines.join('\n'), tests: [], logs };
  }

  let js = null;
  const results = [];
  for (let i = 0; i < tests.length; i++) {
    const t = tests[i];
    const r = { ok: false, got: '', expected: '' };
    if (regions[i]) {
      const [start, end] = regions[i];
      const mine = diags.filter((d) => d.start >= start && d.start < end);
      if (t.expect === 'type') {
        r.expected = 'tip xatosi yo\'q';
        r.ok = mine.length === 0;
        if (!r.ok) r.error = mine[0].text;
        else r.got = r.expected;
      } else {
        r.expected = 'tip xatosi';
        r.ok = mine.length > 0;
        r.got = r.ok ? 'tip xatosi' : "xato chiqmadi: bu kod kompilyatsiya bo'lyapti";
      }
      results.push(r);
      continue;
    }
    try {
      if (js === null) {
        js = ts.transpileModule(head + code, { compilerOptions: { target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.None } }).outputText;
      }
      r.expected = show(await (0, eval)('(' + t.expect + ')'));
      const run = new Function('console', js + '\n;return (async () => (' + t.call + '))();');
      const got = await run(fakeConsole);
      const want = await (0, eval)('(' + t.expect + ')');
      r.got = show(got);
      r.expected = show(want);
      r.ok = same(got, want);
    } catch (err) {
      r.error = message(err);
    }
    results.push(r);
  }
  return { tests: results, logs };
}

globalThis.__runTsLab = runTsLab;
if (typeof self !== 'undefined' && typeof self.postMessage === 'function') {
  self.onmessage = (e) => { runTsLab(e.data).then((out) => self.postMessage(out), (err) => self.postMessage({ error: message(err), tests: [], logs: [] })); };
}
