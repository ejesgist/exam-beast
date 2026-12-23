import React, { useCallback, useEffect, useState } from 'react';
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { Button, Card, Screen } from '../components/ui';
import { listProfiles } from '../db';
import { colors } from '../theme';
import { Profile } from '../types';

interface Props {
  onPick: (profile: Profile) => void;
  onNew: () => void;
  onGuest: () => void;
}

export function ProfilesScreen({ onPick, onNew, onGuest }: Props) {
  const [profiles, setProfiles] = useState<Profile[] | null>(null);

  const load = useCallback(() => {
    listProfiles().then(setProfiles);
  }, []);
  useEffect(load, [load]);

  return (
    <Screen title="Exam Beast" titleSize={32} subtitle="Who is studying?">
      {profiles === null ? (
        <ActivityIndicator style={{ marginTop: 40 }} color={colors.primary} />
      ) : (
        <ScrollView contentContainerStyle={styles.content}>
          <Text style={styles.hint}>
            Each student gets private scores. Choose your name, or continue as a guest if you do not
            want anything saved.
          </Text>

          {profiles.map((p) => (
            <Pressable key={p.id} onPress={() => onPick(p)}>
              <Card style={styles.row}>
                <View style={styles.avatar}>
                  <Text style={styles.avatarText}>{p.name.trim().charAt(0).toUpperCase()}</Text>
                </View>
                <Text style={styles.name}>{p.name}</Text>
                <Text style={styles.lock}>{p.hasPin ? 'PIN' : ''}</Text>
              </Card>
            </Pressable>
          ))}

          <Button label="Add a new student" onPress={onNew} />
          <Button label="Continue as Guest (scores not saved)" variant="outline" onPress={onGuest} />
        </ScrollView>
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  content: { padding: 16, gap: 12 },
  hint: { color: colors.muted, fontSize: 14, lineHeight: 20 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  avatar: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: colors.selectedBg,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarText: { fontWeight: '800', color: colors.primary, fontSize: 18 },
  name: { flex: 1, fontSize: 17, fontWeight: '700', color: colors.text },
  lock: { color: colors.muted, fontWeight: '700', fontSize: 12 },
});
