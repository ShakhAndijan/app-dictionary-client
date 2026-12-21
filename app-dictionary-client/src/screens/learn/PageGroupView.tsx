import React, { useEffect, useRef } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { useHeaderHeight } from '@react-navigation/elements';
import { KeyboardAvoidingView } from 'react-native-keyboard-controller';
import { colors, themed } from '../../theme/colors';
import { Skill } from '../../api/learnApi';
import { prefetchListeningAudio } from '../../services/listeningAudio';
import AudioPlayer from './AudioPlayer';
import { ExerciseData } from './ExerciseView';
import { Steps } from './learnUi';
import { PageProps, usePageAnswers } from './usePageAnswers';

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

/** One audio with all of its questions on a page; they are checked together. Reading has its own view, ReadingPages. */
export default function PageGroupView(props: PageProps) {
  const { groups } = props;
  const { gi, group, last, values, answer, answered, feedback, correct, marks, busy, error, check, next: nextPage } = usePageAnswers(props);
  const scroll = useRef<React.ComponentRef<typeof ScrollView>>(null);
  const headerHeight = useHeaderHeight();

  useEffect(() => {
    prefetchListeningAudio(groups.map((g) => g[0].audioText!));
  }, [groups]);

  const next = async () => {
    if (await nextPage()) scroll.current?.scrollTo({ y: 0, animated: false });
  };

  const barTone = feedback ? (correct >= group.length * 0.7 ? colors.secondary : colors.danger) : null;

  return (
    <KeyboardAvoidingView style={styles.flex} behavior="padding" keyboardVerticalOffset={headerHeight}>
      <View style={styles.top}>
        <Steps total={groups.length} index={gi} marks={marks} />

        {/* Stays above the questions, so the audio can be replayed while answering. */}
        <View style={styles.audio}>
          <View style={styles.audioHead}>
            <Text style={styles.textTitle}>Audio {gi + 1}</Text>
            <Text style={styles.textSub}>{group.length} ta savol</Text>
          </View>
          <AudioPlayer key={gi} text={group[0].audioText!} />
        </View>
      </View>

      <ScrollView ref={scroll} style={styles.flex} contentContainerStyle={styles.list} keyboardShouldPersistTaps="handled">
        {group.map((it, n) => {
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
                        onPress={() => answer(it.id, opt)}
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
                  onChangeText={(t) => answer(it.id, t)}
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
        })}
        {error ? <Text style={styles.error}>{error}</Text> : null}
      </ScrollView>

      <View style={[styles.bar, barTone ? { borderTopColor: barTone } : null]}>
        {feedback ? (
          <>
            <View style={{ flex: 1 }}>
              <Text style={styles.barScore}>
                {correct} / {group.length} to'g'ri
              </Text>
              <Text style={styles.textSub}>Xatolarni ko'rib chiqing</Text>
            </View>
            <Pressable style={[styles.go, busy && styles.goOff]} disabled={busy} onPress={next}>
              <Text style={styles.goText}>{last ? 'Natija' : `Keyingi ${groups[gi + 1].length} ta`} →</Text>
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
    </KeyboardAvoidingView>
  );
}

const styles = themed(() =>
  StyleSheet.create({
    flex: { flex: 1, backgroundColor: colors.background },
    top: { paddingHorizontal: 14, paddingTop: 10, gap: 10 },
    audio: { gap: 8, padding: 14, borderRadius: 20, borderWidth: 1, borderColor: `${colors.primary}55`, backgroundColor: colors.surface },
    audioHead: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'baseline' },
    list: { padding: 14, gap: 12 },
    card: { borderRadius: 20, borderWidth: 1, borderColor: colors.border, backgroundColor: colors.surface },
    textTitle: { color: colors.text, fontSize: 16, fontWeight: '800' },
    textSub: { color: colors.textMuted, fontSize: 13 },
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
