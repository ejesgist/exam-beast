import React, { useState } from 'react';
import { Alert, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { Button, Screen } from '../components/ui';
import { deleteProfile, getProfilePin } from '../db';
import { checkPin } from '../pin';
import { colors, radius } from '../theme';
import { Profile } from '../types';

interface Props {
  profile: Profile;
  onBack: () => void;
  onUnlocked: () => void;
  onReset: () => void;
}

export function PinScreen({ profile, onBack, onUnlocked, onReset }: Props) {
  const [pin, setPin] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const submit = async (value: string) => {
    if (busy || value.length !== 4) return;
    setBusy(true);
    const stored = await getProfilePin(profile.id);
    const ok = stored ? await checkPin(value, stored) : true;
    if (ok) {
      onUnlocked();
    } else {
      setError('Wrong PIN. Try again.');
      setPin('');
      setBusy(false);
    }
  };

  const confirmReset = () =>
    Alert.alert(
      `Reset ${profile.name}?`,
      'This deletes the profile and all of its saved scores. This cannot be undone.',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete profile',
          style: 'destructive',
          onPress: async () => {
            await deleteProfile(profile.id);
            onReset();
          },
        },
      ]
    );

  return (
    <Screen title={profile.name} subtitle="Enter your PIN" onBack={onBack}>
      <View style={styles.content}>
        <TextInput
          value={pin}
          onChangeText={(t) => {
            const digits = t.replace(/\D/g, '').slice(0, 4);
            setPin(digits);
            setError('');
            if (digits.length === 4) submit(digits);
          }}
          placeholder="4-digit PIN"
          keyboardType="number-pad"
          secureTextEntry
          maxLength={4}
          autoFocus
          style={styles.input}
        />
        {error ? <Text style={styles.error}>{error}</Text> : null}
        <Button label="Open" onPress={() => submit(pin)} disabled={pin.length !== 4 || busy} />
        <Pressable onPress={confirmReset} style={{ alignSelf: 'center', padding: 8 }}>
          <Text style={styles.forgot}>Forgot PIN? Reset this profile</Text>
        </Pressable>
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  content: { padding: 16, gap: 14 },
  input: {
    backgroundColor: colors.card,
    borderWidth: 1.5,
    borderColor: colors.border,
    borderRadius: radius,
    paddingHorizontal: 14,
    paddingVertical: 14,
    fontSize: 24,
    letterSpacing: 8,
    textAlign: 'center',
    color: colors.text,
  },
  error: { color: colors.danger, textAlign: 'center', fontWeight: '600' },
  forgot: { color: colors.danger, fontWeight: '600' },
});
