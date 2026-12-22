import React, { useEffect, useMemo, useState } from 'react';
import { ActivityIndicator, ScrollView, StyleSheet, Text, View } from 'react-native';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Button from '../../components/Button';
import { colors, themed } from '../../theme/colors';
import * as learnApi from '../../api/learnApi';
import { ExamResult, ExamQuestion, FinishResult, LessonDetail, SKILL_META } from '../../api/learnApi';
import { extractErrorMessage } from '../../utils/errors';
import { requestProgressCheck } from '../../services/progressEvents';
import { shuffleLesson } from '../../utils/shuffleLesson';
import { LearnStackParamList } from '../../navigation/types';
import ExerciseView, { Context, ExerciseData } from './ExerciseView';
import PageGroupView, { pageGroups } from './PageGroupView';
import ReadingPages, { textTitles } from './ReadingPages';
import TheoryView, { parseTheory } from './TheoryView';
import WritingView, { sourceOf } from './WritingView';
import { Bar, CourseStatusBar, INDIGO, INK, IconBadge, PASS_MARK, SKILL_FILL, SKILL_ICON, Stairs, Steps, courseStyles, lessonText } from './learnUi';

type Props = NativeStackScreenProps<LearnStackParamList, 'LearnPlay'>;

/** Plays one lesson or the level exam: intro (lessons only), the exercises one by one, then the result. */
export default function LearnPlayScreen({ route, navigation }: Props) {
  const exam = route.params.mode === 'exam';
  const code = route.params.code ?? '';

  const [lesson, setLesson] = useState<LessonDetail | null>(null);
  const [questions, setQuestions] = useState<ExamQuestion[] | null>(null);
  const [error, setError] = useState('');
  const [stage, setStage] = useState<'intro' | 'play' | 'done'>(exam ? 'play' : 'intro');
  const [index, setIndex] = useState(0);
  const [answers, setAnswers] = useState<{ key: string; answer: string }[]>([]);
  const [marks, setMarks] = useState<(boolean | undefined)[]>([]);
  const [lessonResult, setLessonResult] = useState<FinishResult | null>(null);
  const [examResult, setExamResult] = useState<ExamResult | null>(null);
  // Bumped on every retry so the questions come back in a new order.
  const [round, setRound] = useState(0);
  // Only grammar and writing are mixed: reading and listening questions follow the text.
  const shuffled = useMemo(
    () => (lesson ? (lesson.skill === 'GRAMMAR' || lesson.skill === 'WRITING' ? shuffleLesson(lesson.items) : lesson.items) : null),
    [lesson, round],
  );

  useEffect(() => {
    if (exam) {
      learnApi
        .getExam()
        .then(setQuestions)
        .catch((e) => setError(e?.response?.status === 409 ? "Imtihon hali ochilmagan: avval barcha darslarni o'zlashtiring." : extractErrorMessage(e, "Imtihonni yuklab bo'lmadi")));
    } else {
      learnApi
        .getLesson(code)
        .then((l) => {
          setLesson(l);
          navigation.setOptions({ title: l.title });
        })
        .catch((e) => setError(extractErrorMessage(e, "Darsni yuklab bo'lmadi")));
    }
  }, [exam, code, navigation]);

  useEffect(() => {
    if (exam) navigation.setOptions({ title: 'Daraja imtihoni' });
  }, [exam, navigation]);

  const items: ExerciseData[] | null = useMemo(() => (exam ? questions?.map((q) => ({ ...q, id: q.ref })) ?? null : shuffled), [exam, questions, shuffled]);
  // Reading and listening show one text or audio with all its questions, as on the website.
  const pages = useMemo(() => (lesson && items ? pageGroups(lesson.skill, items) : null), [lesson, items]);
  const reading = stage === 'play' && !!pages && lesson?.skill === 'READING';
  const writing = stage === 'play' && !exam && lesson?.skill === 'WRITING';
  const [pageTitle, setPageTitle] = useState('');

  // The lesson opens on its skill's colour, which runs up into the header; the exercises stay neutral,
  // except reading, whose texts keep the colour as their cover.
  const cover = lesson && (stage === 'intro' || reading || writing) ? SKILL_FILL[lesson.skill] : null;
  const coverTitle = reading ? pageTitle : writing && items ? `${index + 1}-gap, jami ${items.length} ta` : '';
  useEffect(() => {
    navigation.setOptions({
      headerStyle: { backgroundColor: cover ?? colors.background },
      headerTintColor: cover ? INK : colors.text,
      headerTitle: cover ? coverTitle : undefined,
    });
  }, [cover, coverTitle, navigation]);

  // What was written for each sentence, to show it next to the right answer at the end.
  const given = useMemo(() => new Map(answers.map((a) => [a.key, a.answer])), [answers]);

  // The tab bar is hidden during a lesson, so the lesson itself keeps clear of the system's bottom bar.
  const { bottom } = useSafeAreaInsets();
  const flex = [styles.flex, { paddingBottom: bottom }];

  if (!items) {
    return (
      <View style={styles.center}>
        {error ? (
          <>
            <Text style={styles.error}>{error}</Text>
            <Button title="Orqaga" variant="outline" onPress={() => navigation.goBack()} style={{ marginTop: 12, paddingHorizontal: 28 }} />
          </>
        ) : (
          <ActivityIndicator color={colors.primary} />
        )}
      </View>
    );
  }

  const restart = () => {
    setRound((r) => r + 1);
    setIndex(0);
    setAnswers([]);
    setMarks([]);
    setLessonResult(null);
    setExamResult(null);
    setError('');
    setStage('play');
  };

  const onDone = async (answer: string) => {
    const next = [...answers, { key: items[index].id, answer }];
    setAnswers(next);
    if (index + 1 < items.length) {
      setIndex(index + 1);
      return;
    }
    await finish(next);
  };

  const finish = async (next: { key: string; answer: string }[]) => {
    setAnswers(next);
    try {
      if (exam) {
        setExamResult(await learnApi.submitExam(next.map((a) => ({ ref: a.key, answer: a.answer }))));
      } else {
        setLessonResult(await learnApi.finishLesson(code, next.map((a) => ({ itemId: a.key, answer: a.answer }))));
      }
      setStage('done');
      requestProgressCheck();
    } catch (e) {
      setError(extractErrorMessage(e, "Natijani saqlab bo'lmadi"));
    }
  };

  if (stage === 'intro' && lesson) {
    const m = SKILL_META[lesson.skill];
    const theory = parseTheory(lesson.theory);
    // These lessons hold several texts: the first gives the lesson its name, as in the list.
    const bundle = lesson.skill === 'READING' || lesson.skill === 'LISTENING';
    const text = lessonText(lesson);
    return (
      <View style={flex}>
        <CourseStatusBar style="dark" />
        <ScrollView contentContainerStyle={styles.page} bounces={false} overScrollMode="never">
          <View style={[styles.cover, { backgroundColor: SKILL_FILL[lesson.skill] }]}>
            <View style={styles.introHead}>
              <Ionicons name={SKILL_ICON[lesson.skill]} size={20} color={INK} />
              <Text style={styles.introSkill}>
                {bundle ? lesson.title : m.label}, {lesson.level} daraja
              </Text>
            </View>
            <Text style={styles.h1}>{bundle ? text.title : lesson.topic}</Text>
            {bundle && text.sub ? <Text style={styles.coverText}>Yana: {text.sub}</Text> : null}
          </View>
          {theory ? <TheoryView data={theory} /> : lesson.intro ? <Text style={styles.body}>{lesson.intro}</Text> : null}
          <Context passage={lesson.passage} audioText={lesson.audioText} />
          <View style={[courseStyles.surface, styles.facts]}>
            <Fact icon="list" text={`${lesson.items.length} ta mashq`} />
            <Fact icon="flag" text={`${PASS_MARK}% va undan yuqori natija darsni o'zlashtiradi`} />
          </View>
        </ScrollView>
        <View style={styles.footer}>
          <Button title={theory ? 'Mavzuni tushundim — savollarni boshlash' : 'Boshlash'} onPress={() => setStage('play')} />
        </View>
      </View>
    );
  }

  if (stage === 'done' && (lessonResult || examResult)) {
    if (examResult) {
      return (
        <View style={flex}>
          <ScrollView contentContainerStyle={styles.page}>
            <ResultHead ok={examResult.passed} title={examResult.passed ? 'Imtihon topshirildi!' : 'Imtihon topshirilmadi'} percent={examResult.percent} sub={`+${examResult.xpGained} XP`} />
            {examResult.newLevel ? (
              <View style={styles.newLevel}>
                <Ionicons name="ribbon" size={20} color={colors.greenText} />
                <Text style={styles.newLevelText}>Yangi daraja: {examResult.newLevel}</Text>
              </View>
            ) : null}
            <View style={courseStyles.surface}>
              {examResult.skills.map((s, i) => (
                <View key={s.skill} style={[styles.skillRow, i < examResult.skills.length - 1 && courseStyles.rowDivider]}>
                  <IconBadge name={SKILL_ICON[s.skill]} tone={SKILL_META[s.skill].tone} size={36} />
                  <View style={{ flex: 1, gap: 6 }}>
                    <View style={styles.skillTop}>
                      <Text style={styles.skillName}>{SKILL_META[s.skill].label}</Text>
                      <Text style={styles.skillNum}>
                        {s.correct}/{s.total} · {s.percent}%
                      </Text>
                    </View>
                    <Bar pct={s.percent} tone={SKILL_META[s.skill].tone} mark={PASS_MARK} />
                  </View>
                </View>
              ))}
            </View>
          </ScrollView>
          <View style={styles.footer}>
            <Button title="Kursga qaytish" onPress={() => navigation.popToTop()} />
          </View>
        </View>
      );
    }
    const r = lessonResult!;
    const wrong = r.results.filter((x) => !x.correct);
    return (
      <View style={flex}>
        <ScrollView contentContainerStyle={styles.page}>
          <ResultHead
            ok={r.passed}
            title={r.passed ? "Dars o'zlashtirildi!" : "Yana bir bor urinib ko'ring"}
            percent={r.score}
            sub={`${r.total} ta mashqdan ${r.correct} tasi to'g'ri · +${r.xpGained} XP`}
          />
          {wrong.length > 0 && (
            <View style={{ gap: 10 }}>
              <Text style={styles.h2}>Xatolar ustida ishlang</Text>
              {wrong.map((w) => {
                const it = lesson?.items.find((i) => i.id === w.itemId);
                const mine = lesson?.skill === 'WRITING' ? given.get(w.itemId) : undefined;
                return (
                  <View key={w.itemId} style={[courseStyles.surface, styles.reviewRow]}>
                    <Text style={styles.reviewPrompt}>{lesson?.skill === 'WRITING' && it ? sourceOf(it.prompt) : it?.prompt}</Text>
                    {mine && mine !== '-' ? (
                      <View style={styles.reviewAnswer}>
                        <Ionicons name="close-circle" size={18} color={colors.danger} />
                        <Text style={styles.mine}>{mine}</Text>
                      </View>
                    ) : null}
                    <View style={styles.reviewAnswer}>
                      <Ionicons name="checkmark-circle" size={18} color={colors.secondary} />
                      <Text style={styles.answer}>{w.answer}</Text>
                    </View>
                    {w.explain ? <Text style={styles.meta}>{w.explain}</Text> : null}
                  </View>
                );
              })}
            </View>
          )}
        </ScrollView>
        <View style={styles.footer}>
          <Button title="Darslarga qaytish" onPress={() => navigation.goBack()} />
          <Button title="Qayta bajarish" variant="outline" onPress={restart} />
        </View>
      </View>
    );
  }

  if (pages && lesson) {
    return (
      <View style={flex}>
        {error ? <Text style={[styles.error, { paddingHorizontal: 20, paddingTop: 10 }]}>{error}</Text> : null}
        {reading ? (
          <ReadingPages key={round} code={code} groups={pages} titles={textTitles(lesson.topic, pages.length)} onFinish={finish} onTitle={setPageTitle} />
        ) : (
          <PageGroupView key={round} code={code} groups={pages} onFinish={finish} />
        )}
      </View>
    );
  }

  const item = items[index];
  if (writing) {
    return (
      <View style={flex}>
        <WritingView
          key={item.id}
          item={item}
          index={index}
          total={items.length}
          marks={marks}
          last={index + 1 === items.length}
          check={(answer) => learnApi.checkAnswer(code, item.id, answer)}
          onChecked={(ok) => setMarks((p) => { const n = [...p]; n[index] = ok; return n; })}
          onDone={onDone}
        />
        {error ? <Text style={[styles.error, { padding: 12 }]}>{error}</Text> : null}
      </View>
    );
  }
  return (
    <View style={flex}>
      <View style={styles.topBar}>
        <Steps total={items.length} index={index} marks={marks} style={{ flex: 1 }} />
        <Text style={styles.counter}>
          {index + 1} / {items.length}
        </Text>
      </View>
      {error ? <Text style={[styles.error, { paddingHorizontal: 20 }]}>{error}</Text> : null}
      <ExerciseView
        key={item.id}
        item={item}
        last={index + 1 === items.length}
        instant={exam ? undefined : (answer) => learnApi.checkAnswer(code, item.id, answer)}
        onDone={onDone}
        onChecked={(ok) => setMarks((p) => { const n = [...p]; n[index] = ok; return n; })}
      />
    </View>
  );
}

function Fact({ icon, text }: { icon: keyof typeof Ionicons.glyphMap; text: string }) {
  return (
    <View style={styles.fact}>
      <Ionicons name={icon} size={18} color={colors.textMuted} />
      <Text style={styles.factText}>{text}</Text>
    </View>
  );
}

function ResultHead({ ok, title, percent, sub }: { ok: boolean; title: string; percent: number; sub: string }) {
  const climbed = percent / 20;
  return (
    <View style={styles.resultHead}>
      <View style={styles.resultText}>
        <Text style={styles.score}>{percent}%</Text>
        <Text style={styles.resultTitle}>{title}</Text>
        <Text style={styles.resultSub}>{sub}</Text>
        {ok ? null : <Text style={styles.resultSub}>O'tish chegarasi {PASS_MARK}%</Text>}
      </View>
      <Stairs parts={[0, 1, 2, 3, 4].map((i) => Math.max(0, Math.min(1, climbed - i)))} height={110} />
    </View>
  );
}

const styles = themed(() =>
  StyleSheet.create({
    flex: { flex: 1, backgroundColor: colors.background },
    center: { flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.background, padding: 20 },
    page: { padding: 20, gap: 16, flexGrow: 1 },
    footer: { padding: 20, paddingTop: 12, gap: 10, backgroundColor: colors.background, borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: colors.border },
    error: { color: colors.danger, textAlign: 'center' },
    cover: { marginHorizontal: -20, marginTop: -20, paddingHorizontal: 20, paddingTop: 6, paddingBottom: 24, gap: 8, borderBottomLeftRadius: 28, borderBottomRightRadius: 28 },
    coverText: { color: INK, fontSize: 15.5, lineHeight: 22 },
    introHead: { flexDirection: 'row', alignItems: 'center', gap: 8 },
    introSkill: { color: INK, fontWeight: '700', fontSize: 15 },
    h1: { color: INK, fontSize: 30, fontWeight: '800', letterSpacing: -0.7, lineHeight: 36 },
    h2: { color: colors.text, fontSize: 18, fontWeight: '800' },
    body: { color: colors.text, fontSize: 16, lineHeight: 24 },
    meta: { color: colors.textMuted, fontSize: 14, lineHeight: 20 },
    facts: { padding: 16, gap: 12 },
    fact: { flexDirection: 'row', alignItems: 'center', gap: 12 },
    factText: { color: colors.text, fontSize: 15, flex: 1, lineHeight: 21 },
    topBar: { flexDirection: 'row', alignItems: 'center', gap: 14, paddingHorizontal: 20, paddingTop: 14, paddingBottom: 4 },
    counter: { color: colors.textMuted, fontWeight: '700', fontSize: 14, fontVariant: ['tabular-nums'] },
    resultHead: { borderRadius: 26, overflow: 'hidden', backgroundColor: INDIGO },
    resultText: { padding: 22, paddingBottom: 6, gap: 4 },
    resultTitle: { color: '#fff', fontSize: 22, lineHeight: 28, fontWeight: '800', letterSpacing: -0.4 },
    resultSub: { color: 'rgba(255,255,255,0.88)', fontSize: 14.5, lineHeight: 20 },
    score: { color: '#fff', fontSize: 64, lineHeight: 72, fontWeight: '800', letterSpacing: -2.5 },
    newLevel: { flexDirection: 'row', alignItems: 'center', gap: 10, justifyContent: 'center', backgroundColor: colors.greenBg, borderRadius: 14, padding: 14 },
    newLevelText: { color: colors.greenText, fontWeight: '800', fontSize: 16 },
    skillRow: { flexDirection: 'row', alignItems: 'center', gap: 12, padding: 14 },
    skillTop: { flexDirection: 'row', justifyContent: 'space-between' },
    skillName: { color: colors.text, fontWeight: '700', fontSize: 15 },
    skillNum: { color: colors.textMuted, fontSize: 13, fontVariant: ['tabular-nums'] },
    reviewRow: { padding: 14, gap: 8 },
    reviewPrompt: { color: colors.text, fontSize: 15, lineHeight: 22 },
    reviewAnswer: { flexDirection: 'row', alignItems: 'center', gap: 8 },
    mine: { color: colors.textMuted, fontSize: 15, flex: 1, textDecorationLine: 'line-through' },
    answer: { color: colors.greenText, fontWeight: '700', fontSize: 15, flex: 1 },
  }),
);
