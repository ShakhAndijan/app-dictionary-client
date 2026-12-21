import { useSyncExternalStore } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';

/** Who reads the listening texts. AUTO is the voice that suits the text: a man for "My name is Sardor". */
export type VoiceChoice = 'AUTO' | 'WOMAN' | 'MAN';

export const VOICES: { value: VoiceChoice; label: string }[] = [
  { value: 'AUTO', label: 'Avto' },
  { value: 'WOMAN', label: 'Ayol' },
  { value: 'MAN', label: 'Erkak' },
];

const KEY = 'listening_voice';
let choice: VoiceChoice = 'AUTO';
const listeners = new Set<() => void>();

function apply(next: VoiceChoice) {
  choice = next;
  listeners.forEach((l) => l());
}

/** The choice saved on the phone; read once, before the first recording is looked for. */
const saved = AsyncStorage.getItem(KEY)
  .then((v) => {
    const known = VOICES.find((x) => x.value === v);
    if (known) apply(known.value);
  })
  .catch(() => undefined);

export async function currentVoice(): Promise<VoiceChoice> {
  await saved;
  return choice;
}

export function chooseVoice(next: VoiceChoice) {
  apply(next);
  AsyncStorage.setItem(KEY, next).catch(() => undefined);
}

export function useVoiceChoice(): VoiceChoice {
  return useSyncExternalStore(
    (listener) => {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
    () => choice
  );
}
