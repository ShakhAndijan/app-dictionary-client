import React, { useEffect, useMemo, useRef, useState } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { setAudioModeAsync, useAudioPlayer, useAudioPlayerStatus } from 'expo-audio';
import * as Speech from 'expo-speech';
import { ListeningAudio, loadListeningAudio } from '../../services/listeningAudio';
import { chooseVoice, currentVoice, useVoiceChoice, VOICES } from '../../services/voiceChoice';
import { colors, themed } from '../../theme/colors';
import { sentencesOf } from './sentences';

const SPEEDS = [0.5, 0.75, 1, 1.25, 1.5, 2];

/** Height of one bar of the drawn "sound wave": steady for the same sentence, different between bars. */
function barHeight(sentence: string, k: number, b: number): number {
  const code = sentence.charCodeAt((b * 7 + k) % sentence.length) || 1;
  return 22 + ((code * (b + 3) + k * 17) % 79);
}

/** Who reads the text; the choice stays for all listening lessons. */
export function VoicePicker() {
  const choice = useVoiceChoice();
  return (
    <View style={styles.voices} accessibilityRole="radiogroup" accessibilityLabel="Kim o'qiydi">
      {VOICES.map((v) => (
        <Pressable
          key={v.value}
          onPress={() => chooseVoice(v.value)}
          hitSlop={{ top: 8, bottom: 8 }}
          style={[styles.voice, choice === v.value && styles.speedOn]}
          accessibilityRole="radio"
          accessibilityState={{ checked: choice === v.value }}
        >
          <Text style={[styles.speedText, choice === v.value && { color: '#fff' }]}>{v.label}</Text>
        </Pressable>
      ))}
    </View>
  );
}

function clock(seconds: number): string {
  const s = Math.max(0, Math.floor(seconds));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
}

/**
 * Plays a listening text sentence by sentence, so the learner can skip, tap the wave and change the speed.
 * It is a recording; the phone's own voice reads the text only when the recording cannot be downloaded.
 */
export default function AudioPlayer({ text }: { text: string }) {
  const [audio, setAudio] = useState<ListeningAudio | 'loading' | 'failed'>('loading');
  const [attempt, setAttempt] = useState(0);
  const choice = useVoiceChoice();
  /** Where the learner is, so that the other voice goes on from there. */
  const kept = useRef<Kept>({ sentence: 0, rate: 1, playing: false });

  useEffect(() => {
    let alive = true;
    setAudio('loading');
    currentVoice()
      .then((voice) => loadListeningAudio(text, voice))
      .then(
        (a) => alive && setAudio(a),
        () => alive && setAudio('failed')
      );
    return () => {
      alive = false;
    };
  }, [text, choice, attempt]);

  if (audio === 'loading') {
    return (
      <View style={styles.loading}>
        <ActivityIndicator color={colors.primary} />
        <Text style={styles.loadingText}>Audio yuklanmoqda…</Text>
      </View>
    );
  }
  if (audio === 'failed') {
    return (
      <View style={styles.player}>
        <PhoneVoice text={text} />
        <View style={styles.note}>
          <Text style={styles.noteText}>Audio yuklanmadi, matnni telefon ovozi o'qiydi. Internetni tekshiring.</Text>
          <Pressable style={styles.retry} onPress={() => setAttempt((n) => n + 1)}>
            <Text style={styles.retryText}>Qayta yuklash</Text>
          </Pressable>
        </View>
      </View>
    );
  }
  return (
    <View style={styles.player}>
      <Recording key={audio.uri} audio={audio} kept={kept} />
      {choice !== 'AUTO' && audio.reader !== choice ? (
        <Text style={styles.loadingText}>{choice === 'MAN' ? 'Erkak' : 'Ayol'} ovozi yuklanmadi, matnni boshqa ovoz o'qiydi.</Text>
      ) : null}
    </View>
  );
}

interface Kept {
  sentence: number;
  rate: number;
  playing: boolean;
}

function Recording({ audio, kept }: { audio: ListeningAudio; kept: React.RefObject<Kept> }) {
  const player = useAudioPlayer(audio.uri, { updateInterval: 100 });
  const status = useAudioPlayerStatus(player);
  const [time, setTime] = useState(0);
  const [rate, setRate] = useState(kept.current.rate);
  /** Where a seek is going; older positions still reported on the way there are skipped. */
  const target = useRef<number | null>(null);

  useEffect(() => {
    // Heard also when the iPhone's silent switch is on; music from other apps stops.
    setAudioModeAsync({ playsInSilentMode: true, interruptionMode: 'doNotMix' }).catch(() => undefined);
  }, []);

  const { parts } = audio;
  const seek = (k: number) => {
    const to = parts[k][1];
    target.current = to;
    setTime(to);
    player.seekTo(to, 0, 0).catch(() => undefined);
  };

  useEffect(() => {
    if (!status.isLoaded) return;
    const { sentence, playing } = kept.current;
    if (sentence > 0) seek(Math.min(sentence, parts.length - 1));
    if (rate !== 1) player.setPlaybackRate(rate, 'high');
    if (playing) player.play();
    // Only once, when the sound is ready.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [status.isLoaded]);

  useEffect(() => {
    if (status.didJustFinish) {
      kept.current.playing = false;
      player.pause();
      target.current = 0;
      setTime(0);
      player.seekTo(0).catch(() => undefined);
      return;
    }
    if (target.current !== null) {
      if (Math.abs(status.currentTime - target.current) > 0.6) return;
      target.current = null;
    }
    setTime(status.currentTime);
  }, [status.currentTime, status.didJustFinish, player, kept]);

  let idx = 0;
  while (idx < parts.length - 1 && parts[idx + 1][1] <= time + 0.05) idx += 1;
  useEffect(() => {
    if (status.isLoaded) kept.current.sentence = idx;
  }, [idx, status.isLoaded, kept]);

  return (
    <Controls
      sentences={parts.map((p) => p[0])}
      idx={idx}
      playing={status.playing}
      rate={rate}
      time={`${clock(time)} / ${clock(audio.duration)}`}
      onToggle={() => {
        kept.current.playing = !status.playing;
        if (status.playing) player.pause();
        else player.play();
      }}
      onSeek={seek}
      onRate={(r) => {
        setRate(r);
        kept.current.rate = r;
        player.setPlaybackRate(r, 'high');
      }}
    />
  );
}

function PhoneVoice({ text }: { text: string }) {
  const sentences = useMemo(() => text.split(/\n\s*\n/).flatMap((p) => sentencesOf(p).map((x) => x.text)), [text]);
  const [idx, setIdx] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [rate, setRate] = useState(1);
  const token = useRef(0);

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

  return (
    <Controls
      sentences={sentences}
      idx={idx}
      playing={playing}
      rate={rate}
      onToggle={() => (playing ? pause() : playFrom(idx, rate))}
      onSeek={seek}
      onRate={changeRate}
    />
  );
}

interface ControlsProps {
  sentences: string[];
  idx: number;
  playing: boolean;
  rate: number;
  time?: string;
  onToggle: () => void;
  onSeek: (sentence: number) => void;
  onRate: (rate: number) => void;
}

function Controls({ sentences, idx, playing, rate, time, onToggle, onSeek, onRate }: ControlsProps) {
  // Every sentence takes the same width of the wave.
  const perSentence = Math.max(2, Math.round(48 / sentences.length));
  const first = idx === 0;
  const lastOne = idx === sentences.length - 1;

  return (
    <View style={styles.player}>
      <View style={styles.wave}>
        {sentences.map((s, k) => (
          <Pressable key={k} style={styles.waveGroup} onPress={() => onSeek(k)} accessibilityLabel={`${k + 1}-gap`}>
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
        <View style={styles.where}>
          <Text style={styles.pos}>
            <Text style={styles.posNum}>{idx + 1}</Text> / {sentences.length}-gap
          </Text>
          {time ? <Text style={styles.clock}>{time}</Text> : null}
        </View>
        <Pressable style={[styles.btn, first && styles.off]} disabled={first} onPress={() => onSeek(idx - 1)} accessibilityLabel="Oldingi gap">
          <Ionicons name="play-skip-back" size={18} color={colors.text} />
        </Pressable>
        <Pressable style={({ pressed }) => [styles.play, pressed && { transform: [{ scale: 0.95 }] }]} onPress={onToggle} accessibilityLabel={playing ? "To'xtatish" : 'Ijro etish'}>
          <Ionicons name={playing ? 'pause' : 'play'} size={24} color="#fff" style={playing ? undefined : { marginLeft: 3 }} />
        </Pressable>
        <Pressable style={[styles.btn, lastOne && styles.off]} disabled={lastOne} onPress={() => onSeek(idx + 1)} accessibilityLabel="Keyingi gap">
          <Ionicons name="play-skip-forward" size={18} color={colors.text} />
        </Pressable>
      </View>

      <View style={styles.speeds}>
        {SPEEDS.map((s) => (
          <Pressable key={s} onPress={() => onRate(s)} style={[styles.speed, rate === s && styles.speedOn]} accessibilityState={{ selected: rate === s }}>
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
    voices: { flexDirection: 'row', padding: 3, borderRadius: 999, backgroundColor: colors.background },
    voice: { alignItems: 'center', justifyContent: 'center', minHeight: 30, paddingHorizontal: 12, borderRadius: 999 },
    loading: { height: 146, alignItems: 'center', justifyContent: 'center', gap: 10 },
    note: { flexDirection: 'row', alignItems: 'center', gap: 8 },
    noteText: { flex: 1, color: colors.textMuted, fontSize: 12.5, lineHeight: 17 },
    loadingText: { color: colors.textMuted, fontSize: 13 },
    retry: { paddingVertical: 8, paddingHorizontal: 12, borderRadius: 999, backgroundColor: colors.background },
    retryText: { color: colors.primary, fontWeight: '800', fontSize: 12.5 },
    wave: { flexDirection: 'row', height: 40, gap: 2 },
    waveGroup: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: 1.5 },
    waveBar: { flex: 1, minWidth: 1, borderRadius: 99, backgroundColor: colors.border },
    wavePast: { backgroundColor: colors.primary },
    waveNow: { backgroundColor: colors.indigoText },
    row: { flexDirection: 'row', alignItems: 'center', gap: 10 },
    where: { flex: 1 },
    clock: { color: colors.textMuted, fontSize: 12.5, fontVariant: ['tabular-nums'] },
    pos: { color: colors.textMuted, fontSize: 13, fontVariant: ['tabular-nums'] },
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
