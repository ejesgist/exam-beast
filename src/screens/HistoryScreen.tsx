import React, { useEffect, useState } from 'react';
import { ActivityIndicator, Alert, FlatList, StyleSheet, Text, View } from 'react-native';
import { Button, Card, Screen } from '../components/ui';
import { clearHistory, getAttempts } from '../db';
import { formatTime } from '../exams';
import { colors } from '../theme';
import { AttemptRow } from '../types';

export function HistoryScreen({ onBack }: { onBack: () => void }) {
  const [rows, setRows] = useState<AttemptRow[] | null>(null);

  const load = () => getAttempts().then(setRows);
  useEffect(() => {
    load();
  }, []);

  const confirmClear = () =>
    Alert.alert('Clear history?', 'All saved results will be deleted from this device.', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Clear',
        style: 'destructive',
        onPress: async () => {
          await clearHistory();
          load();
        },
      },
    ]);

  return (
    <Screen title="My results" subtitle="Saved on this device" onBack={onBack}>
      {rows === null ? (
        <ActivityIndicator style={{ marginTop: 40 }} color={colors.primary} />
      ) : (
        <FlatList
          data={rows}
          keyExtractor={(r) => String(r.id)}
          contentContainerStyle={{ padding: 16 }}
          ItemSeparatorComponent={() => <View style={{ height: 12 }} />}
          ListEmptyComponent={<Text style={styles.empty}>No attempts yet. Finish a CBT paper and it will show up here.</Text>}
          ListFooterComponent={
            rows.length > 0 ? (
              <Button label="Clear history" variant="outline" onPress={confirmClear} style={{ marginTop: 16 }} />
            ) : undefined
          }
          renderItem={({ item }) => (
            <Card style={styles.row}>
              <View style={{ flex: 1 }}>
                <Text style={styles.title}>{item.title}</Text>
                <Text style={styles.meta}>
                  {new Date(item.taken_at).toLocaleString()}  |  {formatTime(item.duration_sec)}
                </Text>
              </View>
              <View style={{ alignItems: 'flex-end' }}>
                <Text style={styles.score}>
                  {item.score}/{item.max_score}
                </Text>
                {item.grade ? <Text style={styles.meta}>{item.grade}</Text> : null}
              </View>
            </Card>
          )}
        />
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  title: { fontWeight: '700', color: colors.text, fontSize: 15 },
  meta: { color: colors.muted, fontSize: 12, marginTop: 2 },
  score: { fontSize: 20, fontWeight: '800', color: colors.primary },
  empty: { textAlign: 'center', color: colors.muted, marginTop: 40 },
});
