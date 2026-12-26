import React, { useEffect, useState } from 'react';
import { Alert, Pressable, ScrollView, Text, View } from 'react-native';
import { Card, Screen } from '../components/ui';
import { getMeta, setMeta } from '../db';
import { getReminderHour, getReminderMinute, getReminderMode, openPhoneAlarm, ReminderMode, setReminder } from '../reminders';
import { colors, radius, sheet } from '../theme';

interface Props {
  onBack: () => void;
}

const MODES: { value: ReminderMode; title: string; text: string }[] = [
  {
    value: 'alarm',
    title: 'Phone alarm (rings like an alarm)',
    text: 'Opens your phone\'s Clock app with your time filled in. Tap Save there and it rings with your phone\'s own alarm tone, even on a locked screen. In Clock you can pick the tone and repeat every day. A loud reminder stays in your notifications too.',
  },
  {
    value: 'push',
    title: 'Push notification',
    text: 'A normal pop-up notification with sound. It goes away when you swipe it or tap it.',
  },
];

/** Study Reminder: choose any time and how the reminder shows. */
const pad = (n: number) => String(n).padStart(2, '0');

export function DailyStudyScreen({ onBack }: Props) {
  const [saved, setSaved] = useState<{ hour: number; minute: number } | null>(null);
  const [h12, setH12] = useState(8); // 1-12
  const [minute, setMinute] = useState(0);
  const [pm, setPm] = useState(true);
  const [mode, setMode] = useState<ReminderMode>('alarm');
  const [goal, setGoal] = useState(20);

  useEffect(() => {
    getMeta('goal_daily').then((v) => setGoal(v ? Number(v) : 20)).catch(() => {});
    Promise.all([getReminderHour(), getReminderMinute(), getReminderMode()])
      .then(([h, m, md]) => {
        setMode(md);
        if (h !== null) {
          setSaved({ hour: h, minute: m });
          setPm(h >= 12);
          setH12(h % 12 === 0 ? 12 : h % 12);
          setMinute(m);
        }
      })
      .catch(() => {});
  }, []);

  const hour24 = (h12 % 12) + (pm ? 12 : 0);

  const apply = async (h: number | null, m: number, md: ReminderMode) => {
    try {
      const ok = await setReminder(h, md, m);
      if (!ok) {
        Alert.alert('Notifications are off', 'Allow notifications for Exam Beast in your phone settings to get reminders.');
        return;
      }
      setSaved(h === null ? null : { hour: h, minute: m });
      setMode(md);
      if (h !== null && md === 'alarm') {
        const opened = await openPhoneAlarm(h, m);
        if (!opened) Alert.alert('Reminder set', 'Could not open your Clock app, so you will get the notification only.');
      } else if (h !== null) {
        Alert.alert('Reminder set', `You will be reminded every day at ${h12}:${pad(m)} ${pm ? 'PM' : 'AM'}.`);
      }
    } catch {
      Alert.alert('Could not set the reminder', 'Please try again.');
    }
  };

  const Stepper = ({ value, onUp, onDown, onUpLong, onDownLong, label }: { value: string; onUp: () => void; onDown: () => void; onUpLong?: () => void; onDownLong?: () => void; label: string }) => (
    <View style={styles.stepper}>
      <Pressable onPress={onUp} onLongPress={onUpLong} style={styles.stepBtn}>
        <Text style={styles.stepBtnText}>+</Text>
      </Pressable>
      <Text style={styles.timeNum}>{value}</Text>
      <Pressable onPress={onDown} onLongPress={onDownLong} style={styles.stepBtn}>
        <Text style={styles.stepBtnText}>-</Text>
      </Pressable>
      <Text style={styles.note}>{label}</Text>
    </View>
  );

  return (
    <Screen title="Study Reminder" subtitle="Never miss your daily practice" onBack={onBack}>
      <ScrollView contentContainerStyle={styles.content}>
        <Text style={styles.heading}>1. Time</Text>
        <Text style={styles.desc}>Set any time you like. Tap + or - to change by 1, or hold to change the minutes by 10. You can change it whenever you want.</Text>
        <Card style={styles.timeCard}>
          <Stepper value={String(h12)} label="Hour" onUp={() => setH12(h12 === 12 ? 1 : h12 + 1)} onDown={() => setH12(h12 === 1 ? 12 : h12 - 1)} />
          <Text style={styles.colon}>:</Text>
          <Stepper value={pad(minute)} label="Minute" onUp={() => setMinute((minute + 1) % 60)} onDown={() => setMinute((minute + 59) % 60)} onUpLong={() => setMinute((minute + 10) % 60)} onDownLong={() => setMinute((minute + 50) % 60)} />
          <View style={styles.ampm}>
            {['AM', 'PM'].map((x) => {
              const on = (x === 'PM') === pm;
              return (
                <Pressable key={x} onPress={() => setPm(x === 'PM')} style={[styles.chip, on && { backgroundColor: colors.primary }]}>
                  <Text style={[styles.chipText, on && { color: '#fff' }]}>{x}</Text>
                </Pressable>
              );
            })}
          </View>
        </Card>
        <View style={styles.wrap}>
          <Pressable onPress={() => apply(hour24, minute, mode)} style={[styles.chip, { backgroundColor: colors.primary }]}>
            <Text style={[styles.chipText, { color: '#fff' }]}>{mode === 'alarm' ? (saved ? 'Update and open Clock' : 'Set alarm') : saved ? 'Update reminder' : 'Set reminder'}</Text>
          </Pressable>
          {saved ? (
            <Pressable onPress={() => apply(null, 0, mode)} style={styles.chip}>
              <Text style={styles.chipText}>Turn off</Text>
            </Pressable>
          ) : null}
        </View>
        <Text style={styles.note}>
          {saved
            ? `Reminder is on: every day at ${saved.hour % 12 === 0 ? 12 : saved.hour % 12}:${pad(saved.minute)} ${saved.hour >= 12 ? 'PM' : 'AM'}.`
            : 'No reminder set yet.'}
        </Text>

        <Text style={styles.heading}>Daily goal</Text>
        <Text style={styles.desc}>How many questions do you want to answer every day? Your progress shows on the home screen.</Text>
        <View style={styles.wrap}>
          {[10, 20, 30, 50].map((n) => (
            <Pressable
              key={n}
              onPress={() => {
                setGoal(n);
                setMeta('goal_daily', String(n)).catch(() => {});
              }}
              style={[styles.chip, goal === n && { backgroundColor: colors.primary }]}
            >
              <Text style={[styles.chipText, goal === n && { color: '#fff' }]}>{n}</Text>
            </Pressable>
          ))}
        </View>

        <Text style={styles.heading}>2. How it reminds you</Text>
        {MODES.map((m) => {
          const on = mode === m.value;
          return (
            <Pressable key={m.value} onPress={() => (saved ? apply(saved.hour, saved.minute, m.value) : setMode(m.value))}>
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
  timeCard: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 14 },
  stepper: { alignItems: 'center', gap: 6 },
  stepBtn: { width: 48, height: 40, borderRadius: radius, backgroundColor: colors.track, alignItems: 'center', justifyContent: 'center' },
  stepBtnText: { fontSize: 22, fontWeight: '800', color: colors.text },
  timeNum: { fontSize: 34, fontWeight: '800', color: colors.text, minWidth: 56, textAlign: 'center' },
  colon: { fontSize: 34, fontWeight: '800', color: colors.text, marginBottom: 18 },
  ampm: { gap: 8 },
  modeCard: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  modeTitle: { fontSize: 16, fontWeight: '700', color: colors.text, marginBottom: 2 },
  radio: { width: 22, height: 22, borderRadius: 11, borderWidth: 2, borderColor: colors.primary, alignItems: 'center', justifyContent: 'center' },
  radioDot: { width: 10, height: 10, borderRadius: 5, backgroundColor: colors.primary },
});
