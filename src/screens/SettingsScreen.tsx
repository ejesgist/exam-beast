import React, { useEffect, useState } from 'react';
import { Alert, Linking, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { Card, Screen } from '../components/ui';
import appJson from '../../app.json';
import { getReminderHour, setReminder } from '../reminders';
import { colors, radius, sheet, themeMode, textScaleKey } from '../theme';
import { setMeta } from '../db';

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

const THEMES = [
  { label: 'Auto', value: 'auto' },
  { label: 'Light', value: 'light' },
  { label: 'Dark', value: 'dark' },
];
const SIZES = [
  { label: 'Small', value: 'small' },
  { label: 'Normal', value: 'normal' },
  { label: 'Large', value: 'large' },
];

const PACKAGE = appJson.expo.android.package;

export function SettingsScreen({ onBack, onHow, onAbout, onContact, onPrivacy }: Props) {
  const [hour, setHour] = useState<number | null>(null);
  const [theme, setTheme] = useState<string>(themeMode);
  const [size, setSize] = useState<string>(textScaleKey);

  const pick = async (key: 'theme' | 'text_scale', value: string) => {
    await setMeta(key, value).catch(() => {});
    if (key === 'theme') setTheme(value);
    else setSize(value);
    Alert.alert('Saved', 'Close Exam Beast completely and open it again to see the change.');
  };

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

        <Text style={styles.heading}>Appearance</Text>
        <View style={styles.wrap}>
          {THEMES.map((o) => (
            <Pressable
              key={o.value}
              onPress={() => pick('theme', o.value)}
              style={[styles.chip, theme === o.value && { backgroundColor: colors.primary }]}
            >
              <Text style={[styles.chipText, theme === o.value && { color: '#fff' }]}>{o.label}</Text>
            </Pressable>
          ))}
        </View>
        <Text style={styles.heading}>Text size</Text>
        <View style={styles.wrap}>
          {SIZES.map((o) => (
            <Pressable
              key={o.value}
              onPress={() => pick('text_scale', o.value)}
              style={[styles.chip, size === o.value && { backgroundColor: colors.primary }]}
            >
              <Text style={[styles.chipText, size === o.value && { color: '#fff' }]}>{o.label}</Text>
            </Pressable>
          ))}
        </View>

        <Text style={styles.heading}>Help</Text>
        <Row label="How CBT works" onPress={onHow} />
        <Row label="Contact us" onPress={onContact} />
        <Row label="Rate Exam Beast" onPress={rate} />
        <Row
          label="Other apps by Ejes Gist Media"
          onPress={() =>
            Linking.openURL('https://play.google.com/store/search?q=Ejes%20Gist%20Media&c=apps').catch(() => {})
          }
        />

        <Text style={styles.heading}>About</Text>
        <Row label="About us" onPress={onAbout} />
        <Row label="Privacy policy" onPress={onPrivacy} />
      </ScrollView>
    </Screen>
  );
}

const styles = sheet({
  content: { padding: 16, gap: 10, paddingBottom: 32 },
  heading: { fontSize: 16, fontWeight: '800', color: colors.text, marginTop: 8 },
  wrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  chip: { paddingVertical: 9, paddingHorizontal: 16, borderRadius: radius, backgroundColor: colors.track },
  chipText: { fontWeight: '700', color: colors.text },
  note: { color: colors.muted, fontSize: 12 },
  row: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  rowText: { fontSize: 16, fontWeight: '600', color: colors.text },
  arrow: { color: colors.muted, fontSize: 18, fontWeight: '700' },
});
