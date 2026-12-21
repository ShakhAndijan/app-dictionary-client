/**
 * Writes the audio of every listening text: <key>.mp3 and <key>.json (its sentences and where each one starts).
 * The key is made from the text itself, so a changed text gets a new file and the apps find it without the server's help.
 *
 *   npm install
 *   node generate.mjs <output folder> [--only a2] [--part 1/4] [--model <folder with onnx-community/...>]
 *   node generate.mjs <output folder> --sample af_heart,am_michael    (the first A2 text in several voices)
 *
 * With --second every text is read by the other voice (a man instead of a woman or the other way round) into <key>-2.*,
 * so the learner can choose who reads.
 *
 * Existing files are kept, so it can be stopped and started again. The model (326 MB) is downloaded on the first run.
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { AutoTokenizer, StyleTextToSpeech2Model, env } from '@huggingface/transformers';
import { KokoroTTS } from 'kokoro-js';
import { Mp3Encoder } from '@breezystack/lamejs';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const CONTENT = path.join(HERE, '../../app-dictionary-server/src/main/resources/learn');
const MODEL = 'onnx-community/Kokoro-82M-v1.0-ONNX';
const RATE = 24000;
const KBPS = 40;
/** Beginners get slower speech. */
const SPEED = { a1: 0.85, a2: 0.9, b1: 0.95, b2: 1 };
const WOMAN = 'af_heart';
const MAN = 'am_michael';
/** Who introduces themselves at the start of a text: "My name is Sardor", "I am Mr Anvar". */
const SPEAKER = /\b(?:[Mm]y name is|[Tt]his is|I am|I'm)(?: your \w+,?| the \w+,?)? (?:(Mr|Mrs|Ms)\.? |(?:Dr\.?|Doctor|Professor|Chef|Captain|Coach) )?([A-Z][a-z]+)/;
const MEN = 'Sardor Tom Otabek Rustam Karim Anvar Timur Jamshid Bobur Bekzod Sam Sanjar Farhod Aziz Botir Sherzod Joseph Zafar Arman'.split(' ');
const WOMEN = 'Dilnoza Emma Madina Zulfiya Kamola Nigora Olga Sevara Laylo Aziza Nargiza Gulnora Farida Munira Rachel Kamila Malika Nilufar Feruza Nodira Lena Helen Beatrice Carla Ewa Zarina Hannah Oksana Imani Beatriz'.split(' ');
function speakerOf(text) {
  const [, title, name] = text.slice(0, 500).match(SPEAKER) ?? [];
  if (title) return title === 'Mr' ? MAN : WOMAN;
  return MEN.includes(name) ? MAN : WOMEN.includes(name) ? WOMAN : undefined;
}

/** Kept the same in the mobile app (audioFiles.ts) and on the website (audioFiles.ts). */
export function audioKey(text) {
  const s = text.replace(/\s+/g, ' ').trim();
  let a = 0xdeadbeef;
  let b = 0x41c6ce57;
  for (let i = 0; i < s.length; i += 1) {
    const c = s.charCodeAt(i);
    a = Math.imul(a ^ c, 2654435761);
    b = Math.imul(b ^ c, 1597334677);
  }
  a = Math.imul(a ^ (a >>> 16), 2246822507) ^ Math.imul(b ^ (b >>> 13), 3266489909);
  b = Math.imul(b ^ (b >>> 16), 2246822507) ^ Math.imul(a ^ (a >>> 13), 3266489909);
  return (b >>> 0).toString(16).padStart(8, '0') + (a >>> 0).toString(16).padStart(8, '0');
}

/** A full stop after these does not end the sentence ("Dr. Karimova"). */
const SHORT = /(?:^|[^A-Za-z])(?:Mr|Mrs|Ms|Dr|St|Prof|e\.g|i\.e)$/;
function sentencesOf(paragraph) {
  const out = [];
  const add = (from, to) => {
    const t = paragraph.slice(from, to).replace(/\s+/g, ' ').trim();
    if (t) out.push(t);
  };
  const ends = /[.!?…]+["'”’)]*(\s+)(?=["'“‘(]?[A-Z0-9])/g;
  let start = 0;
  for (let m = ends.exec(paragraph); m; m = ends.exec(paragraph)) {
    if (SHORT.test(paragraph.slice(start, m.index))) continue;
    add(start, m.index + m[0].length);
    start = m.index + m[0].length;
  }
  add(start, paragraph.length);
  return out;
}

/** The sound without the quiet at both ends; the pauses between sentences are our own. */
function trimmed(x) {
  const loud = (i) => Math.abs(x[i]) > 0.008;
  let from = 0;
  let to = x.length - 1;
  while (from < to && !loud(from)) from += 1;
  while (to > from && !loud(to)) to -= 1;
  return x.subarray(Math.max(0, from - RATE * 0.03), Math.min(x.length, to + RATE * 0.08));
}

function toMp3(samples) {
  let peak = 0;
  for (const s of samples) peak = Math.max(peak, Math.abs(s));
  const gain = peak ? 0.9 / peak : 1;
  const pcm = new Int16Array(samples.length);
  for (let i = 0; i < samples.length; i += 1) pcm[i] = Math.round(samples[i] * gain * 32767);
  const encoder = new Mp3Encoder(1, RATE, KBPS);
  const out = [];
  for (let i = 0; i < pcm.length; i += 1152) out.push(Buffer.from(encoder.encodeBuffer(pcm.subarray(i, i + 1152))));
  out.push(Buffer.from(encoder.flush()));
  return Buffer.concat(out);
}

const args = process.argv.slice(2);
const option = (name) => (args.includes(name) ? args[args.indexOf(name) + 1] : undefined);
const outDir = path.resolve(args[0] ?? 'audio');
fs.mkdirSync(outDir, { recursive: true });

const texts = [];
const seen = new Set();
for (const level of Object.keys(SPEED)) {
  if (option('--only') && option('--only') !== level) continue;
  for (const lesson of JSON.parse(fs.readFileSync(path.join(CONTENT, `${level}-listening.json`), 'utf8'))) {
    let n = 0;
    for (const { audio } of lesson.items) {
      if (!audio || seen.has(audio)) continue;
      seen.add(audio);
      // The storyteller changes from text to text, except where the text itself says who is speaking.
      const voice = speakerOf(audio) ?? (n % 2 ? MAN : WOMAN);
      const second = voice === MAN ? WOMAN : MAN;
      texts.push({ level, code: lesson.code, audio, voice: args.includes('--second') ? second : voice });
      n += 1;
    }
  }
}

if (args.includes('--list')) {
  for (const t of texts) console.log(audioKey(t.audio), t.voice, t.code, Math.max(...t.audio.split(/\n\s*\n/).flatMap(sentencesOf).map((s) => s.length)), t.audio.slice(0, 70).replace(/\s+/g, ' '));
  process.exit(0);
}

if (option('--model')) {
  env.localModelPath = path.resolve(option('--model'));
  env.allowRemoteModels = false;
}
const [model, tokenizer] = await Promise.all([
  StyleTextToSpeech2Model.from_pretrained(MODEL, { dtype: 'fp32', device: 'cpu', session_options: { intraOpNumThreads: 4, interOpNumThreads: 1 } }),
  AutoTokenizer.from_pretrained(MODEL),
]);
const tts = new KokoroTTS(model, tokenizer);

async function render(text, voice, speed) {
  const pieces = [];
  const parts = [];
  let length = 0;
  const put = (x) => {
    pieces.push(x);
    length += x.length;
  };
  put(new Float32Array(RATE * 0.2));
  for (const paragraph of text.split(/\n\s*\n/)) {
    for (const sentence of sentencesOf(paragraph)) {
      parts.push([sentence, Math.round((length / RATE) * 100) / 100]);
      put(trimmed((await tts.generate(sentence, { voice, speed })).audio));
      put(new Float32Array(RATE * 0.4));
    }
    put(new Float32Array(RATE * 0.35));
  }
  const all = new Float32Array(length);
  let at = 0;
  for (const x of pieces) {
    all.set(x, at);
    at += x.length;
  }
  return { mp3: toMp3(all), info: { voice, duration: Math.round((length / RATE) * 100) / 100, parts } };
}

const started = Date.now();
if (option('--sample')) {
  const text = texts.find((t) => t.level === 'a2');
  for (const voice of option('--sample').split(',')) {
    const { mp3, info } = await render(text.audio, voice, SPEED.a2);
    fs.writeFileSync(path.join(outDir, `${voice}.mp3`), mp3);
    console.log(voice, info.duration, 's audio', mp3.length, 'bytes', (Date.now() - started) / 1000, 's');
  }
} else {
  const [part, of] = (option('--part') ?? '1/1').split('/').map(Number);
  const mine = texts.filter((_, i) => i % of === part - 1);
  for (const [i, t] of mine.entries()) {
    const file = path.join(outDir, audioKey(t.audio) + (args.includes('--second') ? '-2' : ''));
    if (fs.existsSync(`${file}.json`)) continue;
    const { mp3, info } = await render(t.audio, t.voice, SPEED[t.level]);
    fs.writeFileSync(`${file}.mp3`, mp3);
    // Written last: the text counts as done only when both files are whole.
    fs.writeFileSync(`${file}.json`, JSON.stringify(info));
    console.log(`${i + 1}/${mine.length}`, t.code, t.voice, `${info.duration}s`, `${Math.round((Date.now() - started) / 1000)}s`);
  }
}
