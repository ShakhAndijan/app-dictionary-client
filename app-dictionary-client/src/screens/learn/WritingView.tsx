import React, { useEffect, useRef, useState } from 'react';
import { AccessibilityInfo, Animated, Easing, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { useHeaderHeight } from '@react-navigation/elements';
import { KeyboardAvoidingView, useKeyboardState } from 'react-native-keyboard-controller';
import { Ionicons } from '@expo/vector-icons';
import { colors, themed } from '../../theme/colors';
import { CheckResult } from '../../api/learnApi';
import { diffSentence, DiffWord } from '../../utils/wordDiff';
import { ExerciseData } from './ExerciseView';
import { CourseStatusBar, INK, LIME, SERIF, SKILL_FILL, Tap } from './learnUi';

const SUN = SKILL_FILL.WRITING;
/** Sent when the learner gives up on a sentence: it is never right, and the answer is shown. */
const GAVE_UP = '-';

/** The Uzbek sentence of a task, without the instruction every task begins with. */
export function sourceOf(prompt: string) {
  return prompt.replace(/^Inglizchaga tarjima qiling:\s*/, '');
}

const countWords = (s: string) => s.split(/\s+/).filter(Boolean).length;

interface Props {
  item: ExerciseData;
  index: number;
  total: number;
  marks: (boolean | undefined)[];
  last: boolean;
  check: (answer: string) => Promise<CheckResult>;
  onChecked: (correct: boolean) => void;
  onDone: (answer: string) => void;
}

/**
 * A writing task: the Uzbek sentence sits on the skill's yellow like a card on a desk, the translation is written
 * on the sheet under it, and the check comes up in place, with the words that were wrong marked.
 */
export default function WritingView({ item, index, total, marks, last, check, onChecked, onDone }: Props) {
  const [value, setValue] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [result, setResult] = useState<{ fb: CheckResult; answer: string } | null>(null);
  const headerHeight = useHeaderHeight();
  const typing = useKeyboardState((s) => s.isVisible);
  const input = useRef<React.ComponentRef<typeof TextInput>>(null);

  // The new sentence slides in a little, so the change of task is seen.
  const enter = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    let live = true;
    AccessibilityInfo.isReduceMotionEnabled().then((still) => {
      if (!live) return;
      if (still) enter.setValue(1);
      else Animated.timing(enter, { toValue: 1, duration: 260, easing: Easing.out(Easing.cubic), useNativeDriver: true }).start();
    });
    return () => {
      live = false;
    };
  }, [enter]);

  const send = async (answer: string) => {
    if (busy || result) return;
    setBusy(true);
    setError('');
    try {
      const fb = await check(answer);
      setResult({ fb, answer });
      onChecked(fb.correct);
      input.current?.blur();
    } catch {
      setError("Tekshirib bo'lmadi. Aloqani tekshirib, qayta urinib ko'ring.");
    } finally {
      setBusy(false);
    }
  };

  const typed = value.trim();
  const words = countWords(typed);
  const gaveUp = result?.answer === GAVE_UP;
  const diff = result && !result.fb.correct && !gaveUp ? diffSentence(result.answer, result.fb.answer) : null;
  // Giving up is not scolded: the answer comes up in the colour of a hint.
  const tone = !result ? colors.border : result.fb.correct ? colors.secondary : gaveUp ? colors.amberText : colors.danger;
  const sheetTone = tone;

  return (
    <KeyboardAvoidingView style={styles.flex} behavior="padding" keyboardVerticalOffset={headerHeight}>
      <CourseStatusBar style="dark" />
      <ScrollView contentContainerStyle={styles.page} keyboardShouldPersistTaps="handled" bounces={false} overScrollMode="never">
        <View style={styles.cover}>
          <View style={styles.steps} accessibilityLabel={`${total} ta gapdan ${index + 1}-gap`}>
            {Array.from({ length: total }, (_, i) => (
              <View
                key={i}
                style={[styles.step, i < index && styles.stepDone, marks[i] === false && styles.stepWrong, i === index && styles.stepNow]}
              />
            ))}
          </View>
          <Animated.View style={{ gap: 10, opacity: enter, transform: [{ translateY: enter.interpolate({ inputRange: [0, 1], outputRange: [10, 0] }) }] }}>
            <View style={styles.label}>
              <Text style={styles.flag}>UZ</Text>
              <Text style={styles.labelText}>Shu gapni inglizchaga tarjima qiling</Text>
            </View>
            <Text style={styles.source}>
              {sourceOf(item.prompt)}
            </Text>
          </Animated.View>
        </View>

        <View style={[styles.sheet, { borderColor: typing && !result ? colors.text : sheetTone }]}>
          <View style={styles.sheetHead}>
            <Text style={styles.flagMuted}>EN</Text>
            <Text style={styles.sheetLabel}>Sizning tarjimangiz</Text>
            {value && !result ? (
              <Tap onPress={() => setValue('')} accessibilityLabel="Yozilganni tozalash" style={styles.clear}>
                <Ionicons name="close-circle" size={20} color={colors.textMuted} />
              </Tap>
            ) : null}
          </View>
          {result && !gaveUp ? (
            <Text style={styles.written}>{diff ? <Words list={diff.user} wrong={styles.bad} /> : result.answer}</Text>
          ) : result ? (
            <Text style={[styles.written, styles.empty]}>Javob yozilmadi</Text>
          ) : (
            <TextInput
              ref={input}
              style={styles.input}
              value={value}
              onChangeText={setValue}
              autoFocus
              multiline
              submitBehavior="submit"
              returnKeyType="done"
              onSubmitEditing={() => typed && send(typed)}
              autoCapitalize="sentences"
              autoCorrect={false}
              spellCheck={false}
              placeholder="Inglizcha yozing…"
              placeholderTextColor={colors.textMuted}
              accessibilityLabel="Inglizcha tarjima"
            />
          )}
          {!result ? <Text style={styles.count}>{words ? `${words} so'z` : ' '}</Text> : null}
        </View>

        {result ? (
          <View style={[styles.verdict, result.fb.correct ? styles.good : gaveUp ? styles.hintBox : styles.wrong]}>
            <View style={styles.verdictHead}>
              <Ionicons name={result.fb.correct ? 'checkmark-circle' : gaveUp ? 'bulb' : 'close-circle'} size={24} color={tone} />
              <Text style={[styles.verdictTitle, { color: result.fb.correct ? colors.greenText : gaveUp ? colors.amberText : colors.danger }]}>
                {result.fb.correct ? "To'g'ri!" : gaveUp ? "To'g'ri tarjima" : diff && diff.percent >= 80 ? 'Juda yaqin' : "Noto'g'ri"}
              </Text>
              {diff ? <Text style={styles.pct}>{Math.min(99, diff.percent)}% mos</Text> : null}
            </View>
            {!result.fb.correct ? (
              <Text style={styles.right}>{diff ? <Words list={diff.right} wrong={styles.goodWord} /> : result.fb.answer}</Text>
            ) : null}
            {result.fb.explain ? <Text style={styles.explain}>{result.fb.explain}</Text> : null}
            {diff ? <Text style={styles.hint}>Belgilangan so'zlar farq qiladi. Hisobga faqat to'liq to'g'ri gap o'tadi.</Text> : null}
          </View>
        ) : null}
        {error ? <Text style={styles.error}>{error}</Text> : null}
      </ScrollView>

      <View style={styles.foot}>
        {result ? (
          <View style={styles.grow}>
            <Tap style={styles.main} onPress={() => onDone(result.answer)}>
              <Text style={styles.mainText}>{last ? 'Natijani ko\'rish' : 'Keyingi gap'}</Text>
              <Ionicons name="arrow-forward" size={20} color={INK} />
            </Tap>
          </View>
        ) : (
          <>
            <Tap style={styles.second} disabled={busy} onPress={() => send(GAVE_UP)} accessibilityHint="To'g'ri tarjimani ko'rsatadi, bu gap xato hisoblanadi">
              <Text style={styles.secondText}>Bilmayman</Text>
            </Tap>
            <View style={styles.grow}>
              <Tap style={[styles.main, (!typed || busy) && styles.off]} disabled={!typed || busy} onPress={() => send(typed)}>
                <Text style={styles.mainText}>{busy ? 'Tekshirilmoqda…' : 'Tekshirish'}</Text>
                <Ionicons name="checkmark" size={20} color={INK} />
              </Tap>
            </View>
          </>
        )}
      </View>
    </KeyboardAvoidingView>
  );
}

function Words({ list, wrong }: { list: DiffWord[]; wrong: object }) {
  return (
    <>
      {list.map((w, i) => (
        <Text key={i}>
          {i > 0 ? ' ' : ''}
          {w.ok ? w.text : <Text style={wrong}>{w.text}</Text>}
        </Text>
      ))}
    </>
  );
}

const styles = themed(() =>
  StyleSheet.create({
    flex: { flex: 1, backgroundColor: colors.background },
    page: { gap: 14, paddingBottom: 20, flexGrow: 1 },
    cover: { gap: 18, paddingHorizontal: 22, paddingTop: 8, paddingBottom: 26, borderBottomLeftRadius: 28, borderBottomRightRadius: 28, backgroundColor: SUN },
    steps: { flexDirection: 'row', gap: 3 },
    step: { flex: 1, height: 4, borderRadius: 2, backgroundColor: 'rgba(22,19,58,0.16)' },
    stepDone: { backgroundColor: INK },
    stepWrong: { backgroundColor: '#C2410C' },
    stepNow: { backgroundColor: 'rgba(22,19,58,0.5)' },
    label: { flexDirection: 'row', alignItems: 'center', gap: 8 },
    flag: { color: SUN, backgroundColor: INK, fontSize: 11, fontWeight: '800', letterSpacing: 0.5, paddingHorizontal: 6, paddingVertical: 2, borderRadius: 6, overflow: 'hidden' },
    labelText: { flex: 1, color: INK, fontSize: 14, fontWeight: '600' },
    source: { color: INK, fontFamily: SERIF, fontSize: 26, lineHeight: 35, fontWeight: '700', letterSpacing: -0.3 },

    sheet: { marginHorizontal: 16, padding: 16, paddingBottom: 10, gap: 6, borderRadius: 22, borderWidth: 1.5, backgroundColor: colors.surface },
    sheetHead: { flexDirection: 'row', alignItems: 'center', gap: 8, minHeight: 24 },
    flagMuted: { color: colors.textMuted, borderColor: colors.border, borderWidth: 1, fontSize: 11, fontWeight: '800', letterSpacing: 0.5, paddingHorizontal: 5, paddingVertical: 1, borderRadius: 6 },
    sheetLabel: { flex: 1, color: colors.textMuted, fontSize: 13.5, fontWeight: '600' },
    clear: { width: 32, height: 32, marginVertical: -6, marginRight: -6, alignItems: 'center', justifyContent: 'center' },
    input: { minHeight: 96, padding: 0, color: colors.text, fontFamily: SERIF, fontSize: 21, lineHeight: 30, textAlignVertical: 'top' },
    written: { minHeight: 30, color: colors.text, fontFamily: SERIF, fontSize: 21, lineHeight: 32, paddingBottom: 4 },
    empty: { color: colors.textMuted, fontStyle: 'italic' },
    count: { alignSelf: 'flex-end', color: colors.textMuted, fontSize: 12.5, fontVariant: ['tabular-nums'] },
    bad: { color: colors.danger, fontWeight: "700" },

    verdict: { marginHorizontal: 16, padding: 16, gap: 8, borderRadius: 22 },
    good: { backgroundColor: colors.greenBg },
    wrong: { backgroundColor: '#EF444418' },
    hintBox: { backgroundColor: colors.amberBg },
    verdictHead: { flexDirection: 'row', alignItems: 'center', gap: 8 },
    verdictTitle: { flex: 1, fontSize: 18, fontWeight: '800' },
    pct: { color: colors.textMuted, fontSize: 13, fontWeight: '700', fontVariant: ['tabular-nums'] },
    right: { color: colors.text, fontFamily: SERIF, fontSize: 21, lineHeight: 32 },
    goodWord: { color: colors.greenText, backgroundColor: colors.greenBg, fontWeight: '700' },
    explain: { color: colors.text, fontSize: 15, lineHeight: 22 },
    hint: { color: colors.textMuted, fontSize: 13, lineHeight: 18 },
    error: { color: colors.danger, fontSize: 14, textAlign: 'center', paddingHorizontal: 20 },

    foot: { flexDirection: 'row', gap: 8, paddingHorizontal: 16, paddingTop: 8, paddingBottom: 14, backgroundColor: colors.background },
    grow: { flex: 1 },
    second: { height: 54, paddingHorizontal: 18, borderRadius: 18, alignItems: 'center', justifyContent: 'center', borderWidth: 1.5, borderColor: colors.border },
    secondText: { color: colors.text, fontSize: 15.5, fontWeight: '700' },
    main: { height: 54, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, paddingHorizontal: 20, borderRadius: 18, backgroundColor: LIME },
    mainText: { color: INK, fontSize: 16, fontWeight: '800' },
    off: { opacity: 0.45 },
  }),
);
