import { Directory, File, Paths } from 'expo-file-system';
import { API_BASE_URL } from '../config/env';

/** The recordings live next to the API: https://site/api and https://site/audio. */
const AUDIO_URL = process.env.EXPO_PUBLIC_AUDIO_URL ?? API_BASE_URL.replace(/\/api\/?$/, '/audio');

/** One sentence of a recording and the second it starts at. */
export type AudioPart = [text: string, start: number];

export interface ListeningAudio {
  uri: string;
  duration: number;
  parts: AudioPart[];
}

/** The file name of a text's recording. Must stay the same as in tools/listening-audio/generate.mjs. */
export function audioKey(text: string): string {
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

// A recording is downloaded once and then played from the phone, also without internet.
function audioDir(): Directory {
  const dir = new Directory(Paths.document, 'listening');
  if (!dir.exists) dir.create({ intermediates: true, idempotent: true });
  return dir;
}

function parse(json: string): Omit<ListeningAudio, 'uri'> {
  const { duration, parts } = JSON.parse(json);
  if (!duration || !parts?.length) throw new Error('BAD_AUDIO_INFO');
  return { duration, parts };
}

/** Gives up when the internet is too slow, so the learner is not left waiting. */
async function within<T>(ms: number, run: (signal: AbortSignal) => Promise<T>): Promise<T> {
  const abort = new AbortController();
  const timer = setTimeout(() => abort.abort(), ms);
  try {
    return await run(abort.signal);
  } finally {
    clearTimeout(timer);
  }
}

async function load(text: string): Promise<ListeningAudio> {
  const key = audioKey(text);
  const dir = audioDir();
  const info = new File(dir, `${key}.json`);
  const sound = new File(dir, `${key}.mp3`);
  if (info.exists && sound.exists) return { uri: sound.uri, ...parse(await info.text()) };

  const json = await within(12000, async (signal) => {
    const res = await fetch(`${AUDIO_URL}/${key}.json`, { signal });
    if (!res.ok) throw new Error(`HTTP_${res.status}`);
    return res.text();
  });
  const parsed = parse(json);
  await within(60000, (signal) => File.downloadFileAsync(`${AUDIO_URL}/${key}.mp3`, sound, { idempotent: true, signal }));
  // Written last: its presence means that the sound file is whole.
  if (!info.exists) info.create();
  await info.write(json);
  return { uri: sound.uri, ...parsed };
}

const inflight = new Map<string, Promise<ListeningAudio>>();

/** The recording of a listening text; fails when it is neither on the phone nor reachable. */
export function loadListeningAudio(text: string): Promise<ListeningAudio> {
  let pending = inflight.get(text);
  if (!pending) {
    pending = load(text).finally(() => inflight.delete(text));
    inflight.set(text, pending);
  }
  return pending;
}

/** Downloads the recordings of a lesson one by one, so its next pages open at once. */
export async function prefetchListeningAudio(texts: string[]) {
  for (const text of texts) {
    try {
      await loadListeningAudio(text);
    } catch {
      return;
    }
  }
}
