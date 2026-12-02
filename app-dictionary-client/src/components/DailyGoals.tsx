import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { Ionicons } from '@expo/vector-icons';
import { useAuth } from '../context/AuthContext';
import { colors, themed } from '../theme/colors';
import { extractErrorMessage } from '../utils/errors';
import { getTodayGoals } from '../api/goalsApi';
import { syncReminders } from '../services/reminders';

type Control = { kind: 'chips'; options: number[] } | { kind: 'step'; max: number };

interface GoalRow {
  key: string;
  label: string;
  hint: string;
  unit: string;
  /** Rough minutes one unit takes, for the daily time estimate. */
  minutes: number;
  control: Control;
}

interface GoalModule {
  module: string;
  title: string;
  icon: keyof typeof Ionicons.glyphMap;
  tone: string;
  rows: GoalRow[];
}

/** Same goals as the website's settings page. */
const MODULES: GoalModule[] = [
  {
    module: 'words',
    title: "So'z yodlash",
    icon: 'book',
    tone: '#F59E0B',
    rows: [{ key: 'words', label: "So'zlar", hint: "Takrorlangan turli so'zlar", unit: "so'z", minutes: 0.6, control: { kind: 'chips', options: [5, 10, 15, 20, 30] } }],
  },
  {
    module: 'course',
    title: 'Ingliz tili kursi',
    icon: 'school',
    tone: '#6366F1',
    rows: [
      { key: 'course.GRAMMAR', label: 'Grammar', hint: 'Grammatika darslari', unit: 'dars', minutes: 5, control: { kind: 'step', max: 10 } },
      { key: 'course.READING', label: 'Reading', hint: "O'qish darslari", unit: 'dars', minutes: 7, control: { kind: 'step', max: 10 } },
      { key: 'course.LISTENING', label: 'Listening', hint: 'Tinglash darslari', unit: 'dars', minutes: 7, control: { kind: 'step', max: 10 } },
      { key: 'course.WRITING', label: 'Writing', hint: 'Yozish darslari', unit: 'dars', minutes: 8, control: { kind: 'step', max: 10 } },
    ],
  },
  {
    module: 'frontend',
    title: 'Frontend',
    icon: 'code-slash',
    tone: '#0EA5E9',
    rows: [
      { key: 'frontend.lessons', label: 'Darslar', hint: "Testidan o'tilgan darslar", unit: 'dars', minutes: 15, control: { kind: 'step', max: 10 } },
      { key: 'frontend.labs', label: 'Laboratoriya', hint: 'Yechilgan amaliy topshiriqlar', unit: 'lab', minutes: 3, control: { kind: 'chips', options: [0, 5, 10, 20, 30] } },
    ],
  },
];

const DEFAULTS: Record<string, number> = {
  words: 10,
  'course.GRAMMAR': 3,
  'course.READING': 1,
  'course.LISTENING': 1,
  'course.WRITING': 1,
  'frontend.lessons': 1,
  'frontend.labs': 10,
};

/** Daily goals for every chosen direction, with today's progress. Each change is saved a moment after the last tap. */
export default function DailyGoals({ onAddDirection }: { onAddDirection?: () => void }) {
  const { user, updateProfile } = useAuth();
  const chosen = user?.modules ?? ['words'];
  const shown = MODULES.filter((m) => chosen.includes(m.module));
  const missing = MODULES.filter((m) => !chosen.includes(m.module));

  const [targets, setTargets] = useState<Record<string, number>>(() => ({
    ...DEFAULTS,
    ...(user?.studyGoals ?? {}),
    words: user?.dailyGoal ?? DEFAULTS.words,
  }));
  const [done, setDone] = useState<Record<string, number>>({});
  const [error, setError] = useState('');
  const [saved, setSaved] = useState<string | null>(null);
  const timers = useRef<Record<string, ReturnType<typeof setTimeout>>>({});

  useFocusEffect(
    useCallback(() => {
      getTodayGoals()
        .then((list) => setDone(Object.fromEntries(list.map((g) => [g.key, g.done]))))
        .catch(() => undefined);
    }, [])
  );

  useEffect(() => () => Object.values(timers.current).forEach(clearTimeout), []);

  const change = (key: string, value: number) => {
    setTargets((t) => ({ ...t, [key]: value }));
    setError('');
    clearTimeout(timers.current[key]);
    timers.current[key] = setTimeout(async () => {
      try {
        if (key === 'words') {
          await updateProfile({ dailyGoal: value });
          await syncReminders();
        } else {
          await updateProfile({ studyGoals: { [key]: value } });
        }
        setSaved(key);
        setTimeout(() => setSaved((s) => (s === key ? null : s)), 1400);
      } catch (e) {
        setError(extractErrorMessage(e, "Maqsadni saqlab bo'lmadi"));
      }
    }, 450);
  };

  const active = shown.flatMap((m) => m.rows).filter((r) => (targets[r.key] ?? 0) > 0);
  const reached = active.filter((r) => (done[r.key] ?? 0) >= targets[r.key]).length;
  const minutes = Math.round(active.reduce((n, r) => n + targets[r.key] * r.minutes, 0));

  return (
    <View style={styles.wrap}>
      <View style={styles.head}>
        <View style={{ flex: 1, gap: 4 }}>
          <Text style={styles.title}>Kunlik maqsadlar</Text>
          <Text style={styles.sub}>Har bir yo'nalishga o'z maqsadini qo'ying. Bugungi natija o'zi hisoblanadi.</Text>
          <View style={styles.time}>
            <Ionicons name="time-outline" size={15} color={colors.textMuted} />
            <Text style={styles.timeText}>
              Kuniga taxminan <Text style={styles.timeStrong}>{minutes} daqiqa</Text>
            </Text>
          </View>
        </View>
        <View style={[styles.score, active.length > 0 && reached === active.length && styles.scoreDone]} accessibilityLabel={`Bugun ${reached} / ${active.length} maqsad bajarildi`}>
          <Text style={styles.scoreNum}>
            {reached}
            <Text style={styles.scoreOf}>/{active.length}</Text>
          </Text>
          <Text style={styles.scoreLabel}>bugun</Text>
        </View>
      </View>

      {error ? <Text style={styles.error}>{error}</Text> : null}

      {shown.map((m) => {
        const on = m.rows.filter((r) => targets[r.key] > 0);
        const ok = on.filter((r) => (done[r.key] ?? 0) >= targets[r.key]).length;
        const all = on.length > 0 && ok === on.length;
        return (
          <View key={m.module} style={styles.card}>
            <View style={styles.cardHead}>
              <View style={[styles.icon, { backgroundColor: m.tone + '22' }]}>
                <Ionicons name={m.icon} size={20} color={m.tone} />
              </View>
              <Text style={styles.cardTitle}>{m.title}</Text>
              <View style={[styles.badge, all && styles.badgeDone]}>
                <Text style={[styles.badgeText, all && styles.badgeTextDone]}>
                  {on.length === 0 ? "O'chiq" : all ? 'Bajarildi' : `${ok} / ${on.length}`}
                </Text>
              </View>
            </View>

            {m.rows.map((r) => {
              const target = targets[r.key] ?? 0;
              const today = done[r.key] ?? 0;
              const pct = target ? Math.min(100, (today / target) * 100) : 0;
              const hit = target > 0 && today >= target;
              return (
                <View key={r.key} style={[styles.row, target === 0 && { opacity: 0.6 }]}>
                  <View style={styles.rowTop}>
                    <View style={{ flex: 1 }}>
                      <Text style={styles.rowLabel}>
                        {r.label}
                        {saved === r.key ? <Text style={styles.saved}>  Saqlandi</Text> : null}
                      </Text>
                      <Text style={styles.rowHint}>{r.hint}</Text>
                    </View>
                    {r.control.kind === 'step' ? (
                      <View style={styles.step}>
                        <Pressable
                          style={[styles.stepBtn, target <= 0 && styles.stepOff]}
                          disabled={target <= 0}
                          onPress={() => change(r.key, target - 1)}
                          accessibilityLabel={`${r.label}: kamaytirish`}
                        >
                          <Ionicons name="remove" size={18} color={colors.text} />
                        </Pressable>
                        <Text style={styles.stepValue}>{target === 0 ? "O'chiq" : target}</Text>
                        <Pressable
                          style={[styles.stepBtn, target >= r.control.max && styles.stepOff]}
                          disabled={target >= r.control.max}
                          onPress={() => change(r.key, target + 1)}
                          accessibilityLabel={`${r.label}: oshirish`}
                        >
                          <Ionicons name="add" size={18} color={colors.text} />
                        </Pressable>
                      </View>
                    ) : null}
                  </View>

                  {r.control.kind === 'chips' ? (
                    <View style={styles.chips}>
                      {r.control.options.map((n) => (
                        <Pressable
                          key={n}
                          style={[styles.chip, target === n && { backgroundColor: m.tone, borderColor: m.tone }]}
                          onPress={() => change(r.key, n)}
                          accessibilityState={{ selected: target === n }}
                        >
                          <Text style={[styles.chipText, target === n && { color: '#fff' }]}>{n === 0 ? "O'chiq" : n}</Text>
                        </Pressable>
                      ))}
                    </View>
                  ) : null}

                  <View style={styles.progress}>
                    <View style={styles.track}>
                      <View style={[styles.fill, { width: `${pct}%`, backgroundColor: hit ? '#10B981' : m.tone }]} />
                    </View>
                    <Text style={[styles.progressText, hit && { color: colors.greenText }]}>
                      {target === 0 ? "Maqsad yo'q" : `${today} / ${target} ${r.unit}`}
                    </Text>
                  </View>
                </View>
              );
            })}
          </View>
        );
      })}

      {missing.length > 0 && onAddDirection ? (
        <Pressable style={({ pressed }) => [styles.add, pressed && { opacity: 0.8 }]} onPress={onAddDirection}>
          <Ionicons name="add-circle-outline" size={22} color={colors.primary} />
          <View style={{ flex: 1 }}>
            <Text style={styles.addTitle}>Boshqa yo'nalishlar</Text>
            <Text style={styles.addText}>{missing.map((m) => m.title).join(', ')} uchun ham maqsad qo'yish uchun avval yo'nalishni yoqing</Text>
          </View>
        </Pressable>
      ) : null}
    </View>
  );
}

const styles = themed(() =>
  StyleSheet.create({
    wrap: { gap: 12 },
    head: { flexDirection: 'row', gap: 14, alignItems: 'center', padding: 16, borderRadius: 20, backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border },
    title: { color: colors.text, fontSize: 19, fontWeight: '800' },
    sub: { color: colors.textMuted, fontSize: 13.5, lineHeight: 19 },
    time: { flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: 4 },
    timeText: { color: colors.textMuted, fontSize: 13 },
    timeStrong: { color: colors.text, fontWeight: '800' },
    score: { width: 74, height: 74, borderRadius: 37, borderWidth: 5, borderColor: colors.indigoBg, alignItems: 'center', justifyContent: 'center' },
    scoreDone: { borderColor: '#10B981' },
    scoreNum: { color: colors.text, fontSize: 20, fontWeight: '800' },
    scoreOf: { color: colors.textMuted, fontSize: 13, fontWeight: '700' },
    scoreLabel: { color: colors.textMuted, fontSize: 11, fontWeight: '700', marginTop: -2 },
    error: { color: colors.danger, fontSize: 14 },
    card: { gap: 4, padding: 16, borderRadius: 20, backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border },
    cardHead: { flexDirection: 'row', alignItems: 'center', gap: 10, marginBottom: 4 },
    icon: { width: 38, height: 38, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
    cardTitle: { flex: 1, color: colors.text, fontSize: 16, fontWeight: '800' },
    badge: { paddingHorizontal: 10, paddingVertical: 4, borderRadius: 999, backgroundColor: colors.background },
    badgeDone: { backgroundColor: colors.greenBg },
    badgeText: { color: colors.textMuted, fontSize: 12.5, fontWeight: '800' },
    badgeTextDone: { color: colors.greenText },
    row: { gap: 10, paddingVertical: 12, borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: colors.border },
    rowTop: { flexDirection: 'row', alignItems: 'center', gap: 12 },
    rowLabel: { color: colors.text, fontSize: 15, fontWeight: '700' },
    rowHint: { color: colors.textMuted, fontSize: 12.5, marginTop: 1 },
    saved: { color: colors.greenText, fontSize: 12, fontWeight: '800' },
    step: { flexDirection: 'row', alignItems: 'center', gap: 4, padding: 3, borderRadius: 14, backgroundColor: colors.background, borderWidth: 1, borderColor: colors.border },
    stepBtn: { width: 34, height: 34, borderRadius: 11, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.surface },
    stepOff: { opacity: 0.35 },
    stepValue: { minWidth: 52, textAlign: 'center', color: colors.text, fontSize: 15, fontWeight: '800' },
    chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
    chip: { minWidth: 46, paddingHorizontal: 12, paddingVertical: 8, borderRadius: 12, borderWidth: 1, borderColor: colors.border, backgroundColor: colors.background, alignItems: 'center' },
    chipText: { color: colors.text, fontSize: 14, fontWeight: '800' },
    progress: { flexDirection: 'row', alignItems: 'center', gap: 10 },
    track: { flex: 1, height: 6, borderRadius: 3, backgroundColor: colors.border, overflow: 'hidden' },
    fill: { height: 6, borderRadius: 3 },
    progressText: { minWidth: 84, textAlign: 'right', color: colors.textMuted, fontSize: 12.5, fontWeight: '700' },
    add: { flexDirection: 'row', alignItems: 'center', gap: 12, padding: 14, borderRadius: 18, borderWidth: 1, borderStyle: 'dashed', borderColor: colors.border },
    addTitle: { color: colors.text, fontSize: 14.5, fontWeight: '800' },
    addText: { color: colors.textMuted, fontSize: 12.5, lineHeight: 17 },
  })
);
