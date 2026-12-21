import { useEffect, useMemo, useRef, useState } from 'react';
import * as Speech from 'expo-speech';
import { Span } from './ReadingText';
import { sentencesOf } from './sentences';

const NORMAL = 0.9;
const SLOW = 0.65;

/** Reads a text aloud sentence by sentence with the phone's own voice, so the sentence being read is known. */
export function useReadAloud(text: string) {
  const list = useMemo(() => text.split(/\n\s*\n/).flatMap((par, p) => sentencesOf(par).map((s) => ({ p, ...s }))), [text]);
  /** The sentence being read or paused at; null when the player is closed. */
  const [at, setAt] = useState<number | null>(null);
  const [playing, setPlaying] = useState(false);
  const [slow, setSlow] = useState(false);
  // Every start or stop begins a new run: late events of an earlier one are ignored.
  const run = useRef(0);

  useEffect(
    () => () => {
      run.current += 1;
      Speech.stop().catch(() => undefined);
    },
    [text],
  );

  const pause = () => {
    run.current += 1;
    setPlaying(false);
    Speech.stop().catch(() => undefined);
  };
  const close = () => {
    pause();
    setAt(null);
  };
  const play = async (from: number, rate = slow ? SLOW : NORMAL) => {
    run.current += 1;
    const mine = run.current;
    setAt(from);
    setPlaying(true);
    await Speech.stop().catch(() => undefined);
    for (let i = from; i < list.length && run.current === mine; i += 1) {
      Speech.speak(list[i].text, {
        language: 'en-US',
        rate,
        onStart: () => {
          if (run.current === mine) setAt(i);
        },
        onDone: () => {
          if (run.current === mine && i === list.length - 1) close();
        },
        onError: () => {
          if (run.current === mine) close();
        },
      });
    }
  };
  const jump = (by: -1 | 1) => {
    if (at === null) return;
    const to = Math.min(Math.max(at + by, 0), list.length - 1);
    if (playing) play(to);
    else setAt(to);
  };
  const toggleSlow = () => {
    setSlow(!slow);
    if (playing && at !== null) play(at, slow ? NORMAL : SLOW);
  };

  const spoken: Span | null = at === null ? null : list[at];
  return { at, total: list.length, spoken, playing, slow, start: () => play(0), pause, toggle: () => (playing ? pause() : play(at ?? 0)), jump, toggleSlow, close };
}
