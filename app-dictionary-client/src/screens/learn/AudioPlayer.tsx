import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import * as Speech from 'expo-speech';
import { colors, themed } from '../../theme/colors';

const SPEEDS = [0.5, 0.75, 1, 1.25, 1.5, 2];

function splitSentences(text: string): string[] {
  const parts = text.replace(/\s+/g, ' ').match(/[^.!?]+[.!?]+["')]*|[^.!?]+$/g);
  const list = (parts ?? [text]).map((s) => s.trim()).filter(Boolean);
  return list.length ? list : [text];
}

/** Height of one bar of the drawn "sound wave": steady for the same sentence, different between bars. */
function barHeight(sentence: string, k: number, b: number): number {
  const code = sentence.charCodeAt((b * 7 + k) % sentence.length) || 1;
  return 22 + ((code * (b + 3) + k * 17) % 79);
}

/**
 * The same player as on the website: the text is spoken sentence by sentence, so it can skip,
 * seek by tapping the wave and change the speed.
 */
export default function AudioPlayer({ text }: { text: string }) {
  const sentences = useMemo(() => splitSentences(text), [text]);
  const [idx, setIdx] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [rate, setRate] = useState(1);
  const token = useRef(0);
  // Every sentence takes the same width of the wave.
  const perSentence = Math.max(2, Math.round(48 / sentences.length));

  const stop = () => {
    token.current += 1;
    Speech.stop().catch(() => undefined);
  };
  useEffect(() => stop, []);

  const playFrom = (start: number, r: number) => {
    stop();
    const t = token.current;
    setPlaying(true);
    const run = (k: number) => {
      if (t !== token.current) return;
      if (k >= sentences.length) {
        setPlaying(false);
        setIdx(0);
        return;
      }
      setIdx(k);
      Speech.speak(sentences[k], {
        language: 'en-US',
        rate: r,
        onDone: () => run(k + 1),
        onError: () => {
          if (t === token.current) setPlaying(false);
        },
      });
    };
    run(Math.max(0, Math.min(start, sentences.length - 1)));
  };

  const pause = () => {
    stop();
    setPlaying(false);
  };

  const seek = (to: number) => {
    const k = Math.max(0, Math.min(to, sentences.length - 1));
    if (playing) playFrom(k, rate);
    else setIdx(k);
  };

  const changeRate = (r: number) => {
    setRate(r);
    if (playing) playFrom(idx, r);
  };

  const first = idx === 0;
  const lastOne = idx === sentences.length - 1;

  return (
    <View style={styles.player}>
      <View style={styles.wave}>
        {sentences.map((s, k) => (
          <Pressable key={k} style={styles.waveGroup} onPress={() => seek(k)} accessibilityLabel={`${k + 1}-gap`}>
            {Array.from({ length: perSentence }, (_, b) => (
              <View
                key={b}
                style={[styles.waveBar, { height: `${barHeight(s, k, b)}%` }, k < idx && styles.wavePast, k === idx && styles.waveNow]}
              />
            ))}
          </Pressable>
        ))}
      </View>

      <View style={styles.row}>
        <Text style={styles.pos}>
          <Text style={styles.posNum}>{idx + 1}</Text> / {sentences.length}-gap
        </Text>
        <Pressable style={[styles.btn, first && styles.off]} disabled={first} onPress={() => seek(idx - 1)} accessibilityLabel="Oldingi gap">
          <Ionicons name="play-skip-back" size={18} color={colors.text} />
        </Pressable>
        <Pressable style={({ pressed }) => [styles.play, pressed && { transform: [{ scale: 0.95 }] }]} onPress={() => (playing ? pause() : playFrom(idx, rate))} accessibilityLabel={playing ? "To'xtatish" : 'Ijro etish'}>
          <Ionicons name={playing ? 'pause' : 'play'} size={24} color="#fff" style={playing ? undefined : { marginLeft: 3 }} />
        </Pressable>
        <Pressable style={[styles.btn, lastOne && styles.off]} disabled={lastOne} onPress={() => seek(idx + 1)} accessibilityLabel="Keyingi gap">
          <Ionicons name="play-skip-forward" size={18} color={colors.text} />
        </Pressable>
      </View>

      <View style={styles.speeds}>
        {SPEEDS.map((s) => (
          <Pressable key={s} onPress={() => changeRate(s)} style={[styles.speed, rate === s && styles.speedOn]} accessibilityState={{ selected: rate === s }}>
            <Text style={[styles.speedText, rate === s && { color: '#fff' }]}>{s}×</Text>
          </Pressable>
        ))}
      </View>
    </View>
  );
}

const styles = themed(() =>
  StyleSheet.create({
    player: { gap: 10 },
    wave: { flexDirection: 'row', height: 40, gap: 2 },
    waveGroup: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: 1.5 },
    waveBar: { flex: 1, minWidth: 1, borderRadius: 99, backgroundColor: colors.border },
    wavePast: { backgroundColor: colors.primary },
    waveNow: { backgroundColor: colors.indigoText },
    row: { flexDirection: 'row', alignItems: 'center', gap: 10 },
    pos: { flex: 1, color: colors.textMuted, fontSize: 13, fontVariant: ['tabular-nums'] },
    posNum: { color: colors.text, fontSize: 17, fontWeight: '800' },
    btn: { width: 40, height: 40, borderRadius: 20, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.background },
    off: { opacity: 0.35 },
    play: { width: 52, height: 52, borderRadius: 26, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.primary },
    speeds: { flexDirection: 'row', justifyContent: 'space-between', padding: 3, borderRadius: 999, backgroundColor: colors.background },
    speed: { flex: 1, alignItems: 'center', paddingVertical: 7, borderRadius: 999 },
    speedOn: { backgroundColor: colors.primary },
    speedText: { color: colors.textMuted, fontWeight: '800', fontSize: 12.5, fontVariant: ['tabular-nums'] },
  }),
);
