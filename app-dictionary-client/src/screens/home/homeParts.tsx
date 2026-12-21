import React, { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { GoalProgress } from '../../api/goalsApi';
import { ActivityDay, ActivityReport } from '../../api/statsApi';
import { colors, themed } from '../../theme/colors';
import { Bar, IconBadge, IconName, SKILL_ICON, courseStyles } from '../learn/learnUi';

/** The logo's colours: the steps already taken are lime on indigo. */
const LIME = '#CDFF3F';
const INDIGO = '#4F46E5';
const INK = '#16133A';

export type AreaKey = 'words' | 'english' | 'dev';
const AREA: Record<AreaKey, { label: string; icon: IconName; tone: string }> = {
  words: { label: "So'zlar", icon: 'book', tone: '#F59E0B' },
  english: { label: 'Ingliz tili', icon: 'school', tone: '#6366F1' },
  dev: { label: 'Dasturlash', icon: 'code-slash', tone: '#0EA5E9' },
};
const DEV_LEVEL: Record<string, string> = { JUNIOR: 'Junior', MIDDLE: 'Middle', SENIOR: 'Senior' };

/** The daily goals the server knows, and the study module each belongs to. */
export const GOALS: Record<string, { label: string; icon: IconName; module: string }> = {
  words: { label: "So'zlar", icon: 'book', module: 'words' },
  'course.GRAMMAR': { label: 'Grammatika', icon: SKILL_ICON.GRAMMAR, module: 'course' },
  'course.READING': { label: "O'qish", icon: 'reader', module: 'course' },
  'course.LISTENING': { label: 'Tinglash', icon: SKILL_ICON.LISTENING, module: 'course' },
  'course.WRITING': { label: 'Yozish', icon: SKILL_ICON.WRITING, module: 'course' },
  'frontend.lessons': { label: 'Frontend darslari', icon: 'code-slash', module: 'frontend' },
  'frontend.labs': { label: 'Laboratoriya', icon: 'flask', module: 'frontend' },
};
export const part = (g: GoalProgress) => Math.min(1, g.done / g.target);

export interface Next {
  label: string;
  title: string;
  icon: IconName;
  go: () => void;
}

const STAIRS = 104;

interface Step {
  key: string;
  icon?: IconName;
  /** How much of the step is climbed, 0 to 1. */
  part: number;
}

/** One step per goal. A single goal is cut into five steps instead, so there is still something to climb. */
function stepsOf(goals: GoalProgress[]): Step[] {
  if (goals.length !== 1) return goals.map((g) => ({ key: g.key, icon: GOALS[g.key].icon, part: part(g) }));
  const climbed = part(goals[0]) * 5;
  return [0, 1, 2, 3, 4].map((i) => ({ key: String(i), part: Math.max(0, Math.min(1, climbed - i)) }));
}

/** Today's goals as a staircase; a step fills with lime as it is climbed. */
export function Today({ goals, next, onGoals }: { goals: GoalProgress[]; next: Next | null; onGoals: () => void }) {
  const done = goals.filter((g) => g.done >= g.target).length;
  const left = goals.find((g) => g.done < g.target);
  const steps = stepsOf(goals);
  const only = goals.length === 1 ? goals[0] : null;
  return (
    <View style={styles.today}>
      <Pressable
        onPress={onGoals}
        accessibilityRole="button"
        accessibilityLabel={
          goals.length
            ? `Bugun ${goals.length} qadamdan ${done} tasi bajarildi. ${goals.map((g) => `${GOALS[g.key].label}: ${g.done} / ${g.target}`).join(', ')}`
            : "Kunlik maqsad qo'yish"
        }
        style={({ pressed }) => [styles.todayTop, pressed && styles.pressed]}
      >
        <View style={styles.todayText}>
          <Text style={styles.todayLabel}>{goals.length ? 'Bugungi qadamlar' : 'Bugun'}</Text>
          {goals.length ? (
            <Text style={styles.todayNum}>
              {only ? only.done : done}
              <Text style={styles.todayOf}>/{only ? only.target : goals.length}</Text>
            </Text>
          ) : null}
          <Text style={styles.todaySub}>
            {!goals.length
              ? "Kunlik maqsad qo'ying va har kuni bir qadam bosing"
              : left
                ? only
                  ? `${GOALS[left.key].label}, kunlik maqsad`
                  : `${GOALS[left.key].label}: ${left.done}/${left.target}`
                : 'Hammasi bajarildi'}
          </Text>
        </View>
        {goals.length ? (
          <View style={styles.stairs}>
            {steps.map((g, i) => {
              const h = (STAIRS * (i + 1.4)) / (steps.length + 0.4);
              return (
                <View key={g.key} style={styles.stairCol}>
                  <View style={[styles.stair, { height: h }]}>
                    <View style={{ height: h * g.part, backgroundColor: LIME }} />
                  </View>
                  {g.icon ? <Ionicons name={g.icon} size={13} color={g.part >= 1 ? LIME : 'rgba(255,255,255,0.8)'} /> : null}
                </View>
              );
            })}
          </View>
        ) : (
          <Ionicons name="add-circle" size={36} color={LIME} />
        )}
      </Pressable>

      {next ? (
        <Pressable style={({ pressed }) => [styles.next, pressed && styles.pressed]} onPress={next.go} accessibilityRole="button">
          <Ionicons name={next.icon} size={22} color={INK} />
          <View style={{ flex: 1 }}>
            <Text style={styles.nextLabel}>{next.label}</Text>
            <Text style={styles.nextTitle} numberOfLines={1}>
              {next.title}
            </Text>
          </View>
          <Ionicons name="arrow-forward" size={20} color={INK} />
        </Pressable>
      ) : null}
    </View>
  );
}

interface AreaCard {
  tab: string;
  badge: string | null;
  done: number;
  total: number;
  caption: string;
  facts: [string | number, string][];
}

function areaCards({ words, english, dev }: ActivityReport): Record<AreaKey, AreaCard> {
  const lessons = (a: { level: string | null; lessonsPassed: number; lessonsTotal: number }) =>
    a.level ? `${a.lessonsTotal} ta darsdan ${a.lessonsPassed} tasi o'tildi` : 'Daraja hali tanlanmagan';
  return {
    words: {
      tab: 'Sozlar',
      badge: null,
      done: words.mastered,
      total: words.total,
      caption: words.total ? `${words.total} ta so'zdan ${words.mastered} tasi yod olindi` : "Hali so'z qo'shilmagan",
      facts: [
        [words.due, 'takrorlashda'],
        [words.learning, "o'rganilmoqda"],
        [`${words.answers.accuracy}%`, "to'g'ri javob"],
      ],
    },
    english: {
      tab: 'Kurs',
      badge: english.level,
      done: english.lessonsPassed,
      total: english.lessonsTotal,
      caption: lessons(english),
      facts: [
        [english.answers.periodAnswered, '7 kunda javob'],
        [english.answers.answered, 'jami javob'],
        [`${english.answers.accuracy}%`, "to'g'ri javob"],
      ],
    },
    dev: {
      tab: 'Frontend',
      badge: dev.level ? (DEV_LEVEL[dev.level] ?? dev.level) : null,
      done: dev.lessonsPassed,
      total: dev.lessonsTotal,
      caption: lessons(dev),
      facts: [
        [dev.answers.periodAnswered, '7 kunda javob'],
        [`${dev.labsDone}/${dev.labsTotal}`, 'laboratoriya'],
        [`${dev.answers.accuracy}%`, "to'g'ri javob"],
      ],
    },
  };
}

/** A card per chosen direction: how far it has got, and the three numbers that matter for it. */
export function Directions({ areas, activity, onOpen }: { areas: AreaKey[]; activity: ActivityReport; onOpen: (tab: string) => void }) {
  const cards = areaCards(activity);
  return (
    <View style={{ gap: 12 }}>
      {areas.map((key) => {
        const a = AREA[key];
        const c = cards[key];
        const pct = c.total ? Math.round((c.done / c.total) * 100) : 0;
        return (
          <Pressable
            key={key}
            style={({ pressed }) => [courseStyles.surface, styles.dir, pressed && styles.pressed]}
            onPress={() => onOpen(c.tab)}
            accessibilityRole="button"
          >
            <View style={styles.dirTop}>
              <IconBadge name={a.icon} tone={a.tone} />
              <View style={{ flex: 1 }}>
                <View style={styles.dirName}>
                  <Text style={styles.dirTitle}>{a.label}</Text>
                  {c.badge ? <Text style={[styles.dirBadge, { backgroundColor: `${a.tone}22` }]}>{c.badge}</Text> : null}
                </View>
                <Text style={styles.muted}>{c.caption}</Text>
              </View>
              <Text style={styles.dirPct}>{pct}%</Text>
            </View>
            <Bar pct={pct} tone={a.tone} height={6} />
            <View style={styles.facts}>
              {c.facts.map(([value, label]) => (
                <View key={label} style={styles.fact}>
                  <Text style={styles.factNum} numberOfLines={1} adjustsFontSizeToFit>
                    {value}
                  </Text>
                  <Text style={styles.factLabel}>{label}</Text>
                </View>
              ))}
            </View>
          </Pressable>
        );
      })}
    </View>
  );
}

const DAYS = ['Yakshanba', 'Dushanba', 'Seshanba', 'Chorshanba', 'Payshanba', 'Juma', 'Shanba'];
/** Local midday, so the weekday of an ISO date never slips across a time zone. */
const weekday = (iso: string) => DAYS[new Date(`${iso}T12:00:00`).getDay()];
const PLOT = 96;

/** Answers of the last seven days, stacked by direction. Tapping a day shows its own numbers in the legend. */
export function Week({ series, areas, best }: { series: ActivityDay[]; areas: AreaKey[]; best: number }) {
  const [at, setAt] = useState<number | null>(null);
  const days = series.slice(-7);
  const total = (d: ActivityDay) => areas.reduce((n, a) => n + d[a], 0);
  const max = Math.max(1, ...days.map(total));
  const picked = at === null ? undefined : days[at];
  const shown = picked ? [picked] : days;
  return (
    <View style={[courseStyles.surface, styles.week]}>
      <View style={styles.between}>
        <Text style={styles.weekTitle}>{picked ? weekday(picked.date) : "So'nggi 7 kun"}</Text>
        <Text style={styles.muted}>{shown.reduce((n, d) => n + total(d), 0)} ta mashq</Text>
      </View>
      <View style={styles.plot}>
        {days.map((d, i) => (
          <Pressable
            key={d.date}
            style={styles.col}
            onPress={() => setAt(at === i ? null : i)}
            accessibilityRole="button"
            accessibilityState={{ selected: at === i }}
            accessibilityLabel={`${weekday(d.date)}: ${areas.map((a) => `${AREA[a].label} ${d[a]}`).join(', ')}`}
          >
            <View style={[styles.bars, at !== null && at !== i && { opacity: 0.35 }]}>
              {total(d) === 0 ? <View style={styles.noBar} /> : null}
              {areas.map((a) => (d[a] ? <View key={a} style={{ height: Math.max(3, (d[a] / max) * PLOT), backgroundColor: AREA[a].tone, borderRadius: 3 }} /> : null))}
            </View>
            <Text style={[styles.dayLabel, i === days.length - 1 && styles.dayToday]}>{weekday(d.date).slice(0, 2)}</Text>
          </Pressable>
        ))}
      </View>
      <View style={styles.legend}>
        {areas.map((a) => (
          <View key={a} style={styles.legendItem}>
            <View style={[styles.legendDot, { backgroundColor: AREA[a].tone }]} />
            <Text style={styles.muted}>
              {AREA[a].label} <Text style={styles.legendNum}>{shown.reduce((n, d) => n + d[a], 0)}</Text>
            </Text>
          </View>
        ))}
      </View>
      {best > 0 ? <Text style={styles.muted}>Eng uzun ketma-ketlik: {best} kun</Text> : null}
    </View>
  );
}

export const styles = themed(() =>
  StyleSheet.create({
    safe: { flex: 1, backgroundColor: colors.background },
    content: { padding: 20, paddingBottom: 32 },
    pressed: { opacity: 0.8 },
    between: { flexDirection: 'row', alignItems: 'baseline', justifyContent: 'space-between', gap: 10 },
    muted: { color: colors.textMuted, fontSize: 13, lineHeight: 18 },
    rowTitle: { flex: 1, color: colors.text, fontSize: 15.5, fontWeight: '700' },
    link: { color: colors.primary, fontSize: 14, fontWeight: '700' },

    head: { flexDirection: 'row', alignItems: 'center', gap: 12, marginBottom: 18 },
    hello: { color: colors.text, fontSize: 25, lineHeight: 31, fontWeight: '800', letterSpacing: -0.5, marginTop: 2 },
    streak: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 5,
      minHeight: 44,
      paddingHorizontal: 13,
      borderRadius: 22,
      borderWidth: 1,
      borderColor: colors.border,
      backgroundColor: colors.surface,
    },
    streakText: { color: colors.text, fontSize: 14.5, fontWeight: '800' },

    today: { borderRadius: 26, backgroundColor: INDIGO, padding: 20, gap: 18 },
    todayTop: { flexDirection: 'row', alignItems: 'flex-end', gap: 14 },
    todayText: { flex: 1 },
    todayLabel: { color: 'rgba(255,255,255,0.9)', fontSize: 14.5, fontWeight: '700' },
    todayNum: { color: '#fff', fontSize: 52, lineHeight: 60, fontWeight: '800', letterSpacing: -2 },
    todayOf: { color: 'rgba(255,255,255,0.75)', fontSize: 28, letterSpacing: -1 },
    todaySub: { color: 'rgba(255,255,255,0.9)', fontSize: 13.5, lineHeight: 18 },
    stairs: { flexDirection: 'row', alignItems: 'flex-end', gap: 2, maxWidth: '58%' },
    stairCol: { width: 24, flexShrink: 1, alignItems: 'center', gap: 7 },
    stair: { alignSelf: 'stretch', justifyContent: 'flex-end', backgroundColor: 'rgba(255,255,255,0.2)' },
    next: { flexDirection: 'row', alignItems: 'center', gap: 13, minHeight: 60, paddingHorizontal: 16, paddingVertical: 10, borderRadius: 16, backgroundColor: LIME },
    nextLabel: { color: INK, opacity: 0.75, fontSize: 12.5, fontWeight: '600' },
    nextTitle: { color: INK, fontSize: 16.5, fontWeight: '800' },

    sectionRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: 28, marginBottom: 12 },
    section: { color: colors.text, fontSize: 19, fontWeight: '800', letterSpacing: -0.3 },
    dir: { padding: 16, gap: 14 },
    dirTop: { flexDirection: 'row', alignItems: 'center', gap: 13 },
    dirName: { flexDirection: 'row', alignItems: 'center', gap: 8 },
    dirTitle: { color: colors.text, fontSize: 16.5, fontWeight: '800' },
    dirBadge: { color: colors.text, fontSize: 12, fontWeight: '800', paddingHorizontal: 8, paddingVertical: 2, borderRadius: 8, overflow: 'hidden' },
    dirPct: { color: colors.text, fontSize: 18, fontWeight: '800', fontVariant: ['tabular-nums'] },
    facts: { flexDirection: 'row', gap: 10 },
    fact: { flex: 1 },
    factNum: { color: colors.text, fontSize: 17, fontWeight: '800', fontVariant: ['tabular-nums'] },
    factLabel: { color: colors.textMuted, fontSize: 12, marginTop: 1 },

    week: { padding: 16, gap: 14, marginTop: 12 },
    weekTitle: { color: colors.text, fontSize: 16.5, fontWeight: '800' },
    plot: { flexDirection: 'row', alignItems: 'flex-end', gap: 8 },
    col: { flex: 1, alignItems: 'center', gap: 7 },
    bars: { width: '100%', maxWidth: 30, height: PLOT + 6, justifyContent: 'flex-end', gap: 2 },
    noBar: { height: 3, borderRadius: 2, backgroundColor: colors.border },
    dayLabel: { color: colors.textMuted, fontSize: 12 },
    dayToday: { color: colors.text, fontWeight: '800' },
    legend: { flexDirection: 'row', flexWrap: 'wrap', columnGap: 16, rowGap: 6 },
    legendItem: { flexDirection: 'row', alignItems: 'center', gap: 6 },
    legendDot: { width: 9, height: 9, borderRadius: 3 },
    legendNum: { color: colors.text, fontWeight: '700' },

    level: { flexDirection: 'row', alignItems: 'center', gap: 13, padding: 16, marginTop: 12 },

    empty: { alignItems: 'center', gap: 10, padding: 24 },
    emptyTitle: { color: colors.text, fontSize: 20, fontWeight: '800', marginTop: 4 },
    emptyText: { color: colors.textMuted, fontSize: 14.5, lineHeight: 21, textAlign: 'center' },
    primaryBtn: { alignSelf: 'stretch', alignItems: 'center', justifyContent: 'center', minHeight: 50, borderRadius: 14, backgroundColor: colors.primary, marginTop: 8 },
    primaryBtnText: { color: '#fff', fontSize: 15.5, fontWeight: '800' },
    errorRow: { flexDirection: 'row', alignItems: 'center', gap: 12, marginTop: 16 },
    error: { flex: 1, color: colors.danger, fontSize: 13.5, lineHeight: 19 },
  }),
);
