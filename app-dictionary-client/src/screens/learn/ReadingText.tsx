import React, { useEffect, useMemo, useRef, useState } from 'react';
import { ActivityIndicator, GestureResponderEvent, Modal, Pressable, ScrollView, StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import * as Clipboard from 'expo-clipboard';
import AsyncStorage from '@react-native-async-storage/async-storage';
import * as Speech from 'expo-speech';
import { Ionicons } from '@expo/vector-icons';
import { colors, themed } from '../../theme/colors';
import * as wordsApi from '../../api/wordsApi';
import { WordSuggestion } from '../../api/wordsApi';
import { speakEnglish } from '../../services/speech';
import { SERIF } from './learnUi';
import { grow, isWord, knownKey, lookUpForms, markKnown, rangeText, tokens, WordRange } from './phrases';

const TEXT_SIZES = [15, 17, 19, 21];
const SIZE_KEY = 'reading_size';
const DOUBLE_TAP_MS = 320;

/** The letter size the learner picked for texts, kept on the phone. */
function useTextSize() {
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

interface Picked {
  /** The paragraph's words and gaps, and which of them are picked. */
  toks: string[];
  range: WordRange;
  x: number;
  y: number;
}

/** The text with every English word answering a double tap; the picked words stay highlighted. */
export function TappableText({
  text,
  fontSize,
  active,
  onWord,
  known,
  onKnown,
}: {
  text: string;
  fontSize: number;
  active: WordRange | null;
  onWord: (p: Picked) => void;
  /** The learner's dictionary (english → uzbek); its words and word groups are marked. */
  known: Map<string, string>;
  /** One tap on a dictionary word: show its meaning. */
  onKnown: (p: Picked & { text: string }) => void;
}) {
  const last = useRef<{ key: string; at: number } | null>(null);
  // The meaning waits for a possible second tap: its window would otherwise catch that tap.
  const tipTimer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  useEffect(() => () => clearTimeout(tipTimer.current), []);
  const paragraphs = useMemo(() => text.split(/\n\s*\n/).map(tokens), [text]);
  const marks = useMemo(() => paragraphs.map((toks) => markKnown(toks, known)), [paragraphs, known]);
  const tap = (e: GestureResponderEvent, p: number, j: number) => {
    const key = `${p}-${j}`;
    clearTimeout(tipTimer.current);
    const now = Date.now();
    const prev = last.current;
    last.current = { key, at: now };
    const at = { toks: paragraphs[p], x: e.nativeEvent.pageX, y: e.nativeEvent.pageY };
    if (!prev || prev.key !== key || now - prev.at > DOUBLE_TAP_MS) {
      const mark = marks[p][j];
      if (mark) {
        tipTimer.current = setTimeout(() => onKnown({ ...at, range: { p, from: mark.from, to: mark.to }, text: mark.uz }), DOUBLE_TAP_MS);
      }
      return;
    }
    last.current = null;
    onWord({ ...at, range: { p, from: j, to: j } });
  };
  return (
    <>
      {paragraphs.map((toks, i) => (
        <Text key={i} style={[styles.paragraph, { fontSize, lineHeight: Math.round(fontSize * 1.7) }]}>
          {toks.map((t, j) => {
            const on = !!active && active.p === i && j >= active.from && j <= active.to;
            const style = on ? styles.wordOn : marks[i][j] ? styles.wordKnown : undefined;
            // The gaps inside a word group are painted too, so it reads as one piece.
            if (!isWord(t)) return style ? <Text key={j} style={style}>{t}</Text> : t;
            return (
              <Text key={j} onPress={(e) => tap(e, i, j)} style={style}>
                {t}
              </Text>
            );
          })}
        </Text>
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
function useWordActions() {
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
export function WordSheet({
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
            <Ionicons name={saved === 'yes' ? 'checkmark-circle' : 'add-circle'} size={20} color={saved === 'yes' ? colors.greenText : '#fff'} />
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

interface Props {
  text: string;
  number: number;
  total: number;
  questions: number;
  onQuestions: () => void;
}

/** A reading page: the text set like a book page, read aloud on request, with tap-to-translate words. */
export default function ReadingText({ text, number, total, questions, onQuestions }: Props) {
  const [size, setSize] = useTextSize();
  const actions = useWordActions();
  const [speaking, setSpeaking] = useState(false);
  const live = useRef(true);

  useEffect(() => {
    live.current = true;
    return () => {
      live.current = false;
      Speech.stop().catch(() => undefined);
    };
  }, []);

  const words = text.split(/\s+/).filter(Boolean).length;
  const minutes = Math.max(1, Math.round(words / 120));

  const toggleSpeech = async () => {
    await Speech.stop().catch(() => undefined);
    if (speaking) {
      setSpeaking(false);
      return;
    }
    setSpeaking(true);
    const done = () => {
      if (live.current) setSpeaking(false);
    };
    Speech.speak(text.replace(/\n+/g, ' '), {
      language: 'en-US',
      rate: 0.9,
      onDone: done,
      onStopped: done,
      onError: done,
    });
  };

  return (
    <View style={styles.page}>
      <View style={styles.meta}>
        <View style={styles.chip}>
          <Ionicons name="book" size={13} color={colors.indigoText} />
          <Text style={styles.chipText}>
            Matn {number} / {total}
          </Text>
        </View>
        <Text style={styles.metaText}>
          {words} so'z, taxminan {minutes} daqiqa
        </Text>
      </View>

      <View style={styles.tools}>
        <Pressable
          style={({ pressed }) => [styles.listen, speaking && styles.listenOn, pressed && { opacity: 0.85 }]}
          onPress={toggleSpeech}
          accessibilityRole="button"
        >
          <Ionicons name={speaking ? 'stop' : 'play'} size={16} color={speaking ? '#fff' : colors.primary} />
          <Text style={[styles.listenText, speaking && { color: '#fff' }]}>{speaking ? "To'xtatish" : 'Tinglash'}</Text>
        </Pressable>
        <View style={{ flex: 1 }} />
        <View style={styles.sizes}>
          <Pressable
            style={[styles.sizeBtn, size === 0 && styles.off]}
            disabled={size === 0}
            onPress={() => setSize(size - 1)}
            accessibilityLabel="Harfni kichraytirish"
          >
            <Text style={[styles.sizeText, { fontSize: 12 }]}>A</Text>
          </Pressable>
          <Pressable
            style={[styles.sizeBtn, size === TEXT_SIZES.length - 1 && styles.off]}
            disabled={size === TEXT_SIZES.length - 1}
            onPress={() => setSize(size + 1)}
            accessibilityLabel="Harfni kattalashtirish"
          >
            <Text style={[styles.sizeText, { fontSize: 17 }]}>A</Text>
          </Pressable>
        </View>
      </View>

      <View style={styles.sheetPaper}>
        <TappableText text={text} fontSize={TEXT_SIZES[size]} active={actions.active} onWord={actions.onWord} known={actions.known} onKnown={actions.onKnown} />
      </View>

      <View style={styles.hint}>
        <Ionicons name="finger-print" size={15} color={colors.textMuted} />
        <Text style={styles.hintText}>Sariq so'zlar lug'atingizda bor: bir marta bosing, tarjimasi chiqadi. Istalgan so'zni ikki marta bossangiz, tarjima qilish yoki nusxa olish mumkin. Birikma uchun menyudagi strelkalar bilan qo'shni so'zlarni qo'shing.</Text>
      </View>

      <Pressable style={({ pressed }) => [styles.more, pressed && { opacity: 0.88 }]} onPress={onQuestions}>
        <Text style={styles.moreText}>Savollarga o'tish</Text>
        <View style={styles.moreCount}>
          <Text style={styles.moreCountText}>{questions}</Text>
        </View>
      </Pressable>

      {actions.elements}
    </View>
  );
}

/** The text above the questions, folded by default, so the learner can check it without leaving the questions. */
export function TextPeek({ text }: { text: string }) {
  const [open, setOpen] = useState(false);
  const [size] = useTextSize();
  const actions = useWordActions();
  return (
    <View style={styles.peek}>
      <Pressable style={styles.peekHead} onPress={() => setOpen(!open)} accessibilityState={{ expanded: open }}>
        <Ionicons name="document-text" size={18} color={colors.primary} />
        <Text style={styles.peekTitle}>{open ? 'Matnni yopish' : "Matnni ko'rish"}</Text>
        <Ionicons name={open ? 'chevron-up' : 'chevron-down'} size={18} color={colors.textMuted} />
      </Pressable>
      {open ? (
        <ScrollView style={styles.peekBody} contentContainerStyle={{ padding: 14, gap: 12 }} nestedScrollEnabled>
          <TappableText text={text} fontSize={TEXT_SIZES[Math.max(0, size - 1)]} active={actions.active} onWord={actions.onWord} known={actions.known} onKnown={actions.onKnown} />
        </ScrollView>
      ) : null}
      {actions.elements}
    </View>
  );
}

const styles = themed(() =>
  StyleSheet.create({
    page: { gap: 14 },
    meta: { flexDirection: 'row', alignItems: 'center', gap: 10 },
    chip: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 6,
      paddingHorizontal: 10,
      paddingVertical: 5,
      borderRadius: 999,
      backgroundColor: colors.indigoBg,
    },
    chipText: { color: colors.indigoText, fontSize: 12.5, fontWeight: '800' },
    metaText: { color: colors.textMuted, fontSize: 13 },
    tools: { flexDirection: 'row', alignItems: 'center', gap: 10 },
    listen: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 8,
      paddingHorizontal: 16,
      paddingVertical: 10,
      borderRadius: 999,
      borderWidth: 1.5,
      borderColor: colors.primary,
    },
    listenOn: { backgroundColor: colors.primary },
    listenText: { color: colors.primary, fontSize: 14, fontWeight: '800' },
    sizes: {
      flexDirection: 'row',
      alignItems: 'center',
      padding: 3,
      borderRadius: 999,
      borderWidth: 1,
      borderColor: colors.border,
      backgroundColor: colors.surface,
    },
    sizeBtn: {
      width: 40,
      height: 34,
      alignItems: 'center',
      justifyContent: 'center',
      borderRadius: 999,
    },
    sizeText: { color: colors.text, fontWeight: '800', fontFamily: SERIF },
    off: { opacity: 0.3 },
    sheetPaper: {
      gap: 16,
      paddingHorizontal: 20,
      paddingVertical: 22,
      borderRadius: 22,
      borderWidth: 1,
      borderColor: colors.border,
      backgroundColor: colors.surface,
    },
    paragraph: { color: colors.text, fontFamily: SERIF },
    wordOn: { backgroundColor: colors.amberBg, color: colors.amberText },
    wordKnown: {
      backgroundColor: `${colors.amberText}22`,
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
    hint: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 8,
      paddingHorizontal: 4,
    },
    hintText: {
      flex: 1,
      color: colors.textMuted,
      fontSize: 12.5,
      lineHeight: 17,
    },
    more: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'center',
      gap: 10,
      paddingVertical: 15,
      borderRadius: 16,
      backgroundColor: colors.primary,
    },
    moreText: { color: '#fff', fontSize: 16, fontWeight: '800' },
    moreCount: {
      minWidth: 26,
      height: 26,
      paddingHorizontal: 6,
      borderRadius: 13,
      alignItems: 'center',
      justifyContent: 'center',
      backgroundColor: 'rgba(255,255,255,0.22)',
    },
    moreCountText: { color: '#fff', fontSize: 13, fontWeight: '800' },
    peek: {
      borderRadius: 18,
      borderWidth: 1,
      borderColor: `${colors.primary}44`,
      backgroundColor: colors.surface,
      overflow: 'hidden',
    },
    peekHead: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 10,
      paddingHorizontal: 14,
      paddingVertical: 13,
    },
    peekTitle: { flex: 1, color: colors.text, fontSize: 15, fontWeight: '800' },
    peekBody: {
      maxHeight: 280,
      borderTopWidth: 1,
      borderTopColor: colors.border,
    },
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
    uzbek: { color: colors.primary, fontSize: 20, fontWeight: '800' },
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
      paddingVertical: 14,
      borderRadius: 16,
      backgroundColor: colors.primary,
    },
    saved: { backgroundColor: colors.greenBg },
    saveText: { color: '#fff', fontSize: 15, fontWeight: '800' },
  }),
);
