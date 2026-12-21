import { useSyncExternalStore } from 'react';
import { API_BASE_URL } from './api';

/** The recordings live next to the API: /api and /audio. */
const AUDIO_URL: string = import.meta.env.VITE_AUDIO_URL ?? API_BASE_URL.replace(/\/api\/?$/, '/audio');

export interface ListeningAudio {
  url: string;
  duration: number;
  /** Every sentence and the second it starts at. */
  parts: [text: string, start: number][];
  reader: 'WOMAN' | 'MAN';
}

/** Who reads the listening texts. AUTO is the voice that suits the text: a man for "My name is Sardor". */
export type VoiceChoice = 'AUTO' | 'WOMAN' | 'MAN';

export const VOICES: { value: VoiceChoice; label: string }[] = [
  { value: 'AUTO', label: 'Avto' },
  { value: 'WOMAN', label: 'Ayol' },
  { value: 'MAN', label: 'Erkak' },
];

const VOICE_KEY = 'listening_voice';
const listeners = new Set<() => void>();
let choice: VoiceChoice = 'AUTO';
try {
  choice = VOICES.find((v) => v.value === localStorage.getItem(VOICE_KEY))?.value ?? 'AUTO';
} catch { /* ignore */ }

export function chooseVoice(next: VoiceChoice) {
  choice = next;
  try { localStorage.setItem(VOICE_KEY, next); } catch { /* ignore */ }
  listeners.forEach((l) => l());
}

export function useVoiceChoice(): VoiceChoice {
  return useSyncExternalStore((l) => {
    listeners.add(l);
    return () => listeners.delete(l);
  }, () => choice);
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

function loadFile(key: string): Promise<ListeningAudio> {
  let pending = cache.get(key);
  if (!pending) {
    pending = fetch(`${AUDIO_URL}/${key}.json`, { signal: AbortSignal.timeout(12000) })
      .then((res) => {
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        return res.json();
      })
      .then(({ duration, parts, voice }) => ({
        url: `${AUDIO_URL}/${key}.mp3`,
        duration,
        parts,
        // Voice names look like "af_heart" and "am_michael": the second letter is f(emale) or m(ale).
        reader: voice?.[1] === 'm' ? 'MAN' : 'WOMAN',
      }));
    pending.catch(() => cache.delete(key));
    cache.set(key, pending);
  }
  return pending;
}

/**
 * The recording of a listening text; fails when there is none or the internet is gone.
 * <key> is read by the voice that suits the text, <key>-2 by the other one. When the other one
 * cannot be had, the suited one is played: any recording beats the browser's voice.
 */
export async function loadListeningAudio(text: string, voice: VoiceChoice): Promise<ListeningAudio> {
  const key = audioKey(text);
  const suited = await loadFile(key);
  if (voice === 'AUTO' || suited.reader === voice) return suited;
  return loadFile(`${key}-2`).catch(() => suited);
}
