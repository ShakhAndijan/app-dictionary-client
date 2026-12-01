// Builds src/main/resources/dev/frontend-typescript-junior.json from typescript-part*.cjs (lessons) and
// typescript-labs*.cjs. Labs are checked by lab-check.cjs with the same TypeScript compiler bundle the browser uses
// (app-dictionary-web: node scripts/build-ts-lab.mjs): every solution must pass and every starter must fail.
const fs = require('fs');
const makeHelpers = require('./dev-helpers.cjs');

const PARTS = [1, 2, 3, 4];
const h = makeHelpers('typescript', 'fe-ts-jr');
PARTS.forEach((n) => require(`./typescript-part${n}.cjs`)(h));

h.L.forEach((l) => {
  if (l.items.length < 10) throw new Error(`${l.code} has only ${l.items.length} items`);
  l.items.forEach((it) => {
    if (!it.answer) throw new Error(`${l.code}#${it.id}: empty answer`);
    if (it.kind !== 'CHOICE') return;
    if (new Set(it.options).size !== it.options.length) throw new Error(`${l.code}#${it.id}: duplicate options`);
    // the correct option must not be the longest one
    const longestOther = Math.max(...it.options.filter((o) => o !== it.answer).map((o) => o.length));
    if (it.answer.length > longestOther) console.warn(`${l.code}#${it.id} answer stands out: ${it.answer} (${it.answer.length} > ${longestOther})`);
  });
});

const make = {
  S: (title, task, starter, solution, tests, hint, setup) => ({
    title, task, starter, solution, hint, kind: 'ts', setup: setup || '',
    tests: tests.map(([call, expect]) => ({ call, expect })),
  }),
};

(async () => {
  const labs = {};
  PARTS.forEach((n) => Object.assign(labs, require(`./typescript-labs${n}.cjs`)(make)));
  Object.values(labs).forEach((list) => list.forEach((b, i) => { b.id = String(i + 1); }));
  const checked = await require('./lab-check.cjs')(labs);
  h.L.forEach((l) => {
    l.labs = labs[l.order];
    if (!l.labs || l.labs.length !== 10) throw new Error(`${l.code} has ${l.labs ? l.labs.length : 0} labs`);
  });
  const items = h.L.reduce((n, l) => n + l.items.length, 0);
  console.log('lessons', h.L.length, 'items', items, 'labs checked', checked);
  fs.writeFileSync(require('path').join(__dirname, '..', 'src', 'main', 'resources', 'dev', 'frontend-typescript-junior.json'), JSON.stringify(h.L, null, 1));
  // richer theory blocks and Uzbek meanings of English terms
  require('./add-dev-theory.cjs')('typescript');
})().then(() => process.exit(0), (e) => { console.error(e.message); process.exit(1); });
