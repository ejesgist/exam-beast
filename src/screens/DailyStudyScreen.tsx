import React, { useEffect, useState } from 'react';
import { ActivityIndicator, Alert, Pressable, ScrollView, Text, View } from 'react-native';
import { Button, Card, Screen } from '../components/ui';
import { getSubjects } from '../db';
import { getReminderHour, setReminder } from '../reminders';
import { colors, radius, sheet } from '../theme';

interface Props {
  onBack: () => void;
  onStart: (subject: string, count: number) => void;
  onSaved: () => void;
}

const HOURS: { label: string; hour: number | null }[] = [
  { label: 'Off', hour: null },
  { label: '6 AM', hour: 6 },
  { label: '7 AM', hour: 7 },
  { label: '12 PM', hour: 12 },
  { label: '5 PM', hour: 17 },
  { label: '8 PM', hour: 20 },
  { label: '9 PM', hour: 21 },
];
const COUNTS = [10, 20, 30];

/** Daily study: a quick set every day, a study alarm, and your saved questions. */
export function DailyStudyScreen({ onBack, onStart, onSaved }: Props) {
  const [subjects, setSubjects] = useState<string[] | null>(null);
  const [subject, setSubject] = useState<string | null>(null);
  const [count, setCount] = useState(10);
  const [hour, setHour] = useState<number | null>(null);

  useEffect(() => {
    getSubjects('WAEC').then((rows) => setSubjects(Array.from(new Set(rows.map((r) => r.subject))).sort()));
    getReminderHour().then(setHour).catch(() => {});
  }, []);

  const choose = async (h: number | null) => {
    try {
      const ok = await setReminder(h);
      if (!ok) {
        Alert.alert('Notifications are off', 'Allow notifications for Exam Beast in your phone settings to get the study alarm.');
        return;
      }
      setHour(h);
    } catch {
      Alert.alert('Could not set the alarm', 'Please try again.');
    }
  };

  const Chip = ({ label, on, onPress }: { label: string; on: boolean; onPress: () => void }) => (
    <Pressable onPress={onPress} style={[styles.chip, on && { backgroundColor: colors.primary }]}>
      <Text style={[styles.chipText, on && { color: '#fff' }]}>{label}</Text>
    </Pressable>
  );

  return (
    <Screen title="Daily Study" subtitle="A little every day beats a lot once" onBack={onBack}>
      {subjects === null ? (
        <ActivityIndicator style={{ marginTop: 40 }} color={colors.primary} />
      ) : (
        <ScrollView contentContainerStyle={styles.content}>
          <Text style={styles.heading}>Today's questions</Text>
          <Text style={styles.desc}>
            Pick a subject and a daily goal. You get fresh questions you have not answered yet, with answers shown as
            you tap. Do it every day to build your streak.
          </Text>
          <View style={styles.wrap}>
            {subjects.map((s) => (
              <Chip key={s} label={s} on={subject === s} onPress={() => setSubject(s)} />
            ))}
          </View>
          <View style={styles.wrap}>
            {COUNTS.map((n) => (
              <Chip key={n} label={`${n} questions`} on={count === n} onPress={() => setCount(n)} />
            ))}
          </View>
          <Button
            label={subject ? `Start today's ${count} (${subject})` : 'Choose a subject to start'}
            disabled={!subject}
            onPress={() => subject && onStart(subject, count)}
          />

          <Text style={styles.heading}>Study alarm</Text>
          <Text style={styles.desc}>
            Pick a time. At that time your phone rings and shows an Exam Beast alert that stays on your screen until you
            open it or clear it.
          </Text>
          <View style={styles.wrap}>
            {HOURS.map((o) => (
              <Chip key={o.label} label={o.label} on={hour === o.hour} onPress={() => choose(o.hour)} />
            ))}
          </View>
          <Text style={styles.note}>
            The alarm is set on your phone. Nothing is sent to us. If it does not ring, turn off battery saving for Exam
            Beast.
          </Text>

          <Text style={styles.heading}>Saved questions</Text>
          <Pressable onPress={onSaved}>
            <Card style={styles.row}>
              <View style={{ flex: 1 }}>
                <Text style={styles.rowTitle}>Open my saved questions</Text>
                <Text style={styles.note}>Questions you starred to revise later.</Text>
              </View>
              <Text style={styles.arrow}>{'>'}</Text>
            </Card>
          </Pressable>
        </ScrollView>
      )}
    </Screen>
  );
}

const styles = sheet({
  content: { padding: 16, gap: 12, paddingBottom: 32 },
  heading: { fontSize: 16, fontWeight: '800', color: colors.text, marginTop: 6 },
  desc: { color: colors.muted, fontSize: 13, lineHeight: 18 },
  note: { color: colors.muted, fontSize: 12, lineHeight: 17 },
  wrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  chip: { paddingVertical: 9, paddingHorizontal: 14, borderRadius: radius, backgroundColor: colors.track },
  chipText: { fontWeight: '700', color: colors.text },
  row: { flexDirection: 'row', alignItems: 'center' },
  rowTitle: { fontSize: 16, fontWeight: '700', color: colors.text },
  arrow: { color: colors.muted, fontSize: 18, fontWeight: '700' },
});
