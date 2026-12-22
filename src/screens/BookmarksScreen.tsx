import React, { useCallback, useEffect, useState } from 'react';
import { ActivityIndicator, FlatList, StyleSheet, Text, View } from 'react-native';
import { Card, Screen } from '../components/ui';
import { QuestionCard } from '../components/QuestionCard';
import { getBookmarks } from '../db';
import { colors } from '../theme';
import { Question, User } from '../types';
import { useBookmarks } from '../useBookmarks';

export function BookmarksScreen({ user, onBack }: { user: User; onBack: () => void }) {
  const profileId = user.kind === 'profile' ? user.id : null;
  const [items, setItems] = useState<Question[] | null>(null);
  const bookmarks = useBookmarks(profileId);

  const load = useCallback(() => {
    if (profileId === null) return setItems([]);
    getBookmarks(profileId).then(setItems);
  }, [profileId]);
  useEffect(load, [load]);

  return (
    <Screen title="Saved questions" subtitle="Tap Saved to remove one" onBack={onBack}>
      {items === null ? (
        <ActivityIndicator style={{ marginTop: 40 }} color={colors.primary} />
      ) : (
        <FlatList
          data={items}
          keyExtractor={(q, i) => `${q.subject}${i}`}
          contentContainerStyle={{ padding: 16 }}
          ItemSeparatorComponent={() => <View style={{ height: 14 }} />}
          ListEmptyComponent={
            <Text style={styles.empty}>
              {profileId === null
                ? 'Saving questions needs a student profile. Switch from Guest.'
                : 'Nothing saved yet. Tap Save on any question to keep it here.'}
            </Text>
          }
          renderItem={({ item, index }) => (
            <Card>
              <QuestionCard
                question={item}
                number={index + 1}
                selected={null}
                reveal
                allowReport
                bookmarked={bookmarks.isSaved(item)}
                onToggleBookmark={async () => {
                  await bookmarks.toggle(item);
                }}
              />
            </Card>
          )}
        />
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  empty: { textAlign: 'center', color: colors.muted, marginTop: 40 },
});
