import React, { useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import { Button } from '../components/ui';
import { setMeta } from '../db';
import { setReminder } from '../reminders';
import { colors, sheet } from '../theme';

const PAGES = [
  { title: 'Learn', body: 'Study questions topic by topic. Answers and explanations show as soon as you tap.' },
  { title: 'Practise CBT', body: 'Take timed JAMB, WAEC and NECO style papers, then review every question you missed.' },
  { title: 'Track your progress', body: 'Student profiles keep your scores, weak topics and saved questions private on this phone. No login, works offline.' },
];

const EXAM_CHOICES = ['JAMB', 'WAEC', 'NECO'];
const DAILY = [10, 20, 30];
const TIMES: { label: string; hour: number | null }[] = [
  { label: '6 AM', hour: 6 },
  { label: '12 PM', hour: 12 },
  { label: '5 PM', hour: 17 },
  { label: '8 PM', hour: 20 },
  { label: 'Not now', hour: null },
];

export function OnboardingScreen({ onDone }: { onDone: () => void }) {
  const [i, setI] = useState(0);
  const [exams, setExams] = useState<string[]>([]);
  const [daily, setDaily] = useState(20);
  const [hour, setHour] = useState<number | null>(null);
  const setup = i === PAGES.length; // last page: set up your study
  const last = setup;

  const finish = async () => {
    try {
      await setMeta('goal_exams', exams.join(','));
      await setMeta('goal_daily', String(daily));
      if (hour !== null) await setReminder(hour, 'push', 0);
    } catch {
      // setup is optional, never block the student
    }
    onDone();
  };

  const Chip = ({ label, on, onPress }: { label: string; on: boolean; onPress: () => void }) => (
    <Pressable onPress={onPress} style={[styles.chip, on && styles.chipOn]}>
      <Text style={[styles.chipText, on && { color: colors.primaryDark }]}>{label}</Text>
    </Pressable>
  );
  return (
    <View style={styles.screen}>
      <Text style={styles.brand}>Exam Beast</Text>
      {setup ? (
        <View style={{ flex: 1, justifyContent: 'center', gap: 12 }}>
          <Text style={styles.title}>Set up your study</Text>
          <Text style={styles.body}>A small plan helps you stay consistent. You can change all of this later.</Text>
          <Text style={styles.q}>Which exam are you preparing for?</Text>
          <View style={styles.wrap}>
            {EXAM_CHOICES.map((e) => (
              <Chip
                key={e}
                label={e}
                on={exams.includes(e)}
                onPress={() => setExams(exams.includes(e) ? exams.filter((x) => x !== e) : [...exams, e])}
              />
            ))}
          </View>
          <Text style={styles.q}>Daily goal</Text>
          <View style={styles.wrap}>
            {DAILY.map((n) => (
              <Chip key={n} label={`${n} questions`} on={daily === n} onPress={() => setDaily(n)} />
            ))}
          </View>
          <Text style={styles.q}>Remind me to study at</Text>
          <View style={styles.wrap}>
            {TIMES.map((t) => (
              <Chip key={t.label} label={t.label} on={hour === t.hour} onPress={() => setHour(t.hour)} />
            ))}
          </View>
          <Text style={styles.hint}>For a real alarm that rings, open Study Reminder on the home screen later.</Text>
        </View>
      ) : (
        <View style={{ flex: 1, justifyContent: 'center', gap: 14 }}>
          <Text style={styles.title}>{PAGES[i].title}</Text>
          <Text style={styles.body}>{PAGES[i].body}</Text>
        </View>
      )}
      <View style={styles.dots}>
        {[...PAGES, null].map((_, k) => (
          <View key={k} style={[styles.dot, k === i && { backgroundColor: '#fff', width: 22 }]} />
        ))}
      </View>
      <Button
        label={last ? 'Get started' : 'Next'}
        onPress={() => (last ? finish() : setI(i + 1))}
        style={{ backgroundColor: '#fff', borderColor: '#fff' }}
        textColor={colors.primaryDark}
      />
      {!last ? (
        <Text onPress={finish} style={styles.skip}>
          Skip
        </Text>
      ) : null}
    </View>
  );
}

const styles = sheet({
  screen: { flex: 1, backgroundColor: colors.primaryDark, padding: 28, paddingTop: 70, paddingBottom: 40 },
  brand: { color: '#A7F3D0', fontSize: 30, fontWeight: '800', letterSpacing: 1 },
  title: { color: '#fff', fontSize: 38, fontWeight: '800' },
  body: { color: 'rgba(255,255,255,0.9)', fontSize: 18, lineHeight: 27 },
  dots: { flexDirection: 'row', gap: 8, marginBottom: 24 },
  dot: { width: 8, height: 8, borderRadius: 4, backgroundColor: 'rgba(255,255,255,0.4)' },
  q: { color: '#fff', fontSize: 16, fontWeight: '800', marginTop: 8 },
  hint: { color: 'rgba(255,255,255,0.7)', fontSize: 12, marginTop: 4 },
  wrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  chip: { paddingVertical: 9, paddingHorizontal: 14, borderRadius: 14, backgroundColor: 'rgba(255,255,255,0.15)' },
  chipOn: { backgroundColor: '#fff' },
  chipText: { color: '#fff', fontWeight: '700' },
  skip: { color: 'rgba(255,255,255,0.8)', textAlign: 'center', marginTop: 18, fontWeight: '700' },
});
