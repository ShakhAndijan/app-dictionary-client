import React, { memo, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { ActivityIndicator, GestureResponderEvent, LayoutChangeEvent, Modal, Pressable, StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import * as Clipboard from 'expo-clipboard';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { Ionicons } from '@expo/vector-icons';
import { colors, currentTheme, themed } from '../../theme/colors';
import * as wordsApi from '../../api/wordsApi';
import { WordSuggestion } from '../../api/wordsApi';
import { speakEnglish } from '../../services/speech';
import { INK, LIME, SERIF, SKILL_FILL } from './learnUi';
import { grow, isWord, knownKey, lookUpForms, Mark, markKnown, rangeText, tokens, WordRange } from './phrases';

export const TEXT_SIZES = [15, 17, 19, 21];
const SIZE_KEY = 'reading_size';
const DOUBLE_TAP_MS = 320;

/** The letter size the learner picked for texts, kept on the phone. */
export function useTextSize() {
  const [size, setSize] = useState(1);
  useEffect(() => {
    AsyncStorage.getItem(SIZE_KEY)
      .then((v) => {
        const n = Number(v ?? 1);
        if (TEXT_SIZES[n]) setSize(n);
      })
      .catch(() => undefined);
  }, []);
  const change = (n: number) => {
    setSize(n);
    AsyncStorage.setItem(SIZE_KEY, String(n)).catch(() => undefined);
  };
  return [size, change] as const;
}

export interface Picked {
  /** The paragraph's words and gaps, and which of them are picked. */
  toks: string[];
  range: WordRange;
  x: number;
  y: number;
}

/** Characters start..end of paragraph `p`. */
export interface Span {
  p: number;
  start: number;
  end: number;
}

interface ParagraphProps {
  p: number;
  toks: string[];
  marks: (Mark | null)[];
  fontSize: number;
  active: WordRange | null;
  spoken: Span | null;
  onTap: (e: GestureResponderEvent, p: number, j: number) => void;
  onPlace?: (p: number, y: number, height: number) => void;
}

/** Long texts hold hundreds of words, so only the paragraph that changed is drawn again. */
const Paragraph = memo(function Paragraph({ p, toks, marks, fontSize, active, spoken, onTap, onPlace }: ParagraphProps) {
  let at = 0;
  return (
    <Text
      style={[styles.paragraph, { fontSize, lineHeight: Math.round(fontSize * 1.7) }]}
      onLayout={onPlace ? (e: LayoutChangeEvent) => onPlace(p, e.nativeEvent.layout.y, e.nativeEvent.layout.height) : undefined}
    >
      {toks.map((t, j) => {
        const start = at;
        at += t.length;
        const said = !!spoken && start >= spoken.start && start < spoken.end;
        const on = !!active && j >= active.from && j <= active.to;
        const style = on ? styles.wordOn : said || marks[j] ? [marks[j] && styles.wordKnown, said && styles.said] : undefined;
        // The gaps inside a word group are painted too, so it reads as one piece.
        if (!isWord(t)) return style ? <Text key={j} style={style}>{t}</Text> : t;
        return (
          <Text key={j} onPress={(e) => onTap(e, p, j)} style={style}>
            {t}
          </Text>
        );
      })}
    </Text>
  );
});

/** The text with every English word answering a double tap; the picked words stay highlighted. */
export function TappableText({
  text,
  fontSize,
  active,
  spoken = null,
  onWord,
  known,
  onKnown,
  onPlace,
}: {
  text: string;
  fontSize: number;
  active: WordRange | null;
  /** The sentence being read aloud. */
  spoken?: Span | null;
  onWord: (p: Picked) => void;
  /** The learner's dictionary (english → uzbek); its words and word groups are marked. */
  known: Map<string, string>;
  /** One tap on a dictionary word: show its meaning. */
  onKnown: (p: Picked & { text: string }) => void;
  /** Where each paragraph landed, for scrolling to the sentence being read. */
  onPlace?: (p: number, y: number, height: number) => void;
}) {
  const last = useRef<{ key: string; at: number } | null>(null);
  // The meaning waits for a possible second tap: its window would otherwise catch that tap.
  const tipTimer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  useEffect(() => () => clearTimeout(tipTimer.current), []);
  const paragraphs = useMemo(() => text.split(/\n\s*\n/).map(tokens), [text]);
  const marks = useMemo(() => paragraphs.map((toks) => markKnown(toks, known)), [paragraphs, known]);
  // Read through a ref, so the paragraphs keep the same handler from one render to the next.
  const now = useRef({ paragraphs, marks, onWord, onKnown });
  useEffect(() => {
    now.current = { paragraphs, marks, onWord, onKnown };
  });
  const tap = useCallback((e: GestureResponderEvent, p: number, j: number) => {
    const key = `${p}-${j}`;
    clearTimeout(tipTimer.current);
    const time = Date.now();
    const prev = last.current;
    last.current = { key, at: time };
    const at = { toks: now.current.paragraphs[p], x: e.nativeEvent.pageX, y: e.nativeEvent.pageY };
    if (!prev || prev.key !== key || time - prev.at > DOUBLE_TAP_MS) {
      const mark = now.current.marks[p][j];
      if (mark) {
        tipTimer.current = setTimeout(() => now.current.onKnown({ ...at, range: { p, from: mark.from, to: mark.to }, text: mark.uz }), DOUBLE_TAP_MS);
      }
      return;
    }
    last.current = null;
    now.current.onWord({ ...at, range: { p, from: j, to: j } });
  }, []);
  return (
    <>
      {paragraphs.map((toks, i) => (
        <Paragraph
          key={i}
          p={i}
          toks={toks}
          marks={marks[i]}
          fontSize={fontSize}
          active={active?.p === i ? active : null}
          spoken={spoken?.p === i ? spoken : null}
          onTap={tap}
          onPlace={onPlace}
        />
      ))}
    </>
  );
}

/** The learner's own words (english → uzbek), shared by the reading pages and reloaded after a while. */
let knownWords: Promise<Map<string, string>> | null = null;
let knownAt = 0;
function loadKnown() {
  if (knownWords && Date.now() - knownAt > 120_000) knownWords = null;
  if (!knownWords) {
    knownAt = Date.now();
    knownWords = wordsApi
      .getWords()
      .then((list) => new Map(list.map((w) => [knownKey(w.english), w.uzbek] as [string, string])))
      .catch(() => {
        knownWords = null;
        return new Map<string, string>();
      });
  }
  return knownWords;
}

function useKnownWords() {
  const [map, setMap] = useState<Map<string, string>>(new Map());
  useEffect(() => {
    let live = true;
    loadKnown().then((m) => live && setMap(new Map(m)));
    return () => {
      live = false;
    };
  }, []);
  const add = (english: string, uzbek: string) => {
    loadKnown().then((m) => {
      m.set(knownKey(english), uzbek);
      setMap(new Map(m));
    });
  };
  return { map, add };
}

/**
 * What a double-tapped word offers: a small menu next to it with "Tarjima" (opens the translation sheet)
 * and "Nusxa olish" (copies it), and arrows that add the neighbouring words, for phrases like "get up".
 * Returns the props for TappableText and the elements to render.
 */
export function useWordActions() {
  const [picked, setPicked] = useState<Picked | null>(null);
  const [word, setWord] = useState<{ text: string; range: WordRange } | null>(null);
  const [copied, setCopied] = useState(false);
  const { width, height } = useWindowDimensions();
  const { map, add } = useKnownWords();
  const [tip, setTip] = useState<(Picked & { text: string }) | null>(null);
  useEffect(() => {
    if (!tip) return;
    const t = setTimeout(() => setTip(null), 2600);
    return () => clearTimeout(t);
  }, [tip]);
  const TIP_W = 220;
  const tipLeft = tip ? Math.min(Math.max(tip.x - TIP_W / 2, 12), width - TIP_W - 12) : 0;
  const tipTop = tip ? (tip.y > 110 ? tip.y - 82 : tip.y + 26) : 0;

  const pickedText = picked ? rangeText(picked.toks, picked.range) : '';
  const wider = (side: -1 | 1) => (picked ? grow(picked.toks, picked.range, side) : null);
  const widen = (side: -1 | 1) => {
    const range = wider(side);
    if (!picked || !range) return;
    setCopied(false);
    setPicked({ ...picked, range });
  };

  const copy = async () => {
    if (!picked) return;
    try {
      await Clipboard.setStringAsync(pickedText);
      setCopied(true);
      setTimeout(() => setPicked(null), 700);
    } catch {
      setPicked(null);
    }
  };

  const MENU_W = 264;
  const MENU_H = 112;
  const left = picked ? Math.min(Math.max(picked.x - MENU_W / 2, 12), width - MENU_W - 12) : 0;
  const top = picked ? (picked.y > MENU_H + 60 ? picked.y - MENU_H - 22 : Math.min(picked.y + 26, height - MENU_H - 20)) : 0;

  const elements = (
    <>
      <Modal visible={!!picked} transparent animationType="fade" onRequestClose={() => setPicked(null)} statusBarTranslucent>
        <Pressable style={StyleSheet.absoluteFill} onPress={() => setPicked(null)} accessibilityLabel="Yopish" />
        <View style={[styles.menu, { left, top, width: MENU_W }]} accessibilityRole="menu">
          <View style={styles.pickRow}>
            <WidenButton side={-1} disabled={!wider(-1)} onPress={() => widen(-1)} />
            <Text style={styles.pickText} numberOfLines={2} accessibilityLiveRegion="polite">
              {pickedText}
            </Text>
            <WidenButton side={1} disabled={!wider(1)} onPress={() => widen(1)} />
          </View>
          <View style={styles.menuRow}>
            <Pressable
              style={({ pressed }) => [styles.menuItem, pressed && styles.menuPressed]}
              accessibilityRole="menuitem"
              onPress={() => {
                if (picked) setWord({ text: pickedText, range: picked.range });
                setPicked(null);
              }}
            >
              <Ionicons name="language" size={18} color={colors.primary} />
              <Text style={styles.menuText}>Tarjima</Text>
            </Pressable>
            <View style={styles.menuSep} />
            <Pressable style={({ pressed }) => [styles.menuItem, pressed && styles.menuPressed]} accessibilityRole="menuitem" onPress={copy}>
              <Ionicons name={copied ? 'checkmark' : 'copy-outline'} size={18} color={copied ? colors.greenText : colors.primary} />
              <Text style={styles.menuText}>{copied ? 'Nusxa olindi' : 'Nusxa olish'}</Text>
            </Pressable>
          </View>
        </View>
      </Modal>
      <Modal visible={!!tip} transparent animationType="fade" onRequestClose={() => setTip(null)} statusBarTranslucent>
        <Pressable style={StyleSheet.absoluteFill} onPress={() => setTip(null)} accessibilityLabel="Yopish" />
        <View style={[styles.tip, { left: tipLeft, top: tipTop, width: TIP_W }]} accessibilityLiveRegion="polite">
          <Text style={styles.tipLabel}>Lug'atingizda</Text>
          <Text style={styles.tipText}>{tip?.text}</Text>
        </View>
      </Modal>
      <WordSheet word={word?.text ?? null} onClose={() => setWord(null)} onSaved={add} />
    </>
  );

  return {
    active: picked?.range ?? tip?.range ?? word?.range ?? null,
    onWord: (p: Picked) => {
      setTip(null);
      setCopied(false);
      setPicked(p);
    },
    known: map,
    onKnown: setTip,
    elements,
  };
}

/** Adds the word on the left or on the right to the picked ones. */
function WidenButton({ side, disabled, onPress }: { side: -1 | 1; disabled: boolean; onPress: () => void }) {
  return (
    <Pressable
      style={({ pressed }) => [styles.pickBtn, disabled && styles.off, pressed && styles.menuPressed]}
      disabled={disabled}
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={side < 0 ? "Chapdagi so'zni qo'shish" : "O'ngdagi so'zni qo'shish"}
    >
      {side > 0 ? <Ionicons name="add" size={16} color={colors.primary} /> : null}
      <Ionicons name={side < 0 ? 'chevron-back' : 'chevron-forward'} size={20} color={colors.primary} />
      {side < 0 ? <Ionicons name="add" size={16} color={colors.primary} /> : null}
    </Pressable>
  );
}

async function lookUp(word: string): Promise<WordSuggestion | null> {
  for (const form of lookUpForms(word)) {
    try {
      const s = await wordsApi.suggestWord({ english: form });
      if (s && (s.uzbek || s.definition)) return { ...s, english: s.english || form };
    } catch {
      // try the next form
    }
  }
  return null;
}

/** A bottom sheet with the translation of a tapped word, its sound and a button to keep it in the dictionary. */
function WordSheet({
  word,
  onClose,
  onSaved,
}: {
  word: string | null;
  onClose: () => void;
  onSaved?: (english: string, uzbek: string) => void;
}) {
  const [info, setInfo] = useState<WordSuggestion | null>(null);
  const [state, setState] = useState<'loading' | 'ready' | 'missing'>('loading');
  const [saved, setSaved] = useState<'no' | 'busy' | 'yes' | 'error'>('no');

  useEffect(() => {
    if (!word) return;
    let live = true;
    setInfo(null);
    setState('loading');
    setSaved('no');
    lookUp(word).then((s) => {
      if (!live) return;
      setInfo(s);
      setState(s ? 'ready' : 'missing');
    });
    return () => {
      live = false;
    };
  }, [word]);

  const head = info?.english || word?.toLowerCase() || '';
  const save = async () => {
    if (!info?.uzbek || saved === 'busy' || saved === 'yes') return;
    setSaved('busy');
    try {
      await wordsApi.addWord({
        english: head,
        uzbek: info.uzbek,
        definition: info.definition ?? undefined,
      });
      setSaved('yes');
      onSaved?.(head, info.uzbek);
    } catch {
      setSaved('error');
    }
  };

  return (
    <Modal visible={!!word} transparent animationType="slide" onRequestClose={onClose} statusBarTranslucent>
      <Pressable style={styles.backdrop} onPress={onClose} accessibilityLabel="Yopish" />
      <View style={styles.sheet}>
        <View style={styles.grip} />
        <View style={styles.sheetHead}>
          <View style={{ flex: 1 }}>
            <Text style={styles.sheetWord}>{head}</Text>
            {info?.phonetic ? <Text style={styles.phonetic}>{info.phonetic}</Text> : null}
          </View>
          <Pressable
            style={styles.round}
            onPress={() => speakEnglish(head)}
            onLongPress={() => speakEnglish(head, true)}
            accessibilityLabel="Talaffuzni eshitish"
          >
            <Ionicons name="volume-high" size={22} color={colors.primary} />
          </Pressable>
        </View>

        {state === 'loading' ? (
          <View style={styles.sheetBody}>
            <ActivityIndicator color={colors.primary} />
          </View>
        ) : state === 'missing' ? (
          <Text style={styles.missing}>Tarjima topilmadi.</Text>
        ) : (
          <View style={{ gap: 10 }}>
            {info?.uzbek ? <Text style={styles.uzbek}>{info.uzbek}</Text> : null}
            {info?.definition ? <Text style={styles.definition}>{info.definition}</Text> : null}
            {info?.example ? <Text style={styles.example}>“{info.example}”</Text> : null}
          </View>
        )}

        {state === 'ready' && info?.uzbek ? (
          <Pressable
            style={({ pressed }) => [styles.save, saved === 'yes' && styles.saved, pressed && { opacity: 0.85 }]}
            onPress={save}
            disabled={saved === 'busy' || saved === 'yes'}
          >
            <Ionicons name={saved === 'yes' ? 'checkmark-circle' : 'add-circle'} size={20} color={saved === 'yes' ? colors.greenText : INK} />
            <Text style={[styles.saveText, saved === 'yes' && { color: colors.greenText }]}>
              {saved === 'busy'
                ? 'Saqlanmoqda…'
                : saved === 'yes'
                  ? "Lug'atingizga qo'shildi"
                  : saved === 'error'
                    ? "Qo'shilmadi, qayta urinish"
                    : "Lug'atga qo'shish"}
            </Text>
          </Pressable>
        ) : null}
      </View>
    </Modal>
  );
}

const styles = themed(() =>
  StyleSheet.create({
    off: { opacity: 0.3 },
    paragraph: { color: colors.text, fontFamily: SERIF },
    wordOn: currentTheme() === 'dark' ? { backgroundColor: LIME, color: INK } : { backgroundColor: INK, color: '#fff' },
    said: { backgroundColor: `${SKILL_FILL.READING}${currentTheme() === 'dark' ? '40' : '80'}` },
    wordKnown: {
      backgroundColor: currentTheme() === 'dark' ? '#EAB30840' : '#FFE58A',
      textDecorationLine: 'underline',
      textDecorationStyle: 'dotted',
      textDecorationColor: '#eab308',
    },
    tip: {
      position: 'absolute',
      alignItems: 'center',
      gap: 1,
      paddingHorizontal: 12,
      paddingVertical: 8,
      borderRadius: 12,
      backgroundColor: '#fef3c7',
      shadowColor: '#000',
      shadowOpacity: 0.2,
      shadowRadius: 14,
      shadowOffset: { width: 0, height: 6 },
      elevation: 8,
    },
    tipLabel: { color: '#a16207', fontSize: 11, fontWeight: '700' },
    tipText: { color: '#78350f', fontSize: 15, fontWeight: '800', textAlign: 'center' },
    backdrop: { flex: 1, backgroundColor: 'rgba(0,0,0,0.35)' },
    menuRow: { flexDirection: 'row', alignItems: 'center' },
    pickRow: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 4,
      minHeight: 48,
      marginBottom: 4,
      borderBottomWidth: 1,
      borderBottomColor: colors.border,
    },
    pickBtn: { flexDirection: 'row', width: 48, height: 44, alignItems: 'center', justifyContent: 'center', borderRadius: 12 },
    pickText: { flex: 1, color: colors.text, fontSize: 16, lineHeight: 20, fontWeight: '700', fontFamily: SERIF, textAlign: 'center' },
    menu: {
      position: 'absolute',
      padding: 4,
      borderRadius: 16,
      borderWidth: 1,
      borderColor: colors.border,
      backgroundColor: colors.surface,
      shadowColor: '#000',
      shadowOpacity: 0.22,
      shadowRadius: 18,
      shadowOffset: { width: 0, height: 8 },
      elevation: 10,
    },
    menuItem: {
      flex: 1,
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'center',
      gap: 7,
      paddingVertical: 12,
      borderRadius: 12,
    },
    menuPressed: { backgroundColor: colors.indigoBg },
    menuText: { color: colors.text, fontSize: 14.5, fontWeight: '800' },
    menuSep: { width: 1, height: 24, backgroundColor: colors.border },
    sheet: {
      gap: 16,
      paddingHorizontal: 22,
      paddingTop: 10,
      paddingBottom: 34,
      borderTopLeftRadius: 26,
      borderTopRightRadius: 26,
      backgroundColor: colors.surface,
    },
    grip: {
      alignSelf: 'center',
      width: 40,
      height: 5,
      borderRadius: 3,
      backgroundColor: colors.border,
      marginBottom: 4,
    },
    sheetHead: { flexDirection: 'row', alignItems: 'center', gap: 12 },
    sheetWord: {
      color: colors.text,
      fontSize: 28,
      fontWeight: '800',
      fontFamily: SERIF,
    },
    phonetic: { color: colors.textMuted, fontSize: 15, marginTop: 2 },
    round: {
      width: 46,
      height: 46,
      borderRadius: 23,
      alignItems: 'center',
      justifyContent: 'center',
      backgroundColor: colors.indigoBg,
    },
    sheetBody: { paddingVertical: 18, alignItems: 'center' },
    uzbek: { color: colors.text, fontSize: 20, fontWeight: '800' },
    definition: { color: colors.text, fontSize: 15, lineHeight: 22 },
    example: {
      color: colors.textMuted,
      fontSize: 14.5,
      lineHeight: 21,
      fontStyle: 'italic',
      fontFamily: SERIF,
    },
    missing: { color: colors.textMuted, fontSize: 15, paddingVertical: 8 },
    save: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'center',
      gap: 8,
      paddingVertical: 15,
      borderRadius: 16,
      backgroundColor: LIME,
    },
    saved: { backgroundColor: colors.greenBg },
    saveText: { color: INK, fontSize: 15, fontWeight: '800' },
  }),
);
