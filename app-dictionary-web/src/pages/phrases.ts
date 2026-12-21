/**
 * Words and word groups of a reading text: how a text is split, how a selection grows,
 * and which parts of it are already in the learner's dictionary.
 * The mobile app has the same file (src/screens/learn/phrases.ts); keep the two alike.
 */

/** Splits a paragraph into words and the spaces and punctuation between them. */
export const tokens = (paragraph: string) => paragraph.split(/([A-Za-z]+(?:['’][A-Za-z]+)*)/).filter(Boolean);
export const isWord = (t: string | undefined) => !!t && /^[A-Za-z]/.test(t);

/** Neighbouring words of paragraph `p`, from token `from` to token `to` (both are words). */
export interface WordRange {
  p: number;
  from: number;
  to: number;
}
export const MAX_WORDS = 6;

/** Words belong together only when a space or a hyphen is between them, not a comma or a full stop. */
const joined = (gap: string | undefined) => !!gap && /^(\s+|-)$/.test(gap);
export const countWords = (toks: string[], r: WordRange) => toks.slice(r.from, r.to + 1).filter(isWord).length;
export const rangeText = (toks: string[], r: WordRange) => toks.slice(r.from, r.to + 1).join('').replace(/\s+/g, ' ');

/** The selection with one more word on the left (-1) or on the right (1); null when it cannot grow there. */
export function grow(toks: string[], r: WordRange, side: -1 | 1): WordRange | null {
  if (countWords(toks, r) >= MAX_WORDS) return null;
  const edge = side < 0 ? r.from : r.to;
  if (!joined(toks[edge + side]) || !isWord(toks[edge + 2 * side])) return null;
  return side < 0 ? { ...r, from: edge - 2 } : { ...r, to: edge + 2 };
}

/** The words touched by characters start..end of a paragraph; null when there are none, too many, or a sentence ends between them. */
export function rangeAt(toks: string[], p: number, start: number, end: number): WordRange | null {
  let at = 0;
  let from = -1;
  let to = -1;
  toks.forEach((t, j) => {
    if (isWord(t) && at < end && at + t.length > start) {
      if (from < 0) from = j;
      to = j;
    }
    at += t.length;
  });
  if (from < 0) return null;
  const r = { p, from, to };
  if (countWords(toks, r) > MAX_WORDS) return null;
  for (let j = from + 1; j < to; j += 1) if (!isWord(toks[j]) && !joined(toks[j])) return null;
  return r;
}

const IRREGULAR: Record<string, string> = {
  got: 'get', gotten: 'get', went: 'go', gone: 'go', came: 'come', took: 'take', taken: 'take', gave: 'give', given: 'give',
  made: 'make', ran: 'run', broke: 'break', broken: 'break', brought: 'bring', fell: 'fall', fallen: 'fall', found: 'find',
  grew: 'grow', grown: 'grow', held: 'hold', kept: 'keep', left: 'leave', sat: 'sit', stood: 'stand', threw: 'throw',
  thrown: 'throw', woke: 'wake', woken: 'wake', wore: 'wear', worn: 'wear', paid: 'pay', spoke: 'speak', told: 'tell',
  thought: 'think', felt: 'feel', met: 'meet', saw: 'see', seen: 'see', did: 'do', done: 'do', had: 'have', has: 'have',
};

/** Forms to try when the dictionary has no entry for the word as written (walked → walk, cities → city). */
export function baseForms(word: string): string[] {
  const w = word.toLowerCase().replace(/’/g, "'").replace(/'s$/, '');
  const out = [w];
  const add = (s: string | undefined) => s && s.length > 1 && !out.includes(s) && out.push(s);
  if (Object.prototype.hasOwnProperty.call(IRREGULAR, w)) add(IRREGULAR[w]);
  if (w.endsWith('ies')) add(w.slice(0, -3) + 'y');
  if (w.endsWith('es')) add(w.slice(0, -2));
  if (w.endsWith('s')) add(w.slice(0, -1));
  if (w.endsWith('ied')) add(w.slice(0, -3) + 'y');
  if (w.endsWith('ed')) {
    add(w.slice(0, -2));
    add(w.slice(0, -1));
    if (/(.)\1ed$/.test(w)) add(w.slice(0, -3));
  }
  if (w.endsWith('ing')) {
    add(w.slice(0, -3));
    add(w.slice(0, -3) + 'e');
    if (/(.)\1ing$/.test(w)) add(w.slice(0, -4));
  }
  return out;
}

/** What to look up for a selection: a word group is translated as it stands, one word also by its base forms. */
export const lookUpForms = (text: string) => (/[\s-]/.test(text) ? [text.toLowerCase()] : baseForms(text));

/** The key of a dictionary entry: "to look after" and "Look  after" are the same one. */
export const knownKey = (english: string) => english.trim().toLowerCase().replace(/’/g, "'").replace(/\s+/g, ' ').replace(/^to /, '');

export interface Mark {
  uz: string;
  from: number;
  to: number;
}

/**
 * For every token, the dictionary entry it is part of. Word groups win over single words, the longest first,
 * and their words may be in another form: "look after" is also found in "looked after".
 */
export function markKnown(toks: string[], known: Map<string, string>): (Mark | null)[] {
  const marks: (Mark | null)[] = toks.map(() => null);
  if (!known.size) return marks;
  const groups = new Map<number, { forms: string[][]; uz: string }[]>();
  known.forEach((uz, key) => {
    const words = key.split(/[\s-]/);
    if (words.length < 2) return;
    groups.set(words.length, [...(groups.get(words.length) ?? []), { forms: words.map(baseForms), uz }]);
  });
  const sizes = [...groups.keys()].sort((a, b) => b - a);
  const forms = toks.map((t) => (isWord(t) ? baseForms(t) : []));
  const group = (j: number): Mark | null => {
    for (const n of sizes) {
      const to = j + 2 * (n - 1);
      let whole = to < toks.length;
      for (let k = j; whole && k < to; k += 2) whole = joined(toks[k + 1]) && isWord(toks[k + 2]);
      if (!whole) continue;
      const hit = groups.get(n)!.find((g) => g.forms.every((f, k) => f.some((x) => forms[j + 2 * k].includes(x))));
      if (hit) return { uz: hit.uz, from: j, to };
    }
    return null;
  };
  for (let j = 0; j < toks.length; j += 1) {
    if (!isWord(toks[j])) continue;
    const g = group(j);
    if (g) {
      for (let k = g.from; k <= g.to; k += 1) marks[k] = g;
      j = g.to;
      continue;
    }
    const uz = forms[j].map((f) => known.get(f)).find(Boolean);
    if (uz) marks[j] = { uz, from: j, to: j };
  }
  return marks;
}
