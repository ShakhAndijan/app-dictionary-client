import { API_BASE_URL } from './api';

/** The recordings live next to the API: /api and /audio. */
const AUDIO_URL: string = import.meta.env.VITE_AUDIO_URL ?? API_BASE_URL.replace(/\/api\/?$/, '/audio');

export interface ListeningAudio {
  url: string;
  duration: number;
  /** Every sentence and the second it starts at. */
  parts: [text: string, start: number][];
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

const cache = new Map<string, Promise<ListeningAudio>>();

/** The recording of a listening text; fails when there is none or the internet is gone. */
export function loadListeningAudio(text: string): Promise<ListeningAudio> {
  const key = audioKey(text);
  let pending = cache.get(key);
  if (!pending) {
    pending = fetch(`${AUDIO_URL}/${key}.json`, { signal: AbortSignal.timeout(12000) })
      .then((res) => {
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        return res.json();
      })
      .then(({ duration, parts }) => ({ url: `${AUDIO_URL}/${key}.mp3`, duration, parts }));
    pending.catch(() => cache.delete(key));
    cache.set(key, pending);
  }
  return pending;
}
