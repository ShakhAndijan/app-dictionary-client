// Word-order exercises built on a time, condition or reason clause have more than one right order:
// "When the teacher came in the students were talking" / "The students were talking when the teacher came in".
// Adds the other order to alsoAccept of ORDER items in resources/learn/*-grammar.json. Safe to run again.
// Run after the lesson builders (they rewrite the files): node content/add-order-variants.cjs
// "node content/add-order-variants.cjs --dry" prints what would be added, and what was skipped and why.
//
// Only the clause order changes; the linking word stays with its own clause, so the meaning is kept.
// The one exception is "while" between two past continuous clauses: both actions run side by side,
// so "while" can open either of them.
const fs = require('fs');
const path = require('path');

const dir = path.join(__dirname, '..', 'src', 'main', 'resources', 'learn');
const DRY = process.argv.includes('--dry');

const LINKS = new Set(['when', 'while', 'if', 'before', 'after', 'because', 'until']);
// "if" / "when" that start an object or a relative clause ("I don't know if...", "the day when..."),
// and words that belong to the linking phrase ("just before", "even if", "not until").
const NOT_AFTER = new Set([
  'know', 'knows', 'knew', 'ask', 'asks', 'asked', 'wonder', 'wonders', 'wondered', 'sure', 'remember', 'remembers',
  'remembered', 'tell', 'tells', 'told', 'idea', 'see', 'check', 'decide', 'decided', 'understand', 'forget', 'forgot',
  'find', 'said', 'mind', 'day', 'time', 'moment', 'year', 'week', 'night', 'morning', 'period',
  'just', 'right', 'shortly', 'soon', 'long', 'even', 'as', 'only', 'not', 'since', 'ever', 'what', 'and', 'but', 'or',
  'is', 'was', 'be', 'the', 'a',
]);
// Words that start the second clause of "When ... , ..." (its subject).
const SUBJECT_START = new Set([
  'i', 'you', 'he', 'she', 'it', 'we', 'they', 'there', 'the', 'a', 'an', 'my', 'your', 'his', 'her', 'our', 'their', 'its',
  'this', 'that', 'these', 'those', 'everybody', 'everyone', 'nobody', 'somebody', 'someone', 'people', 'all',
]);
// "She asked me if...", "I asked him when...": a reported question, not a condition or a time.
const REPORTING = /^(ask|asks|asked|asking|wonder|wonders|wondered|know|knows|knew|sure|idea)$/i;
const PRONOUN = new Set(['i', 'you', 'he', 'she', 'it', 'we', 'they', 'there', 'everybody', 'everyone', 'nobody', 'somebody', 'someone']);
const DET = new Set(['the', 'a', 'an', 'my', 'your', 'his', 'her', 'our', 'their', 'its', 'this', 'that', 'these', 'those', 'all']);
// A finite verb right after the subject.
const AUX = new Set([
  'am', 'is', 'are', 'was', 'were', 'will', 'would', 'can', 'could', 'have', 'has', 'had', 'do', 'does', 'did', 'must',
  'should', 'might', 'may', 'shall', "won't", "don't", "doesn't", "didn't", "can't", "couldn't", "wasn't", "weren't",
  "isn't", "aren't", "haven't", "hasn't", "hadn't", "wouldn't", "shouldn't", 'never', 'always', 'usually', 'often',
  'sometimes', 'already', 'just', 'still', 'also',
]);
const IRREGULAR = new Set(
  ('went came saw took got gave made found left told thought said knew felt began broke brought bought caught chose did drank drove ate fell fought flew ' +
    'forgot grew heard hid held hurt kept lost met paid put ran rang read rode rose sang sat slept spoke spent stood stole swam taught tore threw ' +
    'understood woke wore won wrote built sent sold shut lit let lay led meant became cut hit set spread burnt learnt dreamt')
    .split(' '),
);

const lower = (w) => w.toLowerCase();
const NOT_VERB = new Set(['of', 'in', 'on', 'at', 'to', 'for', 'with', 'from', 'and', 'or', 'but']);
const isName = (w) => /^[A-Z][a-z]+$/.test(w) && !SUBJECT_START.has(w.toLowerCase()) && !AUX.has(w.toLowerCase());
const STRICT = (w) => AUX.has(lower(w)) || IRREGULAR.has(lower(w)) || /^[a-z]+ed$/.test(lower(w));
const isVerbish = (w) => {
  const l = lower(w);
  return AUX.has(l) || IRREGULAR.has(l) || /^[a-z]+ed$/.test(l) || /^[a-z]+(s|es)$/.test(l) || /'(s|re|m|ll|d|ve)$/.test(l);
};

/** Index where the subject of a clause ends and its verb starts, or -1 when tokens do not open with "subject + verb". */
function verbAfterSubject(t) {
  if (!t.length) return -1;
  const f = lower(t[0]);
  if (/'(s|re|m|ll|d|ve)$/.test(f) && f !== "let's") return 1;
  if (PRONOUN.has(f)) return t.length > 1 && !DET.has(lower(t[1])) && !NOT_VERB.has(lower(t[1])) ? 1 : -1;
  if (isName(t[0])) return t.length > 1 && isVerbish(t[1]) ? 1 : -1;
  if (DET.has(f)) {
    // the [adjective] noun [noun] + verb
    for (let k = 2; k <= Math.min(4, t.length - 1); k += 1) if (STRICT(t[k])) return k;
    for (let k = 2; k <= Math.min(4, t.length - 1); k += 1) if (isVerbish(t[k]) && !/(ss|ws)$/.test(lower(t[k]))) return k;
  }
  return -1;
}
const isClause = (t) => verbAfterSubject(t) > 0;
const pastCont = (t) => {
  const v = verbAfterSubject(t);
  return v > 0 && /^(was|were)$/i.test(t[v]) && t[v + 1] && /ing$/i.test(t[v + 1]);
};

const sentence = (t) => {
  const s = t.join(' ');
  return s[0].toUpperCase() + s.slice(1);
};
// The first word loses its capital when it moves inside the sentence, unless it is "I" or a name.
const COMMON = new Set([...SUBJECT_START, ...AUX, ...LINKS, 'what', 'where', 'who', 'why', 'how', 'which', 'call', 'please', 'let', 'be', 'go',
  'come', 'tell', 'wait', 'take', 'turn', 'open', 'close', 'give', 'help', 'look', 'make', 'put', 'stop', 'try', 'dinner', 'remember', 'say']);
const inner = (t) => (/^I('|$)/.test(t[0]) || !(COMMON.has(lower(t[0])) || /^[a-z]+'(ll|d|s|re|ve|m)$/.test(lower(t[0]))) ? t : [lower(t[0]), ...t.slice(1)]);
// "If you heat ice, it melts" cannot become "It melts if you heat ice": a pronoun in the main clause
// may not point forward to a noun in the clause after it. Kept only when that clause has its own pronoun.
const THIRD = /^(he|she|it|they|him|her|them)('\w+)?$/i;

/** Other right orders of a sentence, or a reason why there are none. */
function variants(answer) {
  if (/[?!]$/.test(answer.trim())) return { skip: 'question or exclamation' };
  const t = answer.trim().replace(/[.]$/, '').split(/\s+/);
  const at = t.map((w, i) => (LINKS.has(lower(w).replace(/,$/, '')) ? i : -1)).filter((i) => i >= 0);
  if (at.length !== 1) return { skip: at.length ? 'more than one linking word' : 'no linking word' };
  const commas = t.map((w, i) => (/,$/.test(w) ? i : -1)).filter((i) => i >= 0);
  const p = at[0];
  if (commas.length > 1 || (commas.length && (p !== 0 || commas[0] === t.length - 1))) return { skip: 'comma in an unexpected place' };
  if (commas.length) t[commas[0]] = t[commas[0]].replace(/,$/, '');
  const link = lower(t[p]);
  let main;
  let sub;
  if (p === 0) {
    // "When sub main": the main clause starts where a subject + verb starts and the part before it is a clause too.
    let splits = [];
    if (commas.length) splits = [{ k: commas[0] + 1, v: 0 }];
    else
      for (let k = 3; k < t.length - 1; k += 1) {
        const a = t.slice(1, k);
        const b = t.slice(k);
        if (isClause(a) && isClause(b) && (SUBJECT_START.has(lower(t[k])) || isName(t[k]))) splits.push({ k, v: verbAfterSubject(b) });
      }
    // "When I opened the door the cat ran out": the main clause whose verb comes soonest after its subject.
    const best = Math.min(...splits.map((x) => x.v));
    splits = splits.filter((x) => x.v === best);
    if (splits.length !== 1) return { skip: splits.length ? 'clause border unclear' : 'clause border not found' };
    sub = t.slice(1, splits[0].k);
    main = t.slice(splits[0].k);
    if (!isClause(sub)) return { skip: 'no subject + verb after the linking word' };
  } else {
    if (NOT_AFTER.has(lower(t[p - 1]))) return { skip: `"${t[p - 1]} ${t[p]}" is not a clause border` };
    if ((link === 'if' || link === 'when') && t.slice(0, p).some((w) => REPORTING.test(w))) return { skip: 'reported question' };
    main = t.slice(0, p);
    sub = t.slice(p + 1);
    if (!isClause(sub)) return { skip: 'no subject + verb after the linking word' };
  }
  if (sub.length < 2 || main.length < 2) return { skip: 'clause too short' };
  if (p === 0 && main.some((w) => THIRD.test(w)) && !sub.some((w) => THIRD.test(w))) return { skip: 'pronoun would come before its noun' };
  const L = link[0].toUpperCase() + link.slice(1);
  const out = [];
  out.push(p === 0 ? sentence([...main, link, ...inner(sub)]) : sentence([L, ...inner(sub), ...inner(main)]));
  if (link === 'while' && pastCont(main) && pastCont(sub)) {
    out.push(sentence([L, ...inner(main), ...inner(sub)]), sentence([...sub, link, ...inner(main)]));
  }
  return { out };
}

const norm = (s) => s.toLowerCase().replace(/[.,!?]/g, '').replace(/\s+/g, ' ').trim();
let changed = 0;
const skipped = [];
for (const name of fs.readdirSync(dir).filter((f) => f.endsWith('-grammar.json'))) {
  const file = path.join(dir, name);
  const raw = fs.readFileSync(file, 'utf8');
  const lessons = JSON.parse(raw);
  let touched = 0;
  for (const lesson of lessons) {
    for (const item of lesson.items) {
      if (item.kind !== 'ORDER') continue;
      if (!/\b(when|while|if|before|after|because|until)\b/i.test(item.answer)) continue;
      const v = variants(item.answer);
      if (v.skip) {
        skipped.push(`${name.slice(0, 2)} [${v.skip}] ${item.answer}`);
        continue;
      }
      const seen = new Set([item.answer, ...(item.alsoAccept || [])].map(norm));
      const add = v.out.filter((e) => !seen.has(norm(e)) && seen.add(norm(e)));
      if (!add.length) continue;
      if (DRY) console.log(`${name.slice(0, 2)}  ${item.answer}\n      + ${add.join('\n      + ')}`);
      item.alsoAccept = [...(item.alsoAccept || []), ...add];
      touched += 1;
    }
  }
  changed += touched;
  if (!touched || DRY) continue;
  const out = JSON.stringify(lessons, null, 1);
  fs.writeFileSync(file, raw.includes('\r\n') ? out.replace(/\n/g, '\r\n') : out);
  console.log(name, 'exercises extended:', touched);
}
if (DRY) console.log('\nSKIPPED\n' + skipped.join('\n'));
console.log('total', changed, 'extended,', skipped.length, 'left with one order');
