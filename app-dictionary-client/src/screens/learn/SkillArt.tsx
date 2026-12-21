import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { Skill } from '../../api/learnApi';
import { INK, SERIF } from './learnUi';

const WAVE = [14, 30, 20, 46, 62, 38, 72, 50, 26, 58, 40, 66, 30, 18, 36];
const PLAYED = 6;

/** What one actually does in the skill, drawn small: a marked word, a playing voice, a word being placed, a formula. */
export default function SkillArt({ skill }: { skill: Skill }) {
  if (skill === 'READING') {
    return (
      <Text style={s.text} allowFontScaling={false} numberOfLines={3}>
        She found an <Text style={s.marked}> old </Text> map of the sea.
      </Text>
    );
  }
  if (skill === 'WRITING') {
    return (
      <View style={s.words}>
        <Word text="I" />
        <Word text="have" />
        <View style={s.slot} />
        <Word text="been" />
      </View>
    );
  }
  if (skill === 'GRAMMAR') {
    return (
      <View style={s.formulas}>
        <View style={s.formula}>
          <Word text="S" />
          <Text style={s.plus} allowFontScaling={false}>
            +
          </Text>
          <Word text="V2" dark />
        </View>
        <Text style={s.example} allowFontScaling={false} numberOfLines={1}>
          I <Text style={{ fontWeight: '900' }}>went</Text> home.
        </Text>
      </View>
    );
  }
  return (
    <View style={s.wave}>
      {WAVE.map((h, i) => (
        <View key={i} style={[s.bar, { height: h, opacity: i <= PLAYED ? 1 : 0.28 }]} />
      ))}
    </View>
  );
}

function Word({ text, dark }: { text: string; dark?: boolean }) {
  return (
    <View style={[s.word, dark && { backgroundColor: INK }]}>
      <Text style={[s.wordText, dark && { color: '#fff' }]} allowFontScaling={false}>
        {text}
      </Text>
    </View>
  );
}

const s = StyleSheet.create({
  text: { color: INK, fontFamily: SERIF, fontSize: 15.5, lineHeight: 23 },
  marked: { backgroundColor: '#fff', fontWeight: '700' },
  words: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  word: { backgroundColor: '#fff', borderRadius: 9, paddingHorizontal: 10, height: 34, justifyContent: 'center' },
  wordText: { color: INK, fontSize: 15, fontWeight: '700' },
  slot: { width: 38, height: 34, borderRadius: 9, borderWidth: 2, borderColor: INK, borderStyle: 'dashed' },
  formulas: { gap: 10 },
  formula: { flexDirection: 'row', alignItems: 'center', gap: 7 },
  plus: { color: INK, fontSize: 18, fontWeight: '800' },
  example: { color: INK, fontSize: 16, fontWeight: '500' },
  wave: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: 4 },
  bar: { flex: 1, borderRadius: 4, backgroundColor: INK },
});
