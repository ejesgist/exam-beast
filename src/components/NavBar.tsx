import React from 'react';
import { Pressable, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { colors, sheet } from '../theme';

export type TabId = 'home' | 'practice' | 'progress' | 'daily' | 'settings';

const TABS: { id: TabId; label: string; icon: string }[] = [
  { id: 'home', label: 'Home', icon: '🏠' },
  { id: 'practice', label: 'Practice', icon: '✏️' },
  { id: 'progress', label: 'Progress', icon: '📊' },
  { id: 'daily', label: 'Study', icon: '⏰' },
  { id: 'settings', label: 'More', icon: '⋯' },
];

export function NavBar({ active, onPick }: { active: TabId; onPick: (t: TabId) => void }) {
  const insets = useSafeAreaInsets();
  return (
    <View style={[styles.bar, { paddingBottom: insets.bottom }]}>
      {TABS.map((t) => (
        <Pressable key={t.id} style={styles.item} onPress={() => onPick(t.id)} accessibilityRole="button" accessibilityLabel={t.label}>
          <Text style={styles.icon}>{t.icon}</Text>
          <Text style={[styles.label, t.id === active && styles.on]}>{t.label}</Text>
        </Pressable>
      ))}
    </View>
  );
}

const styles = sheet({
  bar: {
    flexDirection: 'row',
    backgroundColor: colors.card,
    borderTopWidth: 1,
    borderTopColor: colors.border,
    paddingTop: 2,
  },
  item: { flex: 1, alignItems: 'center', paddingVertical: 2 },
  icon: { fontSize: 17, lineHeight: 21 },
  label: { fontSize: 10, lineHeight: 12, color: colors.muted },
  on: { color: colors.primary, fontWeight: '700' },
});
