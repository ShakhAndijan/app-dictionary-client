/** The sentences of a paragraph, by the characters they cover. A text is read aloud and highlighted sentence by sentence. */
export interface Sentence {
  start: number;
  end: number;
  text: string;
}

/** A full stop after these does not end the sentence ("Dr. Karimova"). */
const SHORT = /(?:^|[^A-Za-z])(?:Mr|Mrs|Ms|Dr|St|Prof|e\.g|i\.e)$/;

export function sentencesOf(paragraph: string): Sentence[] {
  const out: Sentence[] = [];
  const add = (start: number, end: number) => {
    const text = paragraph.slice(start, end).replace(/\s+/g, ' ').trim();
    if (text) out.push({ start, end, text });
  };
  const ends = /[.!?…]+["'”’)]*(\s+)(?=["'“‘(]?[A-Z0-9])/g;
  let start = 0;
  for (let m = ends.exec(paragraph); m; m = ends.exec(paragraph)) {
    if (SHORT.test(paragraph.slice(start, m.index))) continue;
    add(start, m.index + m[0].length - m[1].length);
    start = m.index + m[0].length;
  }
  add(start, paragraph.length);
  return out;
}
