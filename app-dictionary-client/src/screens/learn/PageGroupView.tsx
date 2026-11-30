import React, { useEffect, useRef, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useHeaderHeight } from '@react-navigation/elements';
import { KeyboardAvoidingView } from 'react-native-keyboard-controller';
import { colors, themed } from '../../theme/colors';
import * as learnApi from '../../api/learnApi';
import { CheckResult, Skill } from '../../api/learnApi';
import AudioPlayer from './AudioPlayer';
import { ExerciseData } from './ExerciseView';
import { SERIF, Steps } from './learnUi';

/**
 * Consecutive items that share the same text (reading) or audio (listening) form one page;
 * null when the lesson is not of that shape.
 */
export function pageGroups(skill: Skill, items: ExerciseData[]): ExerciseData[][] | null {
  if (skill !== 'READING' && skill !== 'LISTENING') return null;
  const source = (i: ExerciseData) => (skill === 'READING' ? i.passage : i.audioText);
  if (items.length === 0) return null;
  if (items.some((i) => !source(i) || (i.kind !== 'CHOICE' && i.kind !== 'FILL'))) return null;
  const groups: ExerciseData[][] = [];
  for (const it of items) {
    const g = groups[groups.length - 1];
    if (g && source(g[0]) === source(it)) g.push(it);
    else groups.push([it]);
  }
  return groups;
}

const TEXT_SIZES = [15, 17, 19, 21];
const SIZE_KEY = 'reading_size';

/** The text of a reading page, with its length and a letter size the learner can change. */
function ReadingText({ text, number, onQuestions }: { text: string; number: number; onQuestions: () => void }) {
  const [size, setSize] = useState(1);
  useEffect(() => {
    AsyncStorage.getItem(SIZE_KEY)
      .then((v) => {
        const n = Number(v ?? 1);
        if (TEXT_SIZES[n]) setSize(n);
      })
      .catch(() => undefined);
  }, []);
  const change = (n: number) => {
    setSize(n);
    AsyncStorage.setItem(SIZE_KEY, String(n)).catch(() => undefined);
  };
  const words = text.split(/\s+/).filter(Boolean).length;
  const smallest = size === 0;
  const biggest = size === TEXT_SIZES.length - 1;

  return (
    <View style={styles.card}>
      <View style={styles.textHead}>
        <View style={{ flex: 1 }}>
          <Text style={styles.textTitle}>Matn {number}</Text>
          <Text style={styles.textSub}>
            {words} ta so'z, taxminan {Math.max(1, Math.round(words / 100))} daqiqa
          </Text>
        </View>
        <View style={styles.sizes}>
          <Pressable style={[styles.sizeBtn, smallest && styles.off]} disabled={smallest} onPress={() => change(size - 1)} accessibilityLabel="Harfni kichraytirish">
            <Text style={styles.sizeText}>A−</Text>
          </Pressable>
          <Pressable style={[styles.sizeBtn, biggest && styles.off]} disabled={biggest} onPress={() => change(size + 1)} accessibilityLabel="Harfni kattalashtirish">
            <Text style={styles.sizeText}>A+</Text>
          </Pressable>
        </View>
      </View>
      <View style={styles.textBody}>
        {text.split(/\n\s*\n/).map((p, i) => (
          <Text key={i} selectable style={[styles.paragraph, { fontSize: TEXT_SIZES[size], lineHeight: Math.round(TEXT_SIZES[size] * 1.65) }]}>
            {p}
          </Text>
        ))}
        <Pressable style={({ pressed }) => [styles.more, pressed && { opacity: 0.8 }]} onPress={onQuestions}>
          <Text style={styles.moreText}>Savollarga o'tish</Text>
        </Pressable>
      </View>
    </View>
  );
}

interface Props {
  code: string;
  reading: boolean;
  groups: ExerciseData[][];
  onFinish: (answers: { key: string; answer: string }[]) => void;
}

/** One text or audio with all of its questions on a page; they are checked together. */
export default function PageGroupView({ code, reading, groups, onFinish }: Props) {
  const [gi, setGi] = useState(0);
  const [tab, setTab] = useState<'text' | 'questions'>(reading ? 'text' : 'questions');
  const [values, setValues] = useState<Record<string, string>>({});
  const [feedback, setFeedback] = useState<Record<string, CheckResult> | null>(null);
  const [collected, setCollected] = useState<{ key: string; answer: string }[]>([]);
  const [marks, setMarks] = useState<(boolean | undefined)[]>([]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const scroll = useRef<React.ComponentRef<typeof ScrollView>>(null);
  const headerHeight = useHeaderHeight();

  const group = groups[gi];
  const last = gi + 1 === groups.length;
  const answered = group.filter((it) => (values[it.id] ?? '').trim()).length;
  const correct = feedback ? group.filter((it) => feedback[it.id]?.correct).length : 0;
  const showText = reading && tab === 'text';

  const toTop = () => scroll.current?.scrollTo({ y: 0, animated: false });
  const openTab = (t: 'text' | 'questions') => {
    setTab(t);
    toTop();
  };

  const check = async () => {
    if (busy || answered < group.length) return;
    setBusy(true);
    setError('');
    try {
      const res = await Promise.all(group.map((it) => learnApi.checkAnswer(code, it.id, values[it.id].trim())));
      const map: Record<string, CheckResult> = {};
      group.forEach((it, i) => {
        map[it.id] = res[i];
      });
      setFeedback(map);
      setMarks((p) => {
        const n = [...p];
        n[gi] = group.every((it) => map[it.id]?.correct);
        return n;
      });
    } catch {
      setError("Tekshirib bo'lmadi. Aloqani tekshirib, qayta urinib ko'ring.");
    } finally {
      setBusy(false);
    }
  };

  const next = () => {
    const all = [...collected, ...group.map((it) => ({ key: it.id, answer: values[it.id].trim() }))];
    if (last) return onFinish(all);
    setCollected(all);
    setFeedback(null);
    setGi(gi + 1);
    openTab(reading ? 'text' : 'questions');
  };

  const barTone = feedback ? (correct >= group.length * 0.7 ? colors.secondary : colors.danger) : null;

  return (
    <KeyboardAvoidingView style={styles.flex} behavior="padding" keyboardVerticalOffset={headerHeight}>
      <View style={styles.top}>
        <Steps total={groups.length} index={gi} marks={marks} />

        {reading ? (
          <View style={styles.tabs}>
            <Pressable style={[styles.tab, showText && styles.tabOn]} onPress={() => openTab('text')} accessibilityState={{ selected: showText }}>
              <Text style={[styles.tabText, showText && styles.tabTextOn]}>Matn</Text>
            </Pressable>
            <Pressable style={[styles.tab, !showText && styles.tabOn]} onPress={() => openTab('questions')} accessibilityState={{ selected: !showText }}>
              <Text style={[styles.tabText, !showText && styles.tabTextOn]}>Savollar ({group.length})</Text>
            </Pressable>
          </View>
        ) : (
          // Stays above the questions, so the audio can be replayed while answering.
          <View style={styles.audio}>
            <View style={styles.audioHead}>
              <Text style={styles.textTitle}>Audio {gi + 1}</Text>
              <Text style={styles.textSub}>{group.length} ta savol</Text>
            </View>
            <AudioPlayer key={gi} text={group[0].audioText!} />
          </View>
        )}
      </View>

      <ScrollView ref={scroll} style={styles.flex} contentContainerStyle={styles.list} keyboardShouldPersistTaps="handled">
        {showText ? (
          <ReadingText key={gi} text={group[0].passage!} number={gi + 1} onQuestions={() => openTab('questions')} />
        ) : (
          group.map((it, n) => {
            const fb = feedback?.[it.id];
            const v = values[it.id] ?? '';
            const blank = it.prompt.split('___');
            const tone = fb ? (fb.correct ? colors.secondary : colors.danger) : null;
            return (
              <View key={it.id} style={[styles.card, styles.q, !!v.trim() && styles.qFilled, tone ? { borderColor: tone } : null]}>
                <View style={styles.qHead}>
                  <View style={[styles.num, tone ? { backgroundColor: tone } : null]}>
                    <Text style={[styles.numText, !!tone && { color: '#fff' }]}>{fb ? (fb.correct ? '✓' : '✕') : n + 1}</Text>
                  </View>
                  <Text style={styles.prompt}>
                    {blank.map((part, i) => (
                      <Text key={i}>
                        {part}
                        {i < blank.length - 1 ? <Text style={styles.blank}>{v ? ` ${v} ` : ' ______ '}</Text> : null}
                      </Text>
                    ))}
                  </Text>
                </View>

                {it.kind === 'CHOICE' ? (
                  <View style={{ gap: 8 }}>
                    {it.options!.map((opt, o) => {
                      const right = !!fb && opt.toLowerCase() === fb.answer.toLowerCase();
                      const wrong = !!fb && !fb.correct && opt === v;
                      const sel = v === opt && !fb;
                      return (
                        <Pressable
                          key={opt}
                          disabled={!!fb}
                          onPress={() => setValues((p) => ({ ...p, [it.id]: opt }))}
                          style={[styles.opt, sel && styles.optSel, right && styles.optRight, wrong && styles.optWrong, !!fb && !right && !wrong && styles.dim]}
                          accessibilityState={{ selected: v === opt }}
                        >
                          <View style={[styles.key, sel && { backgroundColor: colors.primary }, right && { backgroundColor: colors.secondary }, wrong && { backgroundColor: colors.danger }]}>
                            <Text style={[styles.keyText, (sel || right || wrong) && { color: '#fff' }]}>{String.fromCharCode(65 + o)}</Text>
                          </View>
                          <Text style={styles.optText}>{opt}</Text>
                        </Pressable>
                      );
                    })}
                  </View>
                ) : (
                  <TextInput
                    style={[styles.input, fb && (fb.correct ? styles.optRight : styles.optWrong)]}
                    value={v}
                    editable={!fb}
                    autoCapitalize="none"
                    autoCorrect={false}
                    placeholder="Javobni yozing…"
                    placeholderTextColor={colors.textMuted}
                    accessibilityLabel={`${n + 1}-savolga javob`}
                    onChangeText={(t) => setValues((p) => ({ ...p, [it.id]: t }))}
                  />
                )}

                {fb ? (
                  <View style={{ gap: 2 }}>
                    <Text style={[styles.fbTitle, { color: tone! }]}>{fb.correct ? "✓ To'g'ri" : "✕ Noto'g'ri"}</Text>
                    {!fb.correct ? <Text style={styles.fbText}>To'g'ri javob: {fb.answer}</Text> : null}
                    {fb.explain ? <Text style={styles.fbExplain}>{fb.explain}</Text> : null}
                  </View>
                ) : null}
              </View>
            );
          })
        )}
        {error ? <Text style={styles.error}>{error}</Text> : null}
      </ScrollView>

      {/* The text tab has its own "go to the questions" button, so the check bar belongs to the questions. */}
      {showText ? null : (
        <View style={[styles.bar, barTone ? { borderTopColor: barTone } : null]}>
          {feedback ? (
            <>
              <View style={{ flex: 1 }}>
                <Text style={styles.barScore}>
                  {correct} / {group.length} to'g'ri
                </Text>
                <Text style={styles.textSub}>Xatolarni ko'rib chiqing</Text>
              </View>
              <Pressable style={styles.go} onPress={next}>
                <Text style={styles.goText}>{last ? 'Natija' : reading ? 'Keyingi matn' : `Keyingi ${groups[gi + 1].length} ta`} →</Text>
              </Pressable>
            </>
          ) : (
            <>
              <View style={{ flex: 1, gap: 6 }}>
                <Text style={styles.progressText}>
                  {answered} / {group.length} belgilandi
                </Text>
                <View style={styles.meter}>
                  <View style={[styles.meterFill, { width: `${(answered / group.length) * 100}%` }]} />
                </View>
              </View>
              <Pressable style={[styles.go, (answered < group.length || busy) && styles.goOff]} disabled={answered < group.length || busy} onPress={check}>
                <Text style={styles.goText}>{busy ? '…' : 'Tekshirish'}</Text>
              </Pressable>
            </>
          )}
        </View>
      )}
    </KeyboardAvoidingView>
  );
}

const styles = themed(() =>
  StyleSheet.create({
    flex: { flex: 1, backgroundColor: colors.background },
    top: { paddingHorizontal: 14, paddingTop: 10, gap: 10 },
    tabs: { flexDirection: 'row', gap: 4, padding: 4, borderRadius: 999, borderWidth: 1, borderColor: colors.border, backgroundColor: colors.surface },
    tab: { flex: 1, alignItems: 'center', paddingVertical: 10, borderRadius: 999 },
    tabOn: { backgroundColor: colors.primary },
    tabText: { color: colors.textMuted, fontSize: 14, fontWeight: '800' },
    tabTextOn: { color: '#fff' },
    audio: { gap: 8, padding: 14, borderRadius: 20, borderWidth: 1, borderColor: `${colors.primary}55`, backgroundColor: colors.surface },
    audioHead: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'baseline' },
    list: { padding: 14, gap: 12 },
    card: { borderRadius: 20, borderWidth: 1, borderColor: colors.border, backgroundColor: colors.surface },
    textHead: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 12, paddingLeft: 16, paddingRight: 12, borderBottomWidth: 1, borderBottomColor: colors.border },
    textTitle: { color: colors.text, fontSize: 16, fontWeight: '800' },
    textSub: { color: colors.textMuted, fontSize: 13 },
    sizes: { flexDirection: 'row', padding: 3, borderRadius: 999, backgroundColor: colors.background },
    sizeBtn: { minWidth: 42, alignItems: 'center', paddingVertical: 8, borderRadius: 999 },
    sizeText: { color: colors.text, fontSize: 13, fontWeight: '800' },
    off: { opacity: 0.35 },
    textBody: { padding: 16, gap: 14 },
    paragraph: { color: colors.text, fontFamily: SERIF },
    more: { alignItems: 'center', paddingVertical: 14, borderRadius: 14, backgroundColor: colors.indigoBg, marginTop: 6 },
    moreText: { color: colors.indigoText, fontSize: 15, fontWeight: '800' },
    q: { padding: 16, gap: 12 },
    qFilled: { borderColor: `${colors.primary}66` },
    qHead: { flexDirection: 'row', gap: 12, alignItems: 'flex-start' },
    num: { width: 30, height: 30, borderRadius: 10, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.indigoBg },
    numText: { color: colors.indigoText, fontWeight: '800', fontSize: 14 },
    prompt: { flex: 1, color: colors.text, fontSize: 17, fontWeight: '700', lineHeight: 24, paddingTop: 3 },
    blank: { color: colors.primary, textDecorationLine: 'underline' },
    opt: { flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 50, paddingVertical: 9, paddingLeft: 9, paddingRight: 14, borderRadius: 14, borderWidth: 1.5, borderColor: 'transparent', backgroundColor: colors.background },
    optSel: { borderColor: colors.primary, backgroundColor: colors.indigoBg },
    optRight: { borderColor: colors.secondary, backgroundColor: colors.greenBg },
    optWrong: { borderColor: colors.danger, backgroundColor: '#EF444418' },
    dim: { opacity: 0.45 },
    key: { width: 30, height: 30, borderRadius: 15, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.surface },
    keyText: { color: colors.textMuted, fontSize: 13, fontWeight: '800' },
    optText: { flex: 1, color: colors.text, fontSize: 16, fontWeight: '600' },
    input: { borderWidth: 1.5, borderColor: colors.border, borderRadius: 14, paddingHorizontal: 16, paddingVertical: 12, fontSize: 17, fontWeight: '600', color: colors.text, backgroundColor: colors.background },
    fbTitle: { fontWeight: '800', fontSize: 14 },
    fbText: { color: colors.text, fontSize: 14 },
    fbExplain: { color: colors.textMuted, fontSize: 13.5, lineHeight: 19 },
    error: { color: colors.danger, textAlign: 'center' },
    bar: { flexDirection: 'row', alignItems: 'center', gap: 14, paddingHorizontal: 16, paddingVertical: 12, borderTopWidth: 1, borderTopColor: colors.border, backgroundColor: colors.surface },
    barScore: { color: colors.text, fontSize: 16, fontWeight: '800' },
    progressText: { color: colors.textMuted, fontSize: 13, fontWeight: '700' },
    meter: { height: 6, borderRadius: 99, backgroundColor: colors.border, overflow: 'hidden', maxWidth: 220 },
    meterFill: { height: 6, borderRadius: 99, backgroundColor: colors.primary },
    go: { minWidth: 130, alignItems: 'center', paddingVertical: 14, paddingHorizontal: 18, borderRadius: 14, backgroundColor: colors.primary },
    goOff: { opacity: 0.4 },
    goText: { color: '#fff', fontSize: 15, fontWeight: '800' },
  }),
);
