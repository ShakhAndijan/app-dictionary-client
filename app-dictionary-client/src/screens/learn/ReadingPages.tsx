import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Animated, BackHandler, Easing, PanResponder, Pressable, ScrollView, StyleSheet, Text, TextInput, useWindowDimensions, View } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useHeaderHeight } from '@react-navigation/elements';
import { KeyboardAvoidingView, useKeyboardState } from 'react-native-keyboard-controller';
import { Ionicons } from '@expo/vector-icons';
import { colors, themed } from '../../theme/colors';
import { CheckResult } from '../../api/learnApi';
import { ExerciseData } from './ExerciseView';
import { CourseStatusBar, IconName, INK, LIME, SERIF, SKILL_FILL, Tap } from './learnUi';
import { TappableText, TEXT_SIZES, useTextSize, useWordActions } from './ReadingText';
import { PageProps, usePageAnswers } from './usePageAnswers';
import { useReadAloud } from './useReadAloud';

const CORAL = SKILL_FILL.READING;
const HINT_KEY = 'reading_hint_seen';

/** The names of a lesson's texts, from its topic ("A night ferry, A lost passport, ..."); empty when they do not match the texts. */
export function textTitles(topic: string, count: number): string[] {
  const names = topic.replace(/,?\s*\.\.\.$/, '').split(', ');
  return names.length === count ? names : [];
}

/** How the words of a text are spoken of: "290 so'z, 2 daqiqa". */
function sizeOf(text: string) {
  const words = text.split(/\s+/).filter(Boolean).length;
  return `${words} so'z, ${Math.max(1, Math.round(words / 120))} daqiqa`;
}

interface Props extends PageProps {
  titles: string[];
  /** The line shown in the screen's header. */
  onTitle: (title: string) => void;
}

/**
 * The reading lesson: a text fills the screen like a book page, and its questions come up over it one at a time,
 * so the answer can be looked for in the text without leaving the question.
 */
export default function ReadingPages(props: Props) {
  const { groups, titles, onTitle } = props;
  const page = usePageAnswers(props);
  const { gi, group } = page;
  const text = group[0].passage!;
  const [size, setSize] = useTextSize();
  const [letters, setLetters] = useState(false);
  const [open, setOpen] = useState(false);
  const [qi, setQi] = useState(0);
  const words = useWordActions();
  const voice = useReadAloud(text);
  const headerHeight = useHeaderHeight();

  useEffect(() => onTitle(`${gi + 1}-matn, jami ${groups.length} ta`), [gi, groups.length, onTitle]);

  // ---- the page: how far it is read, and where the sentence being read aloud is
  const scroll = useRef<React.ComponentRef<typeof ScrollView>>(null);
  const read = useRef(new Animated.Value(0)).current;
  const view = useRef({ y: 0, height: 0, content: 0, body: 0 });
  const places = useRef<{ y: number; height: number }[]>([]);
  const onPlace = useCallback((p: number, y: number, height: number) => {
    places.current[p] = { y, height };
  }, []);
  const measure = () => {
    const { y, height, content } = view.current;
    read.setValue(content > height ? Math.min(1, Math.max(0, y / (content - height))) : 1);
  };
  const { spoken } = voice;
  useEffect(() => {
    const place = spoken && places.current[spoken.p];
    if (!spoken || !place) return;
    const length = text.split(/\n\s*\n/)[spoken.p].length;
    const top = view.current.body + place.y + (place.height * spoken.start) / length;
    const bottom = view.current.body + place.y + (place.height * spoken.end) / length;
    const { y, height } = view.current;
    if (top < y + 30 || bottom > y + height - DOCK_SPACE) scroll.current?.scrollTo({ y: Math.max(0, top - 60), animated: true });
  }, [spoken, text]);

  const showQuestions = () => {
    voice.close();
    setLetters(false);
    setOpen(true);
  };
  const nextPage = async () => {
    if (!(await page.next())) return;
    setOpen(false);
    setQi(0);
    scroll.current?.scrollTo({ y: 0, animated: false });
  };

  // Android's back button closes the questions before it leaves the lesson.
  useEffect(() => {
    if (!open) return;
    const sub = BackHandler.addEventListener('hardwareBackPress', () => {
      setOpen(false);
      return true;
    });
    return () => sub.remove();
  }, [open]);

  return (
    <KeyboardAvoidingView style={styles.flex} behavior="padding" keyboardVerticalOffset={headerHeight}>
      <CourseStatusBar style="dark" />
      <View style={styles.track}>
        <Animated.View style={[styles.trackFill, { transform: [{ scaleX: read }] }]} />
      </View>
      <View style={styles.flex}>
        <ScrollView
          ref={scroll}
          style={styles.flex}
          bounces={false}
          overScrollMode="never"
          scrollEventThrottle={32}
          onScroll={(e) => {
            view.current.y = e.nativeEvent.contentOffset.y;
            measure();
          }}
          onLayout={(e) => {
            view.current.height = e.nativeEvent.layout.height;
            measure();
          }}
          onContentSizeChange={(_, h) => {
            view.current.content = h;
            measure();
          }}
          contentContainerStyle={{ paddingBottom: open ? 28 : DOCK_SPACE }}
        >
          <View style={styles.cover}>
            {titles[gi] ? <Text style={styles.title}>{titles[gi]}</Text> : null}
            <Text style={styles.size}>{sizeOf(text)}</Text>
          </View>
          <Hint />
          <View style={styles.text} onLayout={(e) => (view.current.body = e.nativeEvent.layout.y)}>
            <TappableText
              key={gi}
              text={text}
              fontSize={TEXT_SIZES[size]}
              active={words.active}
              spoken={spoken}
              onWord={(p) => {
                // The word's own sound would cut the reading off, so it waits while a word is looked up.
                if (voice.playing) voice.pause();
                words.onWord(p);
              }}
              known={words.known}
              onKnown={words.onKnown}
              onPlace={onPlace}
            />
          </View>
        </ScrollView>

        {open ? null : (
          <View style={styles.dockArea} pointerEvents="box-none">
            {letters ? (
              <View style={styles.letters}>
                <LetterButton small disabled={size === 0} onPress={() => setSize(size - 1)} />
                <View style={styles.dots}>
                  {TEXT_SIZES.map((s, i) => (
                    <View key={s} style={[styles.dot, i <= size && styles.dotOn]} />
                  ))}
                </View>
                <LetterButton disabled={size === TEXT_SIZES.length - 1} onPress={() => setSize(size + 1)} />
              </View>
            ) : null}
            {voice.at === null ? (
              <View style={styles.dock}>
                <DockButton
                  icon="headset"
                  label="Matnni tinglash"
                  onPress={() => {
                    setLetters(false);
                    voice.start();
                  }}
                />
                <DockButton icon="text" label="Harf o'lchami" on={letters} onPress={() => setLetters(!letters)} />
                <View style={{ flex: 1 }} />
                <Tap style={styles.toQuestions} onPress={showQuestions}>
                  <Text style={styles.limeText}>
                    {page.feedback ? "Natijani ko'rish" : page.answered ? `Savollar ${page.answered}/${group.length}` : `${group.length} ta savol`}
                  </Text>
                </Tap>
              </View>
            ) : (
              <View style={styles.dock}>
                <DockButton icon="close" label="Tinglashni yopish" onPress={voice.close} />
                <View style={styles.player}>
                  <DockButton icon="play-skip-back" label="Oldingi gap" onPress={() => voice.jump(-1)} />
                  <Tap style={styles.play} onPress={voice.toggle} accessibilityLabel={voice.playing ? 'Pauza' : 'Davom ettirish'}>
                    <Ionicons name={voice.playing ? 'pause' : 'play'} size={22} color={INK} />
                  </Tap>
                  <DockButton icon="play-skip-forward" label="Keyingi gap" onPress={() => voice.jump(1)} />
                </View>
                <Pressable
                  style={[styles.dockBtn, voice.slow && styles.dockBtnOn]}
                  onPress={voice.toggleSlow}
                  accessibilityRole="button"
                  accessibilityState={{ selected: voice.slow }}
                  accessibilityLabel="Sekin o'qish"
                >
                  <Text style={[styles.speed, voice.slow && { color: INK }]}>Sekin</Text>
                </Pressable>
              </View>
            )}
          </View>
        )}
      </View>

      {open ? <Questions key={gi} page={page} qi={qi} setQi={setQi} onClose={() => setOpen(false)} onNextPage={nextPage} /> : null}
      {words.elements}
    </KeyboardAvoidingView>
  );
}

/** Says once how the words answer a tap; gone for good when it is closed. */
function Hint() {
  const [shown, setShown] = useState(false);
  useEffect(() => {
    AsyncStorage.getItem(HINT_KEY)
      .then((v) => setShown(!v))
      .catch(() => undefined);
  }, []);
  if (!shown) return null;
  const close = () => {
    setShown(false);
    AsyncStorage.setItem(HINT_KEY, '1').catch(() => undefined);
  };
  return (
    <View style={styles.hint}>
      <Text style={styles.hintText}>So'zni ikki marta bossangiz, tarjimasi chiqadi. Sariq so'zlar lug'atingizda bor, ularga bir marta bosish yetarli.</Text>
      <Pressable style={styles.hintClose} onPress={close} hitSlop={8} accessibilityRole="button" accessibilityLabel="Maslahatni yopish">
        <Ionicons name="close" size={20} color={colors.textMuted} />
      </Pressable>
    </View>
  );
}

function DockButton({ icon, label, on, onPress }: { icon: IconName; label: string; on?: boolean; onPress: () => void }) {
  return (
    <Pressable
      style={({ pressed }) => [styles.dockBtn, on && styles.dockBtnOn, pressed && { opacity: 0.6 }]}
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ selected: !!on }}
    >
      <Ionicons name={icon} size={22} color={on ? INK : '#fff'} />
    </Pressable>
  );
}

function LetterButton({ small, disabled, onPress }: { small?: boolean; disabled: boolean; onPress: () => void }) {
  return (
    <Pressable
      style={[styles.letterBtn, disabled && { opacity: 0.3 }]}
      disabled={disabled}
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={small ? 'Harfni kichraytirish' : 'Harfni kattalashtirish'}
    >
      <Text style={[styles.letter, { fontSize: small ? 16 : 25 }]}>A</Text>
    </Pressable>
  );
}

interface QuestionsProps {
  page: ReturnType<typeof usePageAnswers>;
  qi: number;
  setQi: (i: number) => void;
  onClose: () => void;
  onNextPage: () => void;
}

/** The questions in a sheet under the text. Its edge can be dragged to give the text more or less room. */
function Questions({ page, qi, setQi, onClose, onNextPage }: QuestionsProps) {
  const { group, values, answer, has, answered, feedback, correct, busy, error, last } = page;
  const { height: windowHeight } = useWindowDimensions();
  const typing = useKeyboardState((s) => s.isVisible);
  // Half the screen, but on a small phone enough for a question with its options.
  const start = Math.round(Math.max(windowHeight * 0.5, Math.min(410, windowHeight * MOST)));
  const tight = typing && windowHeight < 700;
  const height = useRef(new Animated.Value(0)).current;
  const now = useRef(start);

  useEffect(() => {
    Animated.timing(height, { toValue: now.current, duration: 240, easing: Easing.out(Easing.cubic), useNativeDriver: false }).start();
  }, [height]);

  const close = useRef(onClose);
  useEffect(() => {
    close.current = onClose;
  });
  const drag = useMemo(() => {
    const most = windowHeight * MOST;
    const least = windowHeight * 0.34;
    const settle = (dy: number) => {
      const h = now.current - dy;
      if (h < least * 0.75) return close.current();
      now.current = Math.min(Math.max(h, least), most);
      Animated.spring(height, { toValue: now.current, bounciness: 0, useNativeDriver: false }).start();
    };
    return PanResponder.create({
      onMoveShouldSetPanResponder: (_, g) => Math.abs(g.dy) > 4 && Math.abs(g.dy) > Math.abs(g.dx),
      onPanResponderMove: (_, g) => height.setValue(Math.min(Math.max(now.current - g.dy, 60), most)),
      onPanResponderRelease: (_, g) => settle(g.dy),
      onPanResponderTerminate: (_, g) => settle(g.dy),
    });
  }, [height, windowHeight]);

  // The keyboard leaves a small phone little room: bring the answer field into view.
  const body = useRef<React.ComponentRef<typeof ScrollView>>(null);
  useEffect(() => {
    if (!tight) return;
    const t = setTimeout(() => body.current?.scrollToEnd({ animated: true }), 150);
    return () => clearTimeout(t);
  }, [tight, qi]);

  const it = group[qi];
  const all = answered === group.length;
  const isWrong = (q: ExerciseData) => !!feedback && !feedback[q.id]?.correct;
  /** The nearest question after this one, going round, that fits. */
  const after = (fits: (q: ExerciseData) => boolean) => {
    for (let n = 1; n < group.length; n += 1) {
      const i = (qi + n) % group.length;
      if (fits(group[i])) return i;
    }
    return -1;
  };
  const nextWrong = after(isWrong);

  const check = async () => {
    const res = await page.check();
    if (!res) return;
    const i = group.findIndex((q) => !res[q.id]?.correct);
    setQi(i < 0 ? 0 : i);
  };
  const forward = () => {
    if (all) return check();
    const i = qi + 1 < group.length ? qi + 1 : after((q) => !has(q));
    if (i >= 0) setQi(i);
  };
  // On the last question with gaps behind it, the button leads back to them.
  const back = !all && qi + 1 === group.length;
  const stuck = back && after((q) => !has(q)) < 0;

  return (
    <Animated.View style={[styles.sheet, { height, maxHeight: typing ? 330 : undefined }]}>
      <View {...drag.panHandlers} style={styles.sheetTop}>
        <View style={styles.grip} />
        <View style={styles.sheetHead}>
          <Text style={styles.count}>{feedback ? `${correct} / ${group.length} to'g'ri` : `${qi + 1}/${group.length} savol`}</Text>
          <Pressable style={styles.down} onPress={onClose} hitSlop={6} accessibilityRole="button" accessibilityLabel="Savollarni yopib, matnga qaytish">
            <Ionicons name="chevron-down" size={24} color={colors.text} />
          </Pressable>
        </View>
      </View>
      <View style={[styles.nav, tight && { display: 'none' }]}>
        {group.map((q, i) => {
          const tone = feedback ? (isWrong(q) ? colors.danger : colors.secondary) : has(q) ? CORAL : colors.border;
          return (
            <Pressable
              key={q.id}
              style={styles.navItem}
              onPress={() => setQi(i)}
              accessibilityRole="button"
              accessibilityState={{ selected: i === qi }}
              accessibilityLabel={`${i + 1}-savol${feedback ? (isWrong(q) ? ", noto'g'ri" : ", to'g'ri") : has(q) ? ', javob berilgan' : ''}`}
            >
              <View style={[styles.navBar, { backgroundColor: tone }, i === qi && styles.navOn]} />
            </Pressable>
          );
        })}
      </View>

      <ScrollView ref={body} key={it.id} style={styles.fill} contentContainerStyle={styles.body} keyboardShouldPersistTaps="handled">
        <Question item={it} number={qi + 1} value={values[it.id] ?? ''} result={feedback?.[it.id]} onAnswer={(v) => answer(it.id, v)} onSubmit={forward} />
      </ScrollView>

      {error ? <Text style={styles.error}>{error}</Text> : null}
      {/* On a small phone the keyboard's own key leads on instead. */}
      <View style={[styles.foot, tight && { display: 'none' }]}>
        {feedback ? (
          <>
            {nextWrong >= 0 ? (
              <Tap key="wrong" style={styles.second} onPress={() => setQi(nextWrong)}>
                <Text style={styles.secondText}>Keyingi xato</Text>
              </Tap>
            ) : null}
            <View style={styles.grow}>
              <MainButton title={last ? 'Natija' : 'Keyingi matn'} busy={busy} onPress={onNextPage} />
            </View>
          </>
        ) : (
          <>
            {qi > 0 ? (
              <Tap key="previous" style={styles.second} onPress={() => setQi(qi - 1)} accessibilityLabel="Oldingi savol">
                <Ionicons name="arrow-back" size={20} color={colors.text} />
              </Tap>
            ) : null}
            <View style={styles.grow}>
              <MainButton title={all ? 'Tekshirish' : back && !stuck ? 'Javobsiz savolga' : 'Keyingi savol'} busy={busy} disabled={stuck} onPress={forward} />
            </View>
          </>
        )}
      </View>
    </Animated.View>
  );
}

function MainButton({ title, busy, disabled, onPress }: { title: string; busy: boolean; disabled?: boolean; onPress: () => void }) {
  return (
    <Tap style={[styles.main, (busy || disabled) && { opacity: 0.45 }]} disabled={busy || disabled} onPress={onPress}>
      <Text style={styles.limeText}>{busy ? 'Kuting…' : title}</Text>
      <Ionicons name="arrow-forward" size={20} color={INK} />
    </Tap>
  );
}

interface QuestionProps {
  item: ExerciseData;
  number: number;
  value: string;
  result?: CheckResult;
  onAnswer: (value: string) => void;
  onSubmit: () => void;
}

function Question({ item, number, value, result, onAnswer, onSubmit }: QuestionProps) {
  const parts = item.prompt.split('___');
  return (
    <>
      <Text style={styles.prompt}>
        {parts.map((part, i) => (
          <Text key={i}>
            {part}
            {i < parts.length - 1 ? <Text style={styles.blank}>{value || '______'}</Text> : null}
          </Text>
        ))}
      </Text>
      {item.kind === 'CHOICE' ? (
        <View style={styles.options}>
          {item.options!.map((opt) => {
            const right = !!result && opt.toLowerCase() === result.answer.toLowerCase();
            const wrong = !!result && !result.correct && opt === value;
            const on = !result && opt === value;
            return (
              <Pressable
                key={opt}
                disabled={!!result}
                onPress={() => onAnswer(opt)}
                style={[styles.opt, on && styles.optOn, right && styles.optRight, wrong && styles.optWrong, !!result && !right && !wrong && { opacity: 0.45 }]}
                accessibilityRole="radio"
                accessibilityState={{ checked: opt === value, disabled: !!result }}
              >
                <Text style={[styles.optText, on && { color: INK, fontWeight: '700' }]}>{opt}</Text>
                {right || wrong ? <Ionicons name={right ? 'checkmark' : 'close'} size={20} color={right ? colors.greenText : colors.danger} /> : null}
              </Pressable>
            );
          })}
        </View>
      ) : (
        <TextInput
          style={[styles.input, result && (result.correct ? styles.optRight : styles.optWrong)]}
          value={value}
          editable={!result}
          autoCapitalize="none"
          autoCorrect={false}
          placeholder="Javobni yozing…"
          placeholderTextColor={colors.textMuted}
          accessibilityLabel={`${number}-savolga javob`}
          returnKeyType="next"
          onChangeText={onAnswer}
          onSubmitEditing={onSubmit}
        />
      )}
      {result && !result.correct && item.kind !== 'CHOICE' ? <Text style={styles.answer}>To'g'ri javob: {result.answer}</Text> : null}
      {result?.explain ? <Text style={styles.explain}>{result.explain}</Text> : null}
    </>
  );
}

/** The part of the screen the questions may take. */
const MOST = 0.72;
/** Room under the text for the floating dock. */
const DOCK_SPACE = 112;

const styles = themed(() =>
  StyleSheet.create({
    flex: { flex: 1, backgroundColor: colors.background },
    track: { height: 4, backgroundColor: CORAL },
    trackFill: { height: 4, backgroundColor: INK, transformOrigin: 'left' },
    cover: { gap: 6, paddingHorizontal: 22, paddingTop: 10, paddingBottom: 22, borderBottomLeftRadius: 28, borderBottomRightRadius: 28, backgroundColor: CORAL },
    title: { color: INK, fontSize: 30, lineHeight: 35, fontWeight: '800', letterSpacing: -0.6 },
    size: { color: INK, fontSize: 14, fontWeight: '600' },
    text: { gap: 18, paddingHorizontal: 22, paddingTop: 22 },
    hint: { flexDirection: 'row', alignItems: 'center', gap: 6, paddingLeft: 22, paddingRight: 14, paddingTop: 18 },
    hintText: { flex: 1, color: colors.textMuted, fontSize: 14, lineHeight: 20 },
    hintClose: { width: 36, height: 36, alignItems: 'center', justifyContent: 'center' },

    dockArea: { position: 'absolute', left: 12, right: 12, bottom: 14, gap: 8 },
    // The hairline keeps the dock apart from the page in the dark theme, where both are near black.
    dock: { flexDirection: 'row', alignItems: 'center', gap: 4, padding: 8, borderRadius: 24, backgroundColor: INK, borderWidth: 1, borderColor: 'rgba(255,255,255,0.14)' },
    dockBtn: { minWidth: 48, height: 48, paddingHorizontal: 8, borderRadius: 16, alignItems: 'center', justifyContent: 'center' },
    dockBtnOn: { backgroundColor: CORAL },
    toQuestions: { height: 48, paddingHorizontal: 20, borderRadius: 16, alignItems: 'center', justifyContent: 'center', backgroundColor: LIME },
    limeText: { color: INK, fontSize: 16, fontWeight: '800' },
    player: { flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8 },
    play: { width: 56, height: 48, borderRadius: 16, alignItems: 'center', justifyContent: 'center', backgroundColor: LIME },
    speed: { color: '#fff', fontSize: 14, fontWeight: '700' },
    letters: { flexDirection: 'row', alignItems: 'center', alignSelf: 'flex-start', gap: 6, padding: 6, borderRadius: 20, backgroundColor: INK, borderWidth: 1, borderColor: 'rgba(255,255,255,0.14)' },
    letterBtn: { width: 52, height: 48, alignItems: 'center', justifyContent: 'center' },
    letter: { color: '#fff', fontFamily: SERIF, fontWeight: '700' },
    dots: { flexDirection: 'row', gap: 6 },
    dot: { width: 8, height: 8, borderRadius: 4, backgroundColor: 'rgba(255,255,255,0.25)' },
    dotOn: { backgroundColor: LIME },

    sheet: { flexShrink: 1, borderTopLeftRadius: 28, borderTopRightRadius: 28, borderWidth: 1, borderBottomWidth: 0, borderColor: colors.border, backgroundColor: colors.surface, overflow: 'hidden' },
    sheetTop: { paddingHorizontal: 20, paddingTop: 10 },
    grip: { alignSelf: 'center', width: 44, height: 5, borderRadius: 3, backgroundColor: colors.border },
    sheetHead: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', height: 38 },
    count: { color: colors.text, fontSize: 15, fontWeight: '700' },
    down: { width: 40, height: 38, marginRight: -8, alignItems: 'center', justifyContent: 'center' },
    nav: { flexDirection: 'row', paddingHorizontal: 18 },
    navItem: { flex: 1, height: 26, paddingHorizontal: 2, justifyContent: 'center' },
    navBar: { height: 6, borderRadius: 3 },
    navOn: { height: 14, borderRadius: 5, borderWidth: 2, borderColor: colors.text },
    fill: { flex: 1 },
    body: { gap: 14, paddingHorizontal: 20, paddingTop: 8, paddingBottom: 14 },
    prompt: { color: colors.text, fontSize: 20, lineHeight: 26, fontWeight: '800', letterSpacing: -0.2 },
    blank: { backgroundColor: `${CORAL}66` },
    options: { gap: 8 },
    opt: { flexDirection: 'row', alignItems: 'center', gap: 10, minHeight: 50, paddingHorizontal: 16, paddingVertical: 11, borderRadius: 16, borderWidth: 1.5, borderColor: colors.border },
    optOn: { backgroundColor: CORAL, borderColor: CORAL },
    optRight: { borderColor: colors.secondary, backgroundColor: colors.greenBg },
    optWrong: { borderColor: colors.danger, backgroundColor: '#EF444418' },
    optText: { flex: 1, color: colors.text, fontSize: 16, lineHeight: 21, fontWeight: '500' },
    input: { minHeight: 52, paddingHorizontal: 16, borderRadius: 16, borderWidth: 1.5, borderColor: colors.border, color: colors.text, fontSize: 17, fontWeight: '600' },
    answer: { color: colors.text, fontSize: 15, fontWeight: '700' },
    explain: { color: colors.textMuted, fontSize: 14.5, lineHeight: 21 },
    error: { color: colors.danger, fontSize: 14, textAlign: 'center', paddingHorizontal: 20, paddingBottom: 6 },
    foot: { flexDirection: 'row', gap: 8, paddingHorizontal: 16, paddingTop: 6, paddingBottom: 14 },
    grow: { flex: 1 },
    second: { height: 54, minWidth: 54, paddingHorizontal: 16, borderRadius: 18, alignItems: 'center', justifyContent: 'center', borderWidth: 1.5, borderColor: colors.border },
    secondText: { color: colors.text, fontSize: 15.5, fontWeight: '700' },
    main: { height: 54, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8, paddingHorizontal: 20, borderRadius: 18, backgroundColor: LIME },
  }),
);
