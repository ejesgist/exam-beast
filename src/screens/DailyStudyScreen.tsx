import React, { useEffect, useState } from 'react';
import { Alert, Pressable, ScrollView, Text, View } from 'react-native';
import { Card, Screen } from '../components/ui';
import { getReminderHour, getReminderMode, ReminderMode, setReminder } from '../reminders';
import { colors, radius, sheet } from '../theme';

interface Props {
  onBack: () => void;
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

const MODES: { value: ReminderMode; title: string; text: string }[] = [
  {
    value: 'alarm',
    title: 'Persistent alarm',
    text: 'Rings on the alarm volume, vibrates, shows on the lock screen and stays on your screen until you open it or clear it.',
  },
  {
    value: 'push',
    title: 'Push notification',
    text: 'A normal pop-up notification with sound. It goes away when you swipe it or tap it.',
  },
];

/** Daily Study Reminder: choose the time and how the reminder shows. */
export function DailyStudyScreen({ onBack }: Props) {
  const [hour, setHour] = useState<number | null>(null);
  const [mode, setMode] = useState<ReminderMode>('alarm');

  useEffect(() => {
    getReminderHour().then(setHour).catch(() => {});
    getReminderMode().then(setMode).catch(() => {});
  }, []);

  const apply = async (h: number | null, m: ReminderMode) => {
    try {
      const ok = await setReminder(h, m);
      if (!ok) {
        Alert.alert('Notifications are off', 'Allow notifications for Exam Beast in your phone settings to get reminders.');
        return;
      }
      setHour(h);
      setMode(m);
    } catch {
      Alert.alert('Could not set the reminder', 'Please try again.');
    }
  };

  return (
    <Screen title="Daily Study Reminder" subtitle="Never miss your daily practice" onBack={onBack}>
      <ScrollView contentContainerStyle={styles.content}>
        <Text style={styles.heading}>1. Time</Text>
        <Text style={styles.desc}>Pick the time you want to be reminded every day, or Off to switch it off.</Text>
        <View style={styles.wrap}>
          {HOURS.map((o) => (
            <Pressable
              key={o.label}
              onPress={() => apply(o.hour, mode)}
              style={[styles.chip, hour === o.hour && { backgroundColor: colors.primary }]}
            >
              <Text style={[styles.chipText, hour === o.hour && { color: '#fff' }]}>{o.label}</Text>
            </Pressable>
          ))}
        </View>

        <Text style={styles.heading}>2. How it reminds you</Text>
        {MODES.map((m) => {
          const on = mode === m.value;
          return (
            <Pressable key={m.value} onPress={() => apply(hour, m.value)}>
              <Card style={[styles.modeCard, on && { borderColor: colors.primary, borderWidth: 2 }]}>
                <View style={styles.radio}>{on ? <View style={styles.radioDot} /> : null}</View>
                <View style={{ flex: 1 }}>
                  <Text style={styles.modeTitle}>{m.title}</Text>
                  <Text style={styles.desc}>{m.text}</Text>
                </View>
              </Card>
            </Pressable>
          );
        })}
        {hour === null ? <Text style={styles.note}>Choose a time above to turn the reminder on.</Text> : null}
        <Text style={styles.note}>
          The reminder is set on your phone and nothing is sent to us. If it does not ring or show, allow notifications
          for Exam Beast and turn off battery saving for it in your phone settings.
        </Text>
      </ScrollView>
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
  modeCard: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  modeTitle: { fontSize: 16, fontWeight: '700', color: colors.text, marginBottom: 2 },
  radio: { width: 22, height: 22, borderRadius: 11, borderWidth: 2, borderColor: colors.primary, alignItems: 'center', justifyContent: 'center' },
  radioDot: { width: 10, height: 10, borderRadius: 5, backgroundColor: colors.primary },
});
