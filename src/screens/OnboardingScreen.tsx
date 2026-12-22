import React, { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { Button } from '../components/ui';
import { colors } from '../theme';

const PAGES = [
  { title: 'Learn', body: 'Study questions topic by topic. Answers and explanations show as soon as you tap.' },
  { title: 'Practise CBT', body: 'Take timed JAMB, WAEC and NECO style papers, then review every question you missed.' },
  { title: 'Track your progress', body: 'Student profiles keep your scores, weak topics and saved questions private on this phone. No login, works offline.' },
];

export function OnboardingScreen({ onDone }: { onDone: () => void }) {
  const [i, setI] = useState(0);
  const last = i === PAGES.length - 1;
  return (
    <View style={styles.screen}>
      <Text style={styles.brand}>Exam Beast</Text>
      <View style={{ flex: 1, justifyContent: 'center', gap: 14 }}>
        <Text style={styles.title}>{PAGES[i].title}</Text>
        <Text style={styles.body}>{PAGES[i].body}</Text>
      </View>
      <View style={styles.dots}>
        {PAGES.map((_, k) => (
          <View key={k} style={[styles.dot, k === i && { backgroundColor: '#fff', width: 22 }]} />
        ))}
      </View>
      <Button
        label={last ? 'Get started' : 'Next'}
        onPress={() => (last ? onDone() : setI(i + 1))}
        style={{ backgroundColor: '#fff', borderColor: '#fff' }}
        textColor={colors.primaryDark}
      />
      {!last ? (
        <Text onPress={onDone} style={styles.skip}>
          Skip
        </Text>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.primaryDark, padding: 28, paddingTop: 70, paddingBottom: 40 },
  brand: { color: '#A7F3D0', fontSize: 18, fontWeight: '800', letterSpacing: 1 },
  title: { color: '#fff', fontSize: 38, fontWeight: '800' },
  body: { color: 'rgba(255,255,255,0.9)', fontSize: 18, lineHeight: 27 },
  dots: { flexDirection: 'row', gap: 8, marginBottom: 24 },
  dot: { width: 8, height: 8, borderRadius: 4, backgroundColor: 'rgba(255,255,255,0.4)' },
  skip: { color: 'rgba(255,255,255,0.8)', textAlign: 'center', marginTop: 18, fontWeight: '700' },
});
