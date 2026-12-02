import React, { useCallback, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { useFocusEffect } from '@react-navigation/native';
import { ProfileStackParamList } from '../../navigation/types';
import ScreenContainer from '../../components/ScreenContainer';
import ThemePicker from '../../components/ThemePicker';
import { useAuth } from '../../context/AuthContext';
import { colors, themed } from '../../theme/colors';
import { ReviewSummary, StatsSummary } from '../../types';
import * as statsApi from '../../api/statsApi';
import * as progressApi from '../../api/progressApi';
import * as reviewApi from '../../api/reviewApi';
import { getTodayGoals, GoalProgress } from '../../api/goalsApi';

type Props = NativeStackScreenProps<ProfileStackParamList, 'ProfileHome'>;
type Target = 'EditProfile' | 'ChangePassword' | 'Stats' | 'Reminders' | 'Achievements' | 'WeeklyReport' | 'Groups' | 'Directions';
type IconName = keyof typeof Ionicons.glyphMap;

interface Item {
  to: Target;
  icon: IconName;
  label: string;
  sub: string;
  tone: string;
}

/** Same sections as the website's profile page. */
const ACTIVITY: Item[] = [
  { to: 'Achievements', icon: 'trophy-outline', label: 'Yutuqlar', sub: 'Nishonlar va mukofotlar', tone: '#F59E0B' },
  { to: 'WeeklyReport', icon: 'calendar-outline', label: 'Haftalik hisobot', sub: 'Haftaning natijalari', tone: '#0EA5E9' },
  { to: 'Stats', icon: 'stats-chart-outline', label: 'Statistika', sub: "Kunlar va oylar bo'yicha", tone: '#10B981' },
  { to: 'Groups', icon: 'people-outline', label: 'Reyting', sub: "Do'stlar bilan musobaqa", tone: '#8B5CF6' },
];

const ACCOUNT: Item[] = [
  { to: 'Directions', icon: 'compass-outline', label: "Yo'nalishlarim", sub: 'Ingliz tili, IELTS, dasturlash', tone: '#0EA5E9' },
  { to: 'Reminders', icon: 'options-outline', label: 'Maqsad va eslatma', sub: 'Kunlik maqsadlar, eslatma vaqti', tone: '#EC4899' },
  { to: 'EditProfile', icon: 'person-outline', label: 'Profilni tahrirlash', sub: 'Ism, familiya va email', tone: '#6366F1' },
  { to: 'ChangePassword', icon: 'lock-closed-outline', label: 'Parolni almashtirish', sub: 'Xavfsizlik', tone: '#F97316' },
];

/** Goal groups shown under "Bugun"; a module appears only when the user studies it. */
const GROUPS = [
  { module: 'words', title: "So'zlar", unit: "so'z", tone: '#F59E0B', match: (k: string) => k === 'words' },
  { module: 'course', title: 'Ingliz tili', unit: 'dars', tone: '#6366F1', match: (k: string) => k.startsWith('course.') },
  { module: 'frontend', title: 'Frontend', unit: 'vazifa', tone: '#0EA5E9', match: (k: string) => k.startsWith('frontend.') },
];

export default function ProfileScreen({ navigation }: Props) {
  const { user, logout } = useAuth();
  const [progress, setProgress] = useState<progressApi.Progress | null>(null);
  const [review, setReview] = useState<ReviewSummary | null>(null);
  const [stats, setStats] = useState<StatsSummary | null>(null);
  const [goals, setGoals] = useState<GoalProgress[] | null>(null);

  useFocusEffect(
    useCallback(() => {
      progressApi.getProgress().then(setProgress).catch(() => undefined);
      reviewApi.getReviewSummary().then(setReview).catch(() => undefined);
      statsApi.getStatsSummary().then(setStats).catch(() => undefined);
      getTodayGoals().then(setGoals).catch(() => setGoals([]));
    }, [])
  );

  if (!user) return null;
  const initials = `${user.firstName?.[0] ?? ''}${user.lastName?.[0] ?? ''}`.toUpperCase() || user.username[0].toUpperCase();
  const fullName = `${user.firstName ?? ''} ${user.lastName ?? ''}`.trim() || user.username;
  const levelPct = progress ? Math.min(100, (progress.xpIntoLevel / Math.max(1, progress.xpForLevel)) * 100) : 0;
  const streak = stats?.currentStreak ?? 0;

  const chosen = user.modules ?? ['words'];
  const today = GROUPS.filter((g) => chosen.includes(g.module))
    .map((g) => {
      const rows = (goals ?? []).filter((r) => g.match(r.key) && r.target > 0);
      const target = rows.reduce((n, r) => n + r.target, 0);
      const done = rows.reduce((n, r) => n + Math.min(r.done, r.target), 0);
      return { ...g, target, done };
    })
    .filter((g) => g.target > 0);
  const allDone = today.length > 0 && today.every((g) => g.done >= g.target);

  return (
    <ScreenContainer>
      <View style={styles.hero}>
        <LinearGradient colors={['#4338CA', '#6366F1', '#0EA5E9']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={styles.cover}>
          <View style={[styles.blob, styles.blobA]} />
          <View style={[styles.blob, styles.blobB]} />
        </LinearGradient>
        <View style={styles.idRow}>
          <View style={styles.avatarRing}>
            <LinearGradient colors={['#6366F1', '#A855F7']} style={styles.avatar}>
              <Text style={styles.avatarText}>{initials}</Text>
            </LinearGradient>
            {progress ? (
              <View style={styles.levelBadge}>
                <Text style={styles.levelBadgeText}>{progress.level}</Text>
              </View>
            ) : null}
          </View>
          <Pressable style={({ pressed }) => [styles.edit, pressed && { opacity: 0.8 }]} onPress={() => navigation.navigate('EditProfile')} accessibilityLabel="Profilni tahrirlash">
            <Ionicons name="create-outline" size={16} color={colors.text} />
            <Text style={styles.editText}>Tahrirlash</Text>
          </Pressable>
        </View>
        <View style={styles.who}>
          <Text style={styles.name}>{fullName}</Text>
          <Text style={styles.meta}>
            @{user.username}
            {user.email ? `  ·  ${user.email}` : ''}
          </Text>
        </View>
        {progress ? (
          <Pressable style={styles.level} onPress={() => navigation.navigate('Achievements')}>
            <View style={styles.levelTop}>
              <Text style={styles.rank}>{progress.levelTitle}</Text>
              <Text style={styles.levelXp}>
                <Text style={{ color: colors.text, fontWeight: '800' }}>{progress.xpIntoLevel}</Text> / {progress.xpForLevel} XP
              </Text>
            </View>
            <View style={styles.track}>
              <LinearGradient colors={['#6366F1', '#22D3EE']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }} style={[styles.trackFill, { width: `${levelPct}%` }]} />
            </View>
            <Text style={styles.levelNote}>
              {progress.level + 1}-darajagacha {Math.max(0, progress.xpForLevel - progress.xpIntoLevel)} XP qoldi
            </Text>
          </Pressable>
        ) : null}
      </View>

      <View style={styles.stats}>
        <Stat icon="flash" tone="#818CF8" value={(progress?.totalXp ?? 0).toLocaleString()} label="Jami XP" note={progress && progress.todayXp > 0 ? `+${progress.todayXp} bugun` : undefined} />
        <Stat icon="flame" tone="#F97316" value={String(streak)} label="Kun ketma-ket" note={streak > 0 ? 'Davom eting' : 'Bugun boshlang'} />
        <Stat icon="book" tone="#10B981" value={String(review?.totalWords ?? 0)} label="So'zlar" note={review ? `${review.masteredCount} ta yodlangan` : undefined} />
        <Stat icon="trophy" tone="#F59E0B" value={`${progress?.unlockedCount ?? 0}`} suffix={`/${progress?.totalAchievements ?? 0}`} label="Yutuqlar" onPress={() => navigation.navigate('Achievements')} />
      </View>

      {today.length > 0 ? (
        <View style={[styles.today, allDone && styles.todayDone]}>
          <View style={styles.todayHead}>
            <View style={{ flex: 1 }}>
              <Text style={styles.todayTitle}>{allDone ? 'Bugungi maqsadlar bajarildi' : 'Bugun'}</Text>
              <Text style={styles.todaySub}>{allDone ? 'Ajoyib, ertaga ham shunday davom eting' : "Har bir yo'nalish bo'yicha kunlik maqsad"}</Text>
            </View>
            <Pressable onPress={() => navigation.navigate('Reminders')} hitSlop={8}>
              <Text style={styles.link}>O'zgartirish</Text>
            </Pressable>
          </View>
          {today.map((g) => {
            const pct = g.target ? Math.min(100, (g.done / g.target) * 100) : 0;
            const hit = g.done >= g.target;
            return (
              <View key={g.module} style={styles.goal}>
                <View style={[styles.goalPct, { borderColor: hit ? '#10B981' : g.tone }]}>
                  <Text style={styles.goalPctText}>{Math.round(pct)}%</Text>
                </View>
                <View style={{ flex: 1, gap: 6 }}>
                  <View style={styles.goalTop}>
                    <Text style={styles.goalTitle}>{g.title}</Text>
                    <Text style={[styles.goalNum, hit && { color: colors.greenText }]}>
                      {hit ? 'Bajarildi' : `${g.done} / ${g.target} ${g.unit}`}
                    </Text>
                  </View>
                  <View style={styles.goalTrack}>
                    <View style={[styles.goalFill, { width: `${pct}%`, backgroundColor: hit ? '#10B981' : g.tone }]} />
                  </View>
                </View>
              </View>
            );
          })}
        </View>
      ) : null}

      <Text style={styles.sec}>Faollik va natijalar</Text>
      <View style={styles.bento}>
        {ACTIVITY.map((m) => (
          <Pressable key={m.to} style={({ pressed }) => [styles.card, pressed && { opacity: 0.85 }]} onPress={() => navigation.navigate(m.to)}>
            <View style={[styles.ico, { backgroundColor: m.tone + '22' }]}>
              <Ionicons name={m.icon} size={20} color={m.tone} />
            </View>
            <Text style={styles.cardTitle}>{m.label}</Text>
            <Text style={styles.cardSub}>{m.sub}</Text>
          </Pressable>
        ))}
      </View>

      <Text style={styles.sec}>Hisob</Text>
      <View style={styles.list}>
        {ACCOUNT.map((m) => (
          <Pressable key={m.to} style={({ pressed }) => [styles.row, pressed && { backgroundColor: colors.background }]} onPress={() => navigation.navigate(m.to)}>
            <View style={[styles.ico, styles.icoSm, { backgroundColor: m.tone + '22' }]}>
              <Ionicons name={m.icon} size={18} color={m.tone} />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={styles.rowTitle}>{m.label}</Text>
              <Text style={styles.rowSub}>{m.sub}</Text>
            </View>
            <Ionicons name="chevron-forward" size={18} color={colors.textMuted} />
          </Pressable>
        ))}
        <Pressable style={({ pressed }) => [styles.row, pressed && { backgroundColor: colors.background }]} onPress={logout}>
          <View style={[styles.ico, styles.icoSm, { backgroundColor: '#EF444422' }]}>
            <Ionicons name="log-out-outline" size={18} color="#EF4444" />
          </View>
          <View style={{ flex: 1 }}>
            <Text style={[styles.rowTitle, { color: colors.danger }]}>Hisobdan chiqish</Text>
            <Text style={styles.rowSub}>Bu qurilmada</Text>
          </View>
        </Pressable>
      </View>

      <ThemePicker />
    </ScreenContainer>
  );
}

function Stat({ icon, tone, value, suffix, label, note, onPress }: { icon: IconName; tone: string; value: string; suffix?: string; label: string; note?: string; onPress?: () => void }) {
  return (
    <Pressable style={styles.stat} onPress={onPress} disabled={!onPress}>
      <View style={[styles.ico, { backgroundColor: tone + '22' }]}>
        <Ionicons name={icon} size={19} color={tone} />
      </View>
      <Text style={styles.statValue}>
        {value}
        {suffix ? <Text style={styles.statSuffix}>{suffix}</Text> : null}
      </Text>
      <Text style={styles.statLabel}>{label}</Text>
      {note ? <Text style={styles.statNote}>{note}</Text> : null}
    </Pressable>
  );
}

const styles = themed(() =>
  StyleSheet.create({
    hero: { overflow: 'hidden', borderRadius: 26, borderWidth: 1, borderColor: colors.border, backgroundColor: colors.surface, marginBottom: 14 },
    cover: { height: 112, overflow: 'hidden' },
    blob: { position: 'absolute', borderRadius: 999 },
    blobA: { width: 220, height: 220, right: -60, top: -120, backgroundColor: '#22D3EE', opacity: 0.45 },
    blobB: { width: 160, height: 160, left: '25%', top: -40, backgroundColor: '#A855F7', opacity: 0.35 },
    idRow: { flexDirection: 'row', alignItems: 'flex-end', justifyContent: 'space-between', paddingHorizontal: 18, marginTop: -46 },
    avatarRing: { width: 92, height: 92, borderRadius: 46, padding: 4, backgroundColor: colors.surface },
    avatar: { flex: 1, borderRadius: 42, alignItems: 'center', justifyContent: 'center' },
    avatarText: { color: '#fff', fontSize: 30, fontWeight: '800' },
    levelBadge: { position: 'absolute', right: 0, bottom: 2, minWidth: 30, height: 30, paddingHorizontal: 6, borderRadius: 15, borderWidth: 3, borderColor: colors.surface, backgroundColor: '#0EA5E9', alignItems: 'center', justifyContent: 'center' },
    levelBadgeText: { color: '#fff', fontSize: 12, fontWeight: '800' },
    edit: { flexDirection: 'row', alignItems: 'center', gap: 6, marginBottom: 6, paddingHorizontal: 12, paddingVertical: 8, borderRadius: 12, borderWidth: 1, borderColor: colors.border, backgroundColor: colors.background },
    editText: { color: colors.text, fontSize: 13.5, fontWeight: '700' },
    who: { paddingHorizontal: 18, paddingTop: 10 },
    name: { color: colors.text, fontSize: 24, fontWeight: '800', letterSpacing: -0.3 },
    meta: { color: colors.textMuted, fontSize: 13, marginTop: 3 },
    level: { margin: 16, marginTop: 14, padding: 14, borderRadius: 18, borderWidth: 1, borderColor: colors.border, backgroundColor: colors.background },
    levelTop: { flexDirection: 'row', alignItems: 'baseline', justifyContent: 'space-between', gap: 10, marginBottom: 9 },
    rank: { color: colors.text, fontSize: 15.5, fontWeight: '800', flexShrink: 1 },
    levelXp: { color: colors.textMuted, fontSize: 12.5, fontWeight: '600' },
    track: { height: 9, borderRadius: 5, backgroundColor: colors.border, overflow: 'hidden' },
    trackFill: { height: 9, borderRadius: 5 },
    levelNote: { color: colors.textMuted, fontSize: 12, marginTop: 7 },
    stats: { flexDirection: 'row', flexWrap: 'wrap', gap: 10, marginBottom: 14 },
    stat: { flexBasis: '47%', flexGrow: 1, gap: 2, padding: 14, borderRadius: 20, borderWidth: 1, borderColor: colors.border, backgroundColor: colors.surface },
    statValue: { color: colors.text, fontSize: 24, fontWeight: '800', marginTop: 10 },
    statSuffix: { color: colors.textMuted, fontSize: 14, fontWeight: '700' },
    statLabel: { color: colors.text, fontSize: 13, fontWeight: '700' },
    statNote: { color: colors.textMuted, fontSize: 12 },
    ico: { width: 38, height: 38, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
    icoSm: { width: 36, height: 36 },
    today: { gap: 12, padding: 16, borderRadius: 22, borderWidth: 1, borderColor: colors.border, backgroundColor: colors.surface, marginBottom: 6 },
    todayDone: { borderColor: '#10B98166', backgroundColor: colors.greenBg },
    todayHead: { flexDirection: 'row', alignItems: 'flex-start', gap: 10 },
    todayTitle: { color: colors.text, fontSize: 16.5, fontWeight: '800' },
    todaySub: { color: colors.textMuted, fontSize: 12.5, marginTop: 2 },
    link: { color: colors.indigoText, fontSize: 13.5, fontWeight: '800' },
    goal: { flexDirection: 'row', alignItems: 'center', gap: 12, padding: 12, borderRadius: 16, borderWidth: 1, borderColor: colors.border, backgroundColor: colors.background },
    goalPct: { width: 48, height: 48, borderRadius: 24, borderWidth: 4, alignItems: 'center', justifyContent: 'center' },
    goalPctText: { color: colors.text, fontSize: 12, fontWeight: '800' },
    goalTop: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'baseline', gap: 8 },
    goalTitle: { color: colors.text, fontSize: 14.5, fontWeight: '800' },
    goalNum: { color: colors.textMuted, fontSize: 12.5, fontWeight: '700' },
    goalTrack: { height: 6, borderRadius: 3, backgroundColor: colors.border, overflow: 'hidden' },
    goalFill: { height: 6, borderRadius: 3 },
    sec: { color: colors.text, fontSize: 19, fontWeight: '800', marginTop: 14, marginBottom: 10 },
    bento: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
    card: { flexBasis: '47%', flexGrow: 1, minHeight: 124, gap: 3, padding: 14, borderRadius: 20, borderWidth: 1, borderColor: colors.border, backgroundColor: colors.surface },
    cardTitle: { color: colors.text, fontSize: 14.5, fontWeight: '800', marginTop: 'auto' },
    cardSub: { color: colors.textMuted, fontSize: 12, lineHeight: 16 },
    list: { overflow: 'hidden', borderRadius: 20, borderWidth: 1, borderColor: colors.border, backgroundColor: colors.surface, marginBottom: 14 },
    row: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 12, paddingHorizontal: 14, borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: colors.border },
    rowTitle: { color: colors.text, fontSize: 14.5, fontWeight: '700' },
    rowSub: { color: colors.textMuted, fontSize: 12 },
  })
);
