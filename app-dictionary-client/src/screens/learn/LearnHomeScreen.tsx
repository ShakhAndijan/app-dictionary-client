import React, { useCallback, useState } from 'react';
import { ActivityIndicator, Modal, Pressable, RefreshControl, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useFocusEffect, useIsFocused, useNavigation } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Button from '../../components/Button';
import { colors, themed } from '../../theme/colors';
import * as learnApi from '../../api/learnApi';
import { Goal, Overview, SKILL_META, SKILL_ORDER, Skill } from '../../api/learnApi';
import { extractErrorMessage } from '../../utils/errors';
import { LearnStackParamList } from '../../navigation/types';
import { useAuth } from '../../context/AuthContext';
import SkillArt from './SkillArt';
import { CourseStatusBar, INDIGO, INK, LIME, NextCard, SKILL_FILL, SKILL_ICON, Stairs, Tap, courseStyles, lessonText } from './learnUi';

const LEVEL_INFO: Record<string, { title: string; sub: string }> = {
  A1: { title: "Boshlang'ich", sub: "Oddiy so'z va gaplar, o'zingiz haqingizda gapirish" },
  A2: { title: 'Elementar', sub: 'Kundalik mavzular, oddiy suhbatlar' },
  B1: { title: "O'rta", sub: "Fikr bildirish, sayohat va ish bo'yicha suhbat" },
  B2: { title: "O'rta-yuqori", sub: 'Murakkab matnlarni tushunish va erkin gapirish' },
  C1: { title: "Ilg'or", sub: 'Deyarli ona tili darajasida erkin muloqot' },
};

export default function LearnHomeScreen() {
  const nav = useNavigation<NativeStackNavigationProp<LearnStackParamList>>();
  const { top } = useSafeAreaInsets();
  const focused = useIsFocused();
  const { user } = useAuth();
  const [data, setData] = useState<Overview | null>(null);
  const [error, setError] = useState('');
  const [picking, setPicking] = useState(false);
  const [refreshing, setRefreshing] = useState(false);

  const load = useCallback(async () => {
    try {
      setData(await learnApi.getOverview());
      setError('');
    } catch (e) {
      setError(extractErrorMessage(e, "Kursni yuklab bo'lmadi"));
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      load();
    }, [load]),
  );

  const refresh = async () => {
    setRefreshing(true);
    await load();
    setRefreshing(false);
  };

  const choose = async (level: string) => {
    try {
      setData(await learnApi.setLevel(level));
      setPicking(false);
      setError('');
    } catch (e) {
      setError(extractErrorMessage(e, "Darajani saqlab bo'lmadi"));
    }
  };

  if (!data) {
    return (
      <View style={[styles.page, styles.wait]}>
        {error ? (
          <>
            <Text style={styles.error}>{error}</Text>
            <Button title="Qayta urinish" onPress={load} style={{ paddingHorizontal: 28 }} />
          </>
        ) : (
          <ActivityIndicator color={colors.primary} />
        )}
      </View>
    );
  }

  const bar = focused ? <CourseStatusBar style="light" /> : null;

  if (!data.level) {
    return (
      <View style={styles.page}>
        {bar}
        <ScrollView contentContainerStyle={{ paddingBottom: 32 }}>
          <View style={[styles.hero, { paddingTop: top + 16 }]}>
            <Text style={styles.firstTitle}>Qaysi zinadan boshlaysiz?</Text>
            <Text style={styles.firstText}>Bilmasangiz, A1 dan boshlang. Daraja imtihonini topshirib, keyingisiga ko'tarilasiz.</Text>
            <View style={{ marginTop: 24 }}>
              <Stairs parts={data.levels.map(() => 0)} labels={data.levels} height={110} />
            </View>
          </View>
          <View style={styles.body}>
            <Levels levels={data.levels} current={null} onChoose={choose} />
            {error ? <Text style={styles.error}>{error}</Text> : null}
          </View>
        </ScrollView>
      </View>
    );
  }

  // A first lesson should already show on the step, so it never starts thinner than a line.
  const climbed = data.progress.passed ? Math.max(0.06, data.progress.percent / 100) : 0;
  const at = data.levels.indexOf(data.level);
  // Where to continue: the first lesson of the first goal that is not finished yet.
  const open = data.goals.find((g) => g.done < g.target && g.suggested[0]) ?? data.goals.find((g) => g.suggested[0]);
  const next = open?.suggested[0];
  const goals = data.goals.filter((g) => g.target > 0);
  const goalsDone = goals.filter((g) => g.done >= g.target).length;
  const upper = data.levels[at + 1];

  return (
    <View style={styles.page}>
      {bar}
      <ScrollView
        contentContainerStyle={{ paddingBottom: 32 }}
        refreshControl={<RefreshControl refreshing={refreshing} progressViewOffset={top} onRefresh={refresh} tintColor={colors.primary} colors={[INDIGO]} />}
      >
        <View style={[styles.hero, { paddingTop: top + 10 }]}>
          <View style={styles.head}>
            <Text style={styles.title} accessibilityRole="header">
              Ingliz tili
            </Text>
            <Pressable
              style={({ pressed }) => [styles.iconBtn, pressed && { opacity: 0.7 }]}
              onPress={() => nav.navigate('LearnStats')}
              hitSlop={6}
              accessibilityRole="button"
              accessibilityLabel="Statistika"
            >
              <Ionicons name="stats-chart" size={20} color="#fff" />
            </Pressable>
          </View>

          <Pressable
            onPress={() => setPicking(true)}
            accessibilityRole="button"
            accessibilityLabel={`Daraja ${data.level}, ${data.progress.percent}% o'tildi. Darajani almashtirish`}
          >
            <View style={styles.levelText}>
              <Text style={styles.level}>{data.level}</Text>
              <View style={styles.levelRow}>
                <Text style={styles.levelName}>{LEVEL_INFO[data.level]?.title}</Text>
                <Ionicons name="chevron-down" size={18} color="#fff" />
              </View>
              <Text style={styles.levelSub}>
                {data.progress.passed}/{data.progress.total} dars o'tildi
              </Text>
            </View>
            {/* The text stands over the low steps, so the two share some height. */}
            <View style={styles.stairs}>
              <Stairs parts={data.levels.map((_, i) => (i < at ? 1 : i > at ? 0 : climbed))} labels={data.levels} current={at} height={150} />
            </View>
          </Pressable>
        </View>

        <View style={styles.body}>
          {next && open ? (
            <View style={{ marginBottom: 26 }}>
              <NextCard
                icon={SKILL_ICON[open.skill]}
                label={`Navbatdagi dars, ${SKILL_META[open.skill].label.toLowerCase()}`}
                title={lessonText(next).title}
                onPress={() => nav.navigate('LearnPlay', { mode: 'lesson', code: next.code })}
              />
            </View>
          ) : null}

          <View style={styles.sectionRow}>
            <Text style={styles.section} accessibilityRole="header">
              Ko'nikmalar
            </Text>
            {goals.length ? (
              <Text style={styles.today}>{goalsDone === goals.length ? 'Bugungi maqsad bajarildi' : `Bugun ${goalsDone}/${goals.length} maqsad`}</Text>
            ) : null}
          </View>

          <View style={styles.grid}>
            {SKILL_ORDER.map((s) => {
              const stat = data.skills.find((x) => x.skill === s);
              return (
                <SkillTile
                  key={s}
                  skill={s}
                  total={stat?.lessonsTotal ?? 0}
                  passed={stat?.lessonsPassed ?? 0}
                  goal={data.goals.find((x) => x.skill === s)}
                  onPress={() => nav.navigate('LearnLessons', { skill: s })}
                />
              );
            })}
          </View>

          <Tap
            disabled={!data.examUnlocked}
            accessibilityState={{ disabled: !data.examUnlocked }}
            style={[courseStyles.surface, styles.exam]}
            onPress={() => nav.navigate('LearnPlay', { mode: 'exam' })}
          >
            <View style={styles.examSteps}>
              <View style={[styles.examStep, { height: 24 }, data.examUnlocked && { backgroundColor: LIME }]} />
              <View style={[styles.examStep, { height: 44, backgroundColor: data.examUnlocked ? INDIGO : colors.border }]}>
                <Ionicons name={data.examUnlocked ? 'flag' : 'lock-closed'} size={15} color={data.examUnlocked ? '#fff' : colors.textMuted} />
              </View>
            </View>
            <View style={{ flex: 1 }}>
              <Text style={styles.examTitle}>{upper ? `${data.level} dan ${upper} ga o'tish imtihoni` : `${data.level} daraja imtihoni`}</Text>
              <Text style={styles.examSub}>
                {data.lastExam
                  ? `Oxirgi natija ${data.lastExam.percent}%, ${data.lastExam.passed ? 'topshirildi' : 'topshirilmadi'}`
                  : data.examUnlocked
                    ? 'Tayyorsiz, boshlashingiz mumkin'
                    : "Barcha darslarni o'tgach ochiladi"}
              </Text>
            </View>
            {data.examUnlocked ? <Ionicons name="chevron-forward" size={20} color={colors.textMuted} /> : null}
          </Tap>

          {user?.modules?.includes('ielts') ? <Text style={styles.ielts}>IELTS tayyorgarligi tez orada shu yerda ochiladi.</Text> : null}
          {error ? <Text style={styles.error}>{error}</Text> : null}
        </View>
      </ScrollView>

      <LevelSheet open={picking} levels={data.levels} current={data.level} error={error} onChoose={choose} onClose={() => setPicking(false)} />
    </View>
  );
}

function SkillTile({ skill, total, passed, goal, onPress }: { skill: Skill; total: number; passed: number; goal?: Goal; onPress: () => void }) {
  const met = !!goal && goal.target > 0 && goal.done >= goal.target;
  const label = SKILL_META[skill].label;
  return (
    <View style={styles.cell}>
      <Tap
        disabled={total === 0}
        accessibilityLabel={`${label}. ${total ? `${total} darsdan ${passed} tasi o'tildi` : 'Tez orada'}${met ? '. Bugungi maqsad bajarildi' : ''}`}
        style={[styles.tile, { backgroundColor: SKILL_FILL[skill] }, total === 0 && { opacity: 0.55 }]}
        onPress={onPress}
      >
        <View style={styles.art} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
          <SkillArt skill={skill} />
        </View>
        <View style={styles.tileRow}>
          <Text style={styles.tileName} numberOfLines={1} adjustsFontSizeToFit>
            {label}
          </Text>
          {met ? <Ionicons name="checkmark-circle" size={20} color={INK} /> : null}
        </View>
        <Text style={styles.tileCount}>{total ? `${passed}/${total} dars` : 'Tez orada'}</Text>
        <View style={styles.tileTrack}>
          <View style={[styles.tileFill, { width: `${total ? (passed / total) * 100 : 0}%` }]} />
        </View>
      </Tap>
    </View>
  );
}

function Levels({ levels, current, onChoose }: { levels: string[]; current: string | null; onChoose: (level: string) => void }) {
  return (
    <View style={{ gap: 10 }}>
      {levels.map((l) => {
        const on = l === current;
        return (
          <Tap key={l} accessibilityState={{ selected: on }} style={[styles.pick, on && styles.pickOn]} onPress={() => onChoose(l)}>
            <Text style={[styles.pickCode, on && { color: INK }]}>{l}</Text>
            <View style={{ flex: 1 }}>
              <Text style={[styles.pickName, on && { color: INK }]}>{LEVEL_INFO[l]?.title ?? ''}</Text>
              <Text style={[styles.pickSub, on && { color: INK }]}>{LEVEL_INFO[l]?.sub ?? ''}</Text>
            </View>
            {on ? <Ionicons name="checkmark" size={22} color={INK} /> : null}
          </Tap>
        );
      })}
    </View>
  );
}

interface SheetProps {
  open: boolean;
  levels: string[];
  current: string;
  error: string;
  onChoose: (level: string) => void;
  onClose: () => void;
}

function LevelSheet({ open, levels, current, error, onChoose, onClose }: SheetProps) {
  const { bottom } = useSafeAreaInsets();
  return (
    <Modal visible={open} transparent animationType="fade" statusBarTranslucent navigationBarTranslucent onRequestClose={onClose}>
      <Pressable style={styles.backdrop} onPress={onClose} accessibilityLabel="Yopish" />
      <View style={[styles.sheet, { paddingBottom: bottom + 20 }]}>
        <View style={styles.sheetHead}>
          <Text style={styles.sheetTitle}>Darajani tanlang</Text>
          <Pressable onPress={onClose} hitSlop={12} accessibilityRole="button" accessibilityLabel="Yopish">
            <Ionicons name="close" size={26} color={colors.text} />
          </Pressable>
        </View>
        <ScrollView bounces={false}>
          <Levels levels={levels} current={current} onChoose={(l) => (l === current ? onClose() : onChoose(l))} />
          {error ? <Text style={styles.error}>{error}</Text> : null}
        </ScrollView>
      </View>
    </Modal>
  );
}

const styles = themed(() =>
  StyleSheet.create({
    page: { flex: 1, backgroundColor: colors.background },
    wait: { alignItems: 'center', justifyContent: 'center', padding: 24 },
    hero: { backgroundColor: INDIGO },
    head: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 20 },
    title: { color: '#fff', fontSize: 22, fontWeight: '800', letterSpacing: -0.4 },
    iconBtn: { width: 44, height: 44, borderRadius: 14, backgroundColor: 'rgba(255,255,255,0.16)', alignItems: 'center', justifyContent: 'center' },
    levelText: { paddingLeft: 20, maxWidth: '62%', marginTop: 8, zIndex: 1 },
    level: { color: '#fff', fontSize: 84, lineHeight: 90, fontWeight: '900', letterSpacing: -4 },
    levelRow: { flexDirection: 'row', alignItems: 'center', gap: 5 },
    levelName: { color: '#fff', fontSize: 18, fontWeight: '800' },
    levelSub: { color: 'rgba(255,255,255,0.88)', fontSize: 14, marginTop: 2 },
    stairs: { marginTop: -58 },
    firstTitle: { color: '#fff', fontSize: 34, lineHeight: 39, fontWeight: '900', letterSpacing: -1, paddingHorizontal: 20 },
    firstText: { color: 'rgba(255,255,255,0.9)', fontSize: 16, lineHeight: 23, paddingHorizontal: 20, marginTop: 10 },
    body: { paddingHorizontal: 20, paddingTop: 20 },
    sectionRow: { flexDirection: 'row', alignItems: 'baseline', justifyContent: 'space-between', gap: 12, marginBottom: 12 },
    section: { color: colors.text, fontSize: 21, fontWeight: '800', letterSpacing: -0.4 },
    today: { color: colors.textMuted, fontSize: 14, fontWeight: '600' },
    grid: { flexDirection: 'row', flexWrap: 'wrap', margin: -6 },
    cell: { width: '50%', padding: 6 },
    tile: { borderRadius: 24, padding: 16, overflow: 'hidden' },
    art: { height: 84, marginBottom: 14, overflow: 'hidden' },
    tileRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 6 },
    tileName: { color: INK, fontSize: 19, fontWeight: '800', letterSpacing: -0.4, flexShrink: 1 },
    tileCount: { color: INK, fontSize: 13.5, fontWeight: '600', marginTop: 1, fontVariant: ['tabular-nums'] },
    tileTrack: { height: 6, borderRadius: 3, backgroundColor: 'rgba(22,19,58,0.16)', marginTop: 10, overflow: 'hidden' },
    tileFill: { height: 6, borderRadius: 3, backgroundColor: INK },
    exam: { flexDirection: 'row', alignItems: 'center', gap: 16, padding: 16, marginTop: 18 },
    examSteps: { flexDirection: 'row', alignItems: 'flex-end' },
    examStep: { width: 24, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.border },
    examTitle: { color: colors.text, fontSize: 16, fontWeight: '800' },
    examSub: { color: colors.textMuted, fontSize: 13.5, marginTop: 2 },
    ielts: { color: colors.textMuted, fontSize: 14, marginTop: 16 },
    error: { color: colors.danger, marginVertical: 12, textAlign: 'center' },
    backdrop: { position: 'absolute', top: 0, right: 0, bottom: 0, left: 0, backgroundColor: 'rgba(8,8,24,0.6)' },
    sheet: { marginTop: 'auto', maxHeight: '86%', backgroundColor: colors.background, borderTopLeftRadius: 28, borderTopRightRadius: 28, paddingHorizontal: 20, paddingTop: 20 },
    sheetHead: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 14 },
    sheetTitle: { color: colors.text, fontSize: 22, fontWeight: '800', letterSpacing: -0.4 },
    pick: { flexDirection: 'row', alignItems: 'center', gap: 14, minHeight: 72, backgroundColor: colors.surface, borderRadius: 20, paddingVertical: 12, paddingHorizontal: 16, borderWidth: 1, borderColor: colors.border },
    pickOn: { backgroundColor: LIME, borderColor: LIME },
    pickCode: { color: colors.text, fontWeight: '900', fontSize: 28, letterSpacing: -1, width: 46 },
    pickName: { color: colors.text, fontSize: 16.5, fontWeight: '800' },
    pickSub: { color: colors.textMuted, fontSize: 13.5, lineHeight: 18, marginTop: 1 },
  }),
);
