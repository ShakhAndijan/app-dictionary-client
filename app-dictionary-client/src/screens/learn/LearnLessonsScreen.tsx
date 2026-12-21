import React, { useCallback, useMemo, useState } from 'react';
import { ActivityIndicator, FlatList, Pressable, StyleSheet, Text, View } from 'react-native';
import { useFocusEffect, useIsFocused } from '@react-navigation/native';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Button from '../../components/Button';
import { colors, themed } from '../../theme/colors';
import * as learnApi from '../../api/learnApi';
import { LessonSummary, SKILL_META } from '../../api/learnApi';
import { extractErrorMessage } from '../../utils/errors';
import { LearnStackParamList } from '../../navigation/types';
import SkillArt from './SkillArt';
import { CourseStatusBar, INK, LIME, NextCard, SKILL_FILL, SKILL_ICON, Tap, courseStyles, lessonText } from './learnUi';

type Props = NativeStackScreenProps<LearnStackParamList, 'LearnLessons'>;

/** One row: a lesson, or a grammar topic with its few exercises ("To be · test", "To be · to'ldirish"). */
interface Group {
  key: string;
  title: string;
  sub: string;
  lessons: { lesson: LessonSummary; part: string }[];
}

function groupsOf(lessons: LessonSummary[]): Group[] {
  const groups: Group[] = [];
  for (const lesson of lessons) {
    const cut = lesson.skill === 'GRAMMAR' ? lesson.title.lastIndexOf(' · ') : -1;
    if (cut > 0) {
      const title = lesson.title.slice(0, cut);
      const part = lesson.title.slice(cut + 3);
      const last = groups[groups.length - 1];
      if (last?.title === title) last.lessons.push({ lesson, part });
      else groups.push({ key: lesson.code, title, sub: '', lessons: [{ lesson, part }] });
    } else {
      groups.push({ key: lesson.code, ...lessonText(lesson), lessons: [{ lesson, part: '' }] });
    }
  }
  return groups;
}

export default function LearnLessonsScreen({ route, navigation }: Props) {
  const { skill } = route.params;
  const { top } = useSafeAreaInsets();
  const focused = useIsFocused();
  const [lessons, setLessons] = useState<LessonSummary[] | null>(null);
  const [error, setError] = useState('');

  const load = useCallback(() => {
    learnApi
      .getLessons(skill)
      .then((l) => {
        setLessons([...l].sort((a, b) => a.unit - b.unit));
        setError('');
      })
      .catch((e) => setError(extractErrorMessage(e, "Darslarni yuklab bo'lmadi")));
  }, [skill]);
  useFocusEffect(load);

  const groups = useMemo(() => groupsOf(lessons ?? []), [lessons]);
  const next = lessons?.find((l) => !l.passed);
  const passed = lessons?.filter((l) => l.passed).length ?? 0;
  const total = lessons?.length ?? 0;
  const play = (code: string) => navigation.navigate('LearnPlay', { mode: 'lesson', code });

  const header = (
    <>
      <View style={[styles.hero, { paddingTop: top + 6, backgroundColor: SKILL_FILL[skill] }]}>
        <Pressable
          style={({ pressed }) => [styles.back, pressed && { opacity: 0.5 }]}
          onPress={() => navigation.goBack()}
          hitSlop={8}
          accessibilityRole="button"
          accessibilityLabel="Orqaga"
        >
          <Ionicons name="arrow-back" size={26} color={INK} />
        </Pressable>
        <View style={styles.heroRow}>
          <View style={{ flex: 1 }}>
            <Text style={styles.title} accessibilityRole="header" numberOfLines={1} adjustsFontSizeToFit>
              {SKILL_META[skill].label}
            </Text>
            {total ? (
              <Text style={styles.count}>
                {passed}/{total} dars o'tildi
              </Text>
            ) : null}
          </View>
          <View style={styles.art} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
            <SkillArt skill={skill} />
          </View>
        </View>
        <View style={styles.track}>
          <View style={[styles.fill, { width: `${total ? (passed / total) * 100 : 0}%` }]} />
        </View>
      </View>

      {lessons ? (
        <View style={styles.nextWrap}>
          {next ? (
            <NextCard
              icon={SKILL_ICON[skill]}
              label={passed ? 'Davom etish' : 'Birinchi dars'}
              title={lessonText(next).title.replace(' · ', ': ')}
              onPress={() => play(next.code)}
            />
          ) : total ? (
            <Text style={styles.finished}>Hamma darslar o'tildi. Istalganini qayta bajarishingiz mumkin.</Text>
          ) : null}
          {error ? <Text style={styles.error}>{error}</Text> : null}
        </View>
      ) : (
        <View style={styles.wait}>
          {error ? (
            <>
              <Text style={styles.error}>{error}</Text>
              <Button title="Qayta urinish" onPress={load} style={{ paddingHorizontal: 28 }} />
            </>
          ) : (
            <ActivityIndicator color={colors.primary} />
          )}
        </View>
      )}
    </>
  );

  return (
    <View style={styles.page}>
      {focused ? <CourseStatusBar style="dark" /> : null}
      <FlatList
        data={groups}
        keyExtractor={(g) => g.key}
        ListHeaderComponent={header}
        contentContainerStyle={{ paddingBottom: 32 }}
        renderItem={({ item, index }) => <Row group={item} number={index + 1} nextCode={next?.code} fill={SKILL_FILL[skill]} onPlay={play} />}
      />
    </View>
  );
}

function Row({ group, number, nextCode, fill, onPlay }: { group: Group; number: number; nextCode?: string; fill: string; onPlay: (code: string) => void }) {
  const done = group.lessons.every((x) => x.lesson.passed);
  const here = group.lessons.some((x) => x.lesson.code === nextCode);
  const step = (
    <View style={[styles.step, done && { backgroundColor: LIME, borderColor: LIME }, here && { backgroundColor: fill, borderColor: fill }]}>
      {done ? <Ionicons name="checkmark" size={22} color={INK} /> : <Text style={[styles.stepNum, here && { color: INK }]}>{number}</Text>}
    </View>
  );

  if (group.lessons.length === 1 && !group.lessons[0].part) {
    const { code, bestScore } = group.lessons[0].lesson;
    return (
      <Tap
        style={[courseStyles.surface, styles.row]}
        onPress={() => onPlay(code)}
        accessibilityLabel={`${number}. ${group.title}${done ? ". O'tilgan" : ''}${bestScore !== null ? `, ${bestScore}%` : ''}`}
      >
        {step}
        <View style={{ flex: 1 }}>
          <Text style={styles.rowTitle} numberOfLines={2}>
            {group.title}
          </Text>
          {group.sub ? (
            <Text style={styles.rowSub} numberOfLines={1}>
              {group.sub}
            </Text>
          ) : null}
        </View>
        {bestScore !== null ? <Text style={styles.score}>{bestScore}%</Text> : null}
      </Tap>
    );
  }

  return (
    <View style={[courseStyles.surface, styles.row, { alignItems: 'flex-start' }]}>
      {step}
      <View style={{ flex: 1, gap: 10 }}>
        <Text style={[styles.rowTitle, { marginTop: 11 }]}>{group.title}</Text>
        <View style={styles.parts}>
          {group.lessons.map(({ lesson, part }) => {
            const on = lesson.code === nextCode;
            return (
              <Tap
                key={lesson.code}
                style={[styles.part, on && { backgroundColor: fill, borderColor: fill }]}
                onPress={() => onPlay(lesson.code)}
                accessibilityLabel={`${group.title}, ${part}${lesson.passed ? ". O'tilgan" : ''}`}
              >
                {lesson.passed ? <Ionicons name="checkmark-circle" size={17} color={colors.secondary} /> : null}
                <Text style={[styles.partText, on && { color: INK }]}>{part}</Text>
              </Tap>
            );
          })}
        </View>
      </View>
    </View>
  );
}

const styles = themed(() =>
  StyleSheet.create({
    page: { flex: 1, backgroundColor: colors.background },
    hero: { paddingHorizontal: 20, paddingBottom: 22, borderBottomLeftRadius: 28, borderBottomRightRadius: 28 },
    back: { width: 44, height: 44, marginLeft: -8, alignItems: 'center', justifyContent: 'center' },
    heroRow: { flexDirection: 'row', alignItems: 'center', gap: 16, marginTop: 4 },
    title: { color: INK, fontSize: 34, fontWeight: '900', letterSpacing: -1.2 },
    count: { color: INK, fontSize: 15, fontWeight: '600', marginTop: 2, fontVariant: ['tabular-nums'] },
    art: { width: 146, height: 84, overflow: 'hidden' },
    track: { height: 8, borderRadius: 4, backgroundColor: 'rgba(22,19,58,0.16)', marginTop: 18, overflow: 'hidden' },
    fill: { height: 8, borderRadius: 4, backgroundColor: INK },
    nextWrap: { paddingHorizontal: 20, paddingTop: 18, paddingBottom: 14 },
    wait: { alignItems: 'center', paddingTop: 80, paddingHorizontal: 24 },
    finished: { color: colors.text, fontSize: 15.5, lineHeight: 22 },
    error: { color: colors.danger, marginVertical: 12, textAlign: 'center' },
    row: { flexDirection: 'row', alignItems: 'center', gap: 14, padding: 12, marginHorizontal: 20, marginBottom: 10, minHeight: 72 },
    step: { width: 46, height: 46, borderRadius: 14, borderWidth: 1.5, borderColor: colors.border, alignItems: 'center', justifyContent: 'center' },
    stepNum: { color: colors.textMuted, fontSize: 17, fontWeight: '800', fontVariant: ['tabular-nums'] },
    rowTitle: { color: colors.text, fontSize: 16.5, lineHeight: 22, fontWeight: '700' },
    rowSub: { color: colors.textMuted, fontSize: 13.5, marginTop: 1 },
    score: { color: colors.text, fontSize: 15, fontWeight: '800', fontVariant: ['tabular-nums'] },
    parts: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
    part: { flexDirection: 'row', alignItems: 'center', gap: 6, minHeight: 42, paddingHorizontal: 13, borderRadius: 13, borderWidth: 1.5, borderColor: colors.border },
    partText: { color: colors.text, fontSize: 14.5, fontWeight: '700' },
  }),
);
