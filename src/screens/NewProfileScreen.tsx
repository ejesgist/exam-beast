import React, { useState } from 'react';
import { Alert, ScrollView, StyleSheet, Switch, Text, TextInput, View } from 'react-native';
import { Button, Screen } from '../components/ui';
import { createProfile } from '../db';
import { hashPin, isValidPin } from '../pin';
import { colors, radius } from '../theme';
import { Profile } from '../types';

interface Props {
  onBack: () => void;
  onCreated: (profile: Profile) => void;
}

export function NewProfileScreen({ onBack, onCreated }: Props) {
  const [name, setName] = useState('');
  const [usePin, setUsePin] = useState(false);
  const [pin, setPin] = useState('');
  const [pin2, setPin2] = useState('');
  const [busy, setBusy] = useState(false);

  const save = async () => {
    const trimmed = name.trim();
    if (!trimmed) return Alert.alert('Name needed', 'Please type your name.');
    if (usePin) {
      if (!isValidPin(pin)) return Alert.alert('PIN problem', 'The PIN must be exactly 4 digits.');
      if (pin !== pin2) return Alert.alert('PIN problem', 'The two PINs do not match.');
    }
    setBusy(true);
    try {
      const hashed = usePin ? await hashPin(pin) : null;
      const profile = await createProfile(trimmed, hashed);
      onCreated(profile);
    } catch {
      Alert.alert('Could not save', 'Something went wrong. Please try again.');
      setBusy(false);
    }
  };

  return (
    <Screen title="New student" subtitle="Your scores stay on this phone" onBack={onBack}>
      <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
        <Text style={styles.label}>Your name</Text>
        <TextInput
          value={name}
          onChangeText={setName}
          placeholder="e.g. Amina"
          maxLength={30}
          style={styles.input}
          autoCapitalize="words"
        />

        <View style={styles.switchRow}>
          <View style={{ flex: 1 }}>
            <Text style={styles.label}>Protect with a 4-digit PIN</Text>
            <Text style={styles.hint}>Stops other students on this phone from opening your scores.</Text>
          </View>
          <Switch value={usePin} onValueChange={setUsePin} trackColor={{ true: colors.primary }} />
        </View>

        {usePin ? (
          <>
            <TextInput
              value={pin}
              onChangeText={(t) => setPin(t.replace(/\D/g, '').slice(0, 4))}
              placeholder="PIN"
              keyboardType="number-pad"
              secureTextEntry
              maxLength={4}
              style={styles.input}
            />
            <TextInput
              value={pin2}
              onChangeText={(t) => setPin2(t.replace(/\D/g, '').slice(0, 4))}
              placeholder="Type the PIN again"
              keyboardType="number-pad"
              secureTextEntry
              maxLength={4}
              style={styles.input}
            />
            <Text style={styles.warn}>
              There is no way to recover a forgotten PIN, because nothing is stored online. The only fix
              is to reset the profile, which deletes its scores.
            </Text>
          </>
        ) : null}

        <Button label="Save and start" onPress={save} disabled={busy} />
      </ScrollView>
    </Screen>
  );
}

const styles = StyleSheet.create({
  content: { padding: 16, gap: 12 },
  label: { fontSize: 15, fontWeight: '700', color: colors.text },
  hint: { color: colors.muted, fontSize: 13, marginTop: 2 },
  input: {
    backgroundColor: colors.card,
    borderWidth: 1.5,
    borderColor: colors.border,
    borderRadius: radius,
    paddingHorizontal: 14,
    paddingVertical: 12,
    fontSize: 17,
    color: colors.text,
  },
  switchRow: { flexDirection: 'row', alignItems: 'center', gap: 12, marginTop: 6 },
  warn: { color: colors.warn, fontSize: 13, lineHeight: 19 },
});
