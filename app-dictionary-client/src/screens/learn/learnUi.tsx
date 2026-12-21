import React, { useEffect, useRef } from 'react';
import { AccessibilityInfo, Animated, Easing, Platform, Pressable, PressableProps, StyleProp, StyleSheet, Text, View, ViewStyle } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { colors, themed } from '../../theme/colors';
import { LessonSummary, Skill } from '../../api/learnApi';

/** The logo's colours, the same in both themes: the steps already taken are lime on indigo. */
export const LIME = '#CDFF3F';
export const INDIGO = '#4F46E5';
export const INK = '#16133A';

/** The flat colour of a skill's own surfaces. Ink text reads on all of them, so they do not change with the theme. */
export const SKILL_FILL: Record<Skill, string> = {
  READING: '#FFB08F',
  LISTENING: '#93CEFF',
  SPEAKING: '#FFC9DE',
  WRITING: '#FFD75E',
  GRAMMAR: '#C6B8FF',
};

export type IconName = keyof typeof Ionicons.glyphMap;
/** One drawn icon per skill, same family and weight everywhere in the course. */
export const SKILL_ICON: Record<Skill, IconName> = {
  READING: 'book',
  LISTENING: 'headset',
  SPEAKING: 'mic',
  WRITING: 'create',
  GRAMMAR: 'extension-puzzle',
};

/** What to call a lesson: reading and listening are known by their texts, the rest by their title. */
export function lessonText(l: Pick<LessonSummary, 'skill' | 'topic' | 'title'>): { title: string; sub: string } {
  if (l.skill === 'READING' || l.skill === 'LISTENING') {
    const [first, ...rest] = l.topic.replace(/,?\s*\.\.\.$/, '').split(', ');
    return { title: first, sub: rest.join(', ') };
  }
  return { title: l.title, sub: l.skill === 'WRITING' ? l.topic : '' };
}

/** The pass mark of a lesson (kept in step with the server). */
export const PASS_MARK = 70;

/** A tinted block holding an icon. */
export function IconBadge({ name, tone, size = 44 }: { name: IconName; tone: string; size?: number }) {
  return (
    <View style={[styles.badge, { width: size, height: size, borderRadius: size * 0.3, backgroundColor: `${tone}22` }]}>
      <Ionicons name={name} size={Math.round(size * 0.48)} color={tone} />
    </View>
  );
}

/** A thin rounded progress bar. `mark` draws a tick at a percentage (the pass mark). */
export function Bar({ pct, tone = colors.primary, height = 6, mark, style }: { pct: number; tone?: string; height?: number; mark?: number; style?: ViewStyle }) {
  const p = Math.max(0, Math.min(100, pct));
  return (
    <View style={[styles.track, { height, borderRadius: height / 2 }, style]}>
      <View style={{ width: `${p}%`, height, borderRadius: height / 2, backgroundColor: tone }} />
      {mark !== undefined && <View style={[styles.mark, { left: `${mark}%`, height: height + 6, top: -3 }]} />}
    </View>
  );
}

export function SectionTitle({ children, right }: { children: string; right?: React.ReactNode }) {
  return (
    <View style={styles.sectionRow}>
      <Text style={styles.section}>{children}</Text>
      {right}
    </View>
  );
}

/** The reading face used for texts and writing tasks, as on the website. */
export const SERIF = Platform.OS === 'ios' ? 'Georgia' : 'serif';

/** Progress segments; `marks[i]` colours a checked step green (true) or red (false). */
export function Steps({ total, index, marks, style }: { total: number; index: number; marks?: (boolean | undefined)[]; style?: ViewStyle }) {
  return (
    <View style={[styles.segs, style]}>
      {Array.from({ length: total }, (_, i) => {
        const m = marks?.[i];
        const bg = m === true ? colors.secondary : m === false ? colors.danger : i < index ? colors.primary : i === index ? `${colors.primary}66` : colors.border;
        return <View key={i} style={[styles.seg, { backgroundColor: bg }]} />;
      })}
    </View>
  );
}

/** Status bar icons for a coloured header. Where the system keeps its own strip above the app, they follow the theme instead. */
export function CourseStatusBar({ style }: { style: 'light' | 'dark' }) {
  const { top } = useSafeAreaInsets();
  return <StatusBar style={top > 0 ? style : 'auto'} />;
}

/** A pressable that gives way slightly under the finger. */
export function Tap({ style, children, ...rest }: Omit<PressableProps, 'style' | 'children'> & { style?: StyleProp<ViewStyle>; children: React.ReactNode }) {
  const scale = useRef(new Animated.Value(1)).current;
  const to = (toValue: number) => Animated.spring(scale, { toValue, speed: 40, bounciness: 0, useNativeDriver: true }).start();
  return (
    <Pressable accessibilityRole="button" {...rest} onPressIn={() => to(0.97)} onPressOut={() => to(1)}>
      <Animated.View style={[style, { transform: [{ scale }] }]}>{children}</Animated.View>
    </Pressable>
  );
}

interface StairsProps {
  /** How much of each step is climbed, 0 to 1. */
  parts: number[];
  height: number;
  labels?: string[];
  /** The step one stands on. */
  current?: number;
}

/** A flight of steps on indigo, the course's own way of showing how far one has come. The lime rises once, when it appears. */
export function Stairs({ parts, height, labels, current }: StairsProps) {
  const rise = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    let live = true;
    AccessibilityInfo.isReduceMotionEnabled().then((still) => {
      if (!live) return;
      if (still) rise.setValue(1);
      else Animated.timing(rise, { toValue: 1, duration: 700, delay: 120, easing: Easing.out(Easing.cubic), useNativeDriver: true }).start();
    });
    return () => {
      live = false;
    };
  }, [rise]);
  return (
    <View style={styles.stairs}>
      {parts.map((p, i) => {
        const h = (height * (i + 1)) / parts.length;
        return (
          <View key={i} style={styles.stairCol}>
            {labels ? <Text style={[styles.stairLabel, i === current && styles.stairLabelOn]}>{labels[i]}</Text> : null}
            <View style={[styles.stair, { height: h }]}>
              <Animated.View style={{ height: h * p, backgroundColor: LIME, transformOrigin: 'bottom', transform: [{ scaleY: rise }] }} />
            </View>
          </View>
        );
      })}
    </View>
  );
}

/** The one next thing to do, always lime. */
export function NextCard({ icon, label, title, onPress }: { icon: IconName; label: string; title: string; onPress: () => void }) {
  return (
    <Tap style={styles.next} onPress={onPress}>
      <View style={styles.nextIcon}>
        <Ionicons name={icon} size={22} color={LIME} />
      </View>
      <View style={{ flex: 1 }}>
        <Text style={styles.nextLabel}>{label}</Text>
        <Text style={styles.nextTitle} numberOfLines={2}>
          {title}
        </Text>
      </View>
      <Ionicons name="play" size={22} color={INK} />
    </Tap>
  );
}

/** Shared surface for the course screens: flat, hairline border, no drop shadow. */
export const courseStyles = themed(() =>
  StyleSheet.create({
    surface: { backgroundColor: colors.surface, borderRadius: 20, borderWidth: 1, borderColor: colors.border },
    rowDivider: { borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: colors.border },
  }),
);

const styles = themed(() =>
  StyleSheet.create({
    stairs: { flexDirection: 'row', alignItems: 'flex-end' },
    stairCol: { flex: 1 },
    stairLabel: { color: 'rgba(255,255,255,0.75)', fontSize: 14, fontWeight: '700', textAlign: 'center', marginBottom: 5 },
    stairLabelOn: { color: '#fff', fontWeight: '900' },
    stair: { justifyContent: 'flex-end', backgroundColor: 'rgba(255,255,255,0.16)' },
    next: { flexDirection: 'row', alignItems: 'center', gap: 14, minHeight: 76, padding: 14, paddingRight: 18, borderRadius: 20, backgroundColor: LIME },
    nextIcon: { width: 46, height: 46, borderRadius: 14, alignItems: 'center', justifyContent: 'center', backgroundColor: INK },
    nextLabel: { color: INK, opacity: 0.75, fontSize: 13, fontWeight: '600' },
    nextTitle: { color: INK, fontSize: 17, lineHeight: 22, fontWeight: '800', letterSpacing: -0.2 },
    badge: { alignItems: 'center', justifyContent: 'center' },
    segs: { flexDirection: 'row', gap: 2 },
    seg: { flex: 1, height: 6, borderRadius: 99 },
    track: { backgroundColor: colors.border, overflow: 'visible' },
    mark: { position: 'absolute', width: 2, backgroundColor: colors.textMuted, opacity: 0.6, borderRadius: 1 },
    sectionRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: 28, marginBottom: 12 },
    section: { color: colors.text, fontSize: 18, fontWeight: '800', letterSpacing: -0.2 },
  }),
);
