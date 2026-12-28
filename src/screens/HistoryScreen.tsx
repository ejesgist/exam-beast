import React, { useEffect, useState } from 'react';
import { ActivityIndicator, Alert, FlatList, Pressable, StyleSheet, Text, View } from 'react-native';
import { Button, Card, Screen } from '../components/ui';
import { clearHistory, getAttempts } from '../db';
import { formatTime } from '../exams';
import { colors, sheet } from '../theme';
import { AttemptRow, User } from '../types';

export function HistoryScreen({
  user,
  onBack,
  onOpen,
}: {
  user: User;
  onBack: () => void;
  onOpen: (a: AttemptRow) => void;
}) {
  const [rows, setRows] = useState<AttemptRow[] | null>(null);
  const profileId = user.kind === 'profile' ? user.id : null;

  const load = () => {
    if (profileId === null) return setRows([]);
    return getAttempts(profileId).then(setRows);
  };
  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [profileId]);

  const confirmClear = () =>
    Alert.alert('Clear history?', 'All of your saved results will be deleted from this phone.', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Clear',
        style: 'destructive',
        onPress: async () => {
          if (profileId !== null) await clearHistory(profileId);
          load();
        },
      },
    ]);

  return (
    <Screen
      title="My results"
      subtitle={user.kind === 'profile' ? `${user.name}, saved on this phone` : 'Guest'}
      onBack={onBack}
      banner="bottom"
    >
      {rows === null ? (
        <ActivityIndicator style={{ marginTop: 40 }} color={colors.primary} />
      ) : (
        <FlatList
          data={rows}
          keyExtractor={(r) => String(r.id)}
          contentContainerStyle={{ padding: 16 }}
          ItemSeparatorComponent={() => <View style={{ height: 12 }} />}
          ListEmptyComponent={
            <Text style={styles.empty}>
              {user.kind === 'guest'
                ? 'Guest results are not saved. Switch to a student profile to keep your scores.'
                : 'No attempts yet. Finish a CBT paper and it will show up here.'}
            </Text>
          }
          ListFooterComponent={
            rows.length > 0 ? (
              <Button label="Clear history" variant="outline" onPress={confirmClear} style={{ marginTop: 16 }} />
            ) : undefined
          }
          renderItem={({ item }) => (
            <Pressable onPress={() => onOpen(item)}>
            <Card style={styles.row}>
              <View style={{ flex: 1 }}>
                <Text style={styles.title}>{item.title}</Text>
                <Text style={styles.meta}>
                  {new Date(item.taken_at).toLocaleString()}  |  {formatTime(item.duration_sec)}
                </Text>
                <Text style={styles.review}>Tap to see the questions you missed</Text>
              </View>
              <View style={{ alignItems: 'flex-end' }}>
                <Text style={styles.score}>
                  {item.score}/{item.max_score}
                </Text>
                {item.grade ? <Text style={styles.meta}>{item.grade}</Text> : null}
              </View>
            </Card>
            </Pressable>
          )}
        />
      )}
    </Screen>
  );
}

const styles = sheet({
  row: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  title: { fontWeight: '700', color: colors.text, fontSize: 15 },
  meta: { color: colors.muted, fontSize: 12, marginTop: 2 },
  review: { color: colors.primary, fontSize: 12, fontWeight: '600', marginTop: 4 },
  score: { fontSize: 20, fontWeight: '800', color: colors.primary },
  empty: { textAlign: 'center', color: colors.muted, marginTop: 40 },
});
