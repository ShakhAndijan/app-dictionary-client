import { Directory, File, Paths } from 'expo-file-system';
import { API_BASE_URL } from '../config/env';
import { currentVoice, VoiceChoice } from './voiceChoice';

/** The recordings live next to the API: https://site/api and https://site/audio. */
const AUDIO_URL = process.env.EXPO_PUBLIC_AUDIO_URL ?? API_BASE_URL.replace(/\/api\/?$/, '/audio');

/** One sentence of a recording and the second it starts at. */
export type AudioPart = [text: string, start: number];

export interface ListeningAudio {
  uri: string;
  duration: number;
  parts: AudioPart[];
  reader: 'WOMAN' | 'MAN';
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
  const { duration, parts, voice } = JSON.parse(json);
  if (!duration || !parts?.length) throw new Error('BAD_AUDIO_INFO');
  // Voice names look like "af_heart" and "am_michael": the second letter is f(emale) or m(ale).
  return { duration, parts, reader: voice?.[1] === 'm' ? 'MAN' : 'WOMAN' };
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

async function onPhone(key: string): Promise<ListeningAudio | null> {
  const info = new File(audioDir(), `${key}.json`);
  const sound = new File(audioDir(), `${key}.mp3`);
  return info.exists && sound.exists ? { uri: sound.uri, ...parse(await info.text()) } : null;
}

function fetchInfo(key: string): Promise<string> {
  return within(12000, async (signal) => {
    const res = await fetch(`${AUDIO_URL}/${key}.json`, { signal });
    if (!res.ok) throw new Error(`HTTP_${res.status}`);
    return res.text();
  });
}

async function download(key: string, known?: string): Promise<ListeningAudio> {
  const json = known ?? (await fetchInfo(key));
  const parsed = parse(json);
  const sound = new File(audioDir(), `${key}.mp3`);
  await within(60000, (signal) => File.downloadFileAsync(`${AUDIO_URL}/${key}.mp3`, sound, { idempotent: true, signal }));
  // Written last: its presence means that the sound file is whole.
  const info = new File(audioDir(), `${key}.json`);
  if (!info.exists) info.create();
  await info.write(json);
  return { uri: sound.uri, ...parsed };
}

/** <key> is read by the voice that suits the text, <key>-2 by the other one. Only the wanted one is downloaded. */
async function load(text: string, choice: VoiceChoice): Promise<ListeningAudio> {
  const key = audioKey(text);
  const [suited, other] = [await onPhone(key), await onPhone(`${key}-2`)];
  const wanted = choice === 'AUTO' ? suited : [suited, other].find((a) => a?.reader === choice);
  if (wanted) return wanted;
  let json: string | undefined;
  try {
    if (!suited) json = await fetchInfo(key);
    if (json && (choice === 'AUTO' || parse(json).reader === choice)) return await download(key, json);
    return await download(`${key}-2`);
  } catch (e) {
    // Any recording beats the phone's own voice.
    const any = suited ?? other;
    if (any) return any;
    if (json) return download(key, json);
    throw e;
  }
}

const inflight = new Map<string, Promise<ListeningAudio>>();

/** The recording of a listening text; fails when it is neither on the phone nor reachable. */
export function loadListeningAudio(text: string, choice: VoiceChoice): Promise<ListeningAudio> {
  const id = `${choice} ${text}`;
  let pending = inflight.get(id);
  if (!pending) {
    pending = load(text, choice).finally(() => inflight.delete(id));
    inflight.set(id, pending);
  }
  return pending;
}

/** Downloads the recordings of a lesson one by one, so its next pages open at once. */
export async function prefetchListeningAudio(texts: string[]) {
  const choice = await currentVoice();
  for (const text of texts) {
    try {
      await loadListeningAudio(text, choice);
    } catch {
      return;
    }
  }
}
