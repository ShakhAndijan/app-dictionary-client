// Builds src/main/resources/dev/frontend-build-junior.json from build-part*.cjs (lessons) and build-labs*.cjs
// (plain JavaScript labs). lab-check.cjs runs every lab: each solution must pass, each starter must fail.
const fs = require('fs');
const makeHelpers = require('./dev-helpers.cjs');

const h = makeHelpers('build', 'fe-build-jr');
[1, 2].forEach((n) => require(`./build-part${n}.cjs`)(h));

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
  S: (title, task, starter, solution, tests, hint) => ({
    title, task, starter, solution, hint,
    tests: tests.map(([call, expect]) => ({ call, expect })),
  }),
};

(async () => {
  const labs = {};
  [1, 2].forEach((n) => Object.assign(labs, require(`./build-labs${n}.cjs`)(make)));
  Object.values(labs).forEach((list) => list.forEach((b, i) => { b.id = String(i + 1); }));
  const checked = await require('./lab-check.cjs')(labs);
  h.L.forEach((l) => {
    l.labs = labs[l.order];
    if (!l.labs || l.labs.length !== 10) throw new Error(`${l.code} has ${l.labs ? l.labs.length : 0} labs`);
  });
  const items = h.L.reduce((n, l) => n + l.items.length, 0);
  console.log('lessons', h.L.length, 'items', items, 'labs checked', checked);
  fs.writeFileSync(require('path').join(__dirname, '..', 'src', 'main', 'resources', 'dev', 'frontend-build-junior.json'), JSON.stringify(h.L, null, 1));
  // richer theory blocks and Uzbek meanings of English terms
  require('./add-dev-theory.cjs')('build');
})().then(() => process.exit(0), (e) => { console.error(e.message); process.exit(1); });
