import React, { useCallback, useState } from 'react';
import { ActivityIndicator, Pressable, RefreshControl, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useFocusEffect, useNavigation } from '@react-navigation/native';
import { Ionicons } from '@expo/vector-icons';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useAuth } from '../../context/AuthContext';
import { DEFAULT_MODULES } from '../../config/directions';
import { SKILL_META } from '../../api/learnApi';
import { colors } from '../../theme/colors';
import { Bar, IconBadge, SKILL_ICON, courseStyles } from '../learn/learnUi';
import { HomeData, useHomeData } from './homeData';
import { AreaKey, Directions, GOALS, Next, Today, Week, part, styles } from './homeParts';

const DAYS = ['yakshanba', 'dushanba', 'seshanba', 'chorshanba', 'payshanba', 'juma', 'shanba'];
const MONTHS = ['yanvar', 'fevral', 'mart', 'aprel', 'may', 'iyun', 'iyul', 'avgust', 'sentabr', 'oktabr', 'noyabr', 'dekabr'];

function greeting(hour: number): string {
  if (hour < 5) return 'Xayrli tun';
  if (hour < 12) return 'Xayrli tong';
  if (hour < 18) return 'Xayrli kun';
  return 'Xayrli kech';
}

/** The one thing worth doing now: words waiting for a review, then the course, then new words. */
function nextStep(data: HomeData, modules: string[], nav: any): Next | null {
  const due = data.review?.dueCount ?? 0;
  if (modules.includes('words') && due > 0) {
    return { label: "So'z takrorlash", title: `${due} ta so'z kutyapti`, icon: 'repeat', go: () => nav.navigate('Baholash') };
  }
  const course = data.course;
  if (course && !course.level) {
    return { label: 'Ingliz tili kursi', title: 'Darajangizni tanlang', icon: 'school', go: () => nav.navigate('Kurs', { screen: 'LearnHome' }) };
  }
  const goal = course?.goals.find((g) => g.done < g.target && g.suggested[0]) ?? course?.goals.find((g) => g.suggested[0]);
  if (goal) {
    const lesson = goal.suggested[0];
    return {
      label: `${course?.level} ${SKILL_META[goal.skill].label.toLowerCase()} darsi`,
      title: lesson.title,
      icon: SKILL_ICON[goal.skill],
      go: () => nav.navigate('Kurs', { screen: 'LearnPlay', params: { mode: 'lesson', code: lesson.code }, initial: false }),
    };
  }
  if (modules.includes('words') && data.review) {
    return data.review.newCount > 0
      ? { label: "Yangi so'zlar", title: `${data.review.newCount} ta so'zni o'rganing`, icon: 'sparkles', go: () => nav.navigate('Baholash') }
      : { label: "So'zlar", title: "Yangi so'z qo'shing", icon: 'add', go: () => nav.navigate('Sozlar') };
  }
  return null;
}

/** The first screen: today's steps, where to go next, and how each chosen direction is doing. */
export default function HomeScreen() {
  const nav = useNavigation<any>();
  const { user } = useAuth();
  const modules = user?.modules ?? DEFAULT_MODULES;
  const { data, loading, error, load } = useHomeData(user?.id, modules);
  const [refreshing, setRefreshing] = useState(false);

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

  const now = new Date();
  const areas: AreaKey[] = [];
  if (modules.includes('words')) areas.push('words');
  if (modules.includes('course') || modules.includes('ielts')) areas.push('english');
  if (modules.includes('frontend')) areas.push('dev');

  // The steps taken stand first, so the lime part always climbs from the bottom of the stairs.
  const goals = (data.goals ?? [])
    .filter((g) => g.target > 0 && GOALS[g.key] && modules.includes(GOALS[g.key].module))
    .sort((a, b) => part(b) - part(a));

  const openProfile = (screen: string) => nav.navigate('Profil', { screen, initial: false });
  const streak = data.activity?.streak ?? 0;
  const { activity, progress } = data;

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <ScrollView
        contentContainerStyle={styles.content}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={refresh} tintColor={colors.primary} colors={[colors.primary]} />}
      >
        <View style={styles.head}>
          <View style={{ flex: 1 }}>
            <Text style={styles.muted}>
              {now.getDate()}-{MONTHS[now.getMonth()]}, {DAYS[now.getDay()]}
            </Text>
            <Text style={styles.hello} numberOfLines={2}>
              {greeting(now.getHours())}, {user?.firstName || user?.username}
            </Text>
          </View>
          <Pressable
            style={({ pressed }) => [styles.streak, pressed && styles.pressed]}
            onPress={() => openProfile('Stats')}
            accessibilityRole="button"
            accessibilityLabel={`Ketma-ket ${streak} kun. Statistikani ochish`}
          >
            <Ionicons name="flame" size={18} color={streak ? colors.orangeText : colors.textMuted} />
            <Text style={[styles.streakText, !streak && { color: colors.textMuted }]}>{streak} kun</Text>
          </Pressable>
        </View>

        {areas.length === 0 ? (
          <View style={[courseStyles.surface, styles.empty]}>
            <IconBadge name="compass" tone={colors.primary} size={56} />
            <Text style={styles.emptyTitle}>Nimani o'rganasiz?</Text>
            <Text style={styles.emptyText}>Yo'nalish tanlang: uning darslari va statistikasi shu yerda chiqadi.</Text>
            <Pressable style={({ pressed }) => [styles.primaryBtn, pressed && styles.pressed]} onPress={() => openProfile('Directions')} accessibilityRole="button">
              <Text style={styles.primaryBtnText}>Yo'nalish tanlash</Text>
            </Pressable>
          </View>
        ) : loading && !activity ? (
          <ActivityIndicator color={colors.primary} style={{ marginVertical: 80 }} />
        ) : (
          <>
            <Today goals={goals} next={nextStep(data, modules, nav)} onGoals={() => openProfile('Reminders')} />

            {activity ? (
              <>
                <View style={styles.sectionRow}>
                  <Text style={styles.section}>Yo'nalishlarim</Text>
                  <Pressable onPress={() => openProfile('Directions')} hitSlop={12} accessibilityRole="button">
                    <Text style={styles.link}>O'zgartirish</Text>
                  </Pressable>
                </View>
                <Directions areas={areas} activity={activity} onOpen={(tab) => nav.navigate(tab)} />
                <Week series={activity.series} areas={areas} best={activity.bestStreak} />
              </>
            ) : null}

            {progress ? (
              <Pressable
                style={({ pressed }) => [courseStyles.surface, styles.level, pressed && styles.pressed]}
                onPress={() => openProfile('Achievements')}
                accessibilityRole="button"
              >
                <IconBadge name="trophy" tone="#F59E0B" />
                <View style={{ flex: 1, gap: 7 }}>
                  <View style={styles.between}>
                    <Text style={styles.rowTitle}>
                      {progress.level}-daraja, {progress.levelTitle}
                    </Text>
                    <Text style={styles.muted}>{progress.totalXp} XP</Text>
                  </View>
                  <Bar pct={(progress.xpIntoLevel / Math.max(1, progress.xpForLevel)) * 100} tone="#F59E0B" height={5} />
                  <Text style={styles.muted}>
                    Keyingi darajagacha {Math.max(0, progress.xpForLevel - progress.xpIntoLevel)} XP, yutuqlar {progress.unlockedCount}/{progress.totalAchievements}
                  </Text>
                </View>
              </Pressable>
            ) : null}
          </>
        )}

        {error && areas.length > 0 ? (
          <View style={styles.errorRow}>
            <Text style={styles.error}>{error}</Text>
            <Pressable onPress={refresh} hitSlop={12} accessibilityRole="button">
              <Text style={styles.link}>Qayta urinish</Text>
            </Pressable>
          </View>
        ) : null}
      </ScrollView>
    </SafeAreaView>
  );
}
