import React, { useEffect, useState } from 'react';
import { Alert, Linking, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { Card, Screen } from '../components/ui';
import appJson from '../../app.json';
import { getReminderHour, setReminder } from '../reminders';
import { colors, radius } from '../theme';

interface Props {
  onBack: () => void;
  onHow: () => void;
  onAbout: () => void;
  onContact: () => void;
  onPrivacy: () => void;
}

const HOURS: { label: string; hour: number | null }[] = [
  { label: 'Off', hour: null },
  { label: '6 AM', hour: 6 },
  { label: '12 PM', hour: 12 },
  { label: '5 PM', hour: 17 },
  { label: '8 PM', hour: 20 },
];

const PACKAGE = appJson.expo.android.package;

export function SettingsScreen({ onBack, onHow, onAbout, onContact, onPrivacy }: Props) {
  const [hour, setHour] = useState<number | null>(null);

  useEffect(() => {
    getReminderHour().then(setHour).catch(() => {});
  }, []);

  const choose = async (h: number | null) => {
    try {
      const ok = await setReminder(h);
      if (!ok) {
        Alert.alert('Notifications are off', 'Allow notifications for Exam Beast in your phone settings to get reminders.');
        return;
      }
      setHour(h);
    } catch {
      Alert.alert('Could not set the reminder', 'Please try again.');
    }
  };

  const rate = () =>
    Linking.openURL(`market://details?id=${PACKAGE}`).catch(() =>
      Linking.openURL(`https://play.google.com/store/apps/details?id=${PACKAGE}`).catch(() => {})
    );

  const Row = ({ label, onPress }: { label: string; onPress: () => void }) => (
    <Pressable onPress={onPress}>
      <Card style={styles.row}>
        <Text style={styles.rowText}>{label}</Text>
        <Text style={styles.arrow}>{'>'}</Text>
      </Card>
    </Pressable>
  );

  return (
    <Screen title="More" subtitle={`Version ${appJson.expo.version}`} onBack={onBack}>
      <ScrollView contentContainerStyle={styles.content}>
        <Text style={styles.heading}>Daily study reminder</Text>
        <View style={styles.wrap}>
          {HOURS.map((o) => (
            <Pressable
              key={o.label}
              onPress={() => choose(o.hour)}
              style={[styles.chip, hour === o.hour && { backgroundColor: colors.primary }]}
            >
              <Text style={[styles.chipText, hour === o.hour && { color: '#fff' }]}>{o.label}</Text>
            </Pressable>
          ))}
        </View>
        <Text style={styles.note}>The reminder is created on your phone. Nothing is sent to us.</Text>

        <Text style={styles.heading}>Help</Text>
        <Row label="How CBT works" onPress={onHow} />
        <Row label="Contact us" onPress={onContact} />
        <Row label="Rate Exam Beast" onPress={rate} />

        <Text style={styles.heading}>About</Text>
        <Row label="About us" onPress={onAbout} />
        <Row label="Privacy policy" onPress={onPrivacy} />
      </ScrollView>
    </Screen>
  );
}

const styles = StyleSheet.create({
  content: { padding: 16, gap: 10, paddingBottom: 32 },
  heading: { fontSize: 16, fontWeight: '800', color: colors.text, marginTop: 8 },
  wrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  chip: { paddingVertical: 9, paddingHorizontal: 16, borderRadius: radius, backgroundColor: '#E5E7EB' },
  chipText: { fontWeight: '700', color: colors.text },
  note: { color: colors.muted, fontSize: 12 },
  row: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  rowText: { fontSize: 16, fontWeight: '600', color: colors.text },
  arrow: { color: colors.muted, fontSize: 18, fontWeight: '700' },
});
