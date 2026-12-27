import React, { useEffect, useMemo, useState } from 'react';
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { Card, Screen } from '../components/ui';
import subjectCatalog from '../data/subjects.json';
import { getSubjects } from '../db';
import { EXAMS } from '../exams';
import { colors, radius, sheet } from '../theme';
import { CbtConfig, ExamId } from '../types';

interface Props {
  exam: ExamId;
  onBack: () => void;
  onLearn: (subject: string) => void;
  onStartCbt: (config: CbtConfig) => void;
}

type Tab = 'learn' | 'cbt';

/** WAEC and NECO: pick one subject, then study it or take a timed paper. */
export function ExamScreen({ exam, onBack, onLearn, onStartCbt }: Props) {
  const info = EXAMS[exam];
  const [tab, setTab] = useState<Tab>('learn');
  const [counts, setCounts] = useState<Record<string, number> | null>(null);

  useEffect(() => {
    getSubjects(exam).then((rows) => {
      const map: Record<string, number> = {};
      rows.forEach((r) => (map[r.subject] = r.n));
      setCounts(map);
    });
  }, [exam]);

  // subjects from the catalog, plus any extra subject names found in the question bank
  const groups = useMemo(() => {
    const result = subjectCatalog.ssce.map((g) => ({ group: g.group, subjects: [...g.subjects] }));
    if (counts) {
      const known = new Set(result.flatMap((g) => g.subjects));
      const extra = Object.keys(counts).filter((s) => !known.has(s));
      if (extra.length > 0) result.push({ group: 'Other', subjects: extra });
    }
    return result;
  }, [counts]);

  const open = (subject: string) => {
    if (tab === 'learn') onLearn(subject);
    else onStartCbt({ exam, subjects: [subject], title: `${exam} ${subject}` });
  };

  return (
    <Screen title={info.name} subtitle={info.blurb} onBack={onBack} banner="bottom">
      <View style={styles.tabs}>
        {(['learn', 'cbt'] as Tab[]).map((t) => (
          <Pressable
            key={t}
            onPress={() => setTab(t)}
            style={[styles.tab, tab === t && { backgroundColor: colors.primary }]}
          >
            <Text style={[styles.tabText, tab === t && { color: '#fff' }]}>
              {t === 'learn' ? 'Learn' : 'CBT practice'}
            </Text>
          </Pressable>
        ))}
      </View>

      {counts === null ? (
        <ActivityIndicator style={{ marginTop: 40 }} color={colors.primary} />
      ) : (
        <ScrollView contentContainerStyle={styles.content}>
          <Text style={styles.hint}>
            {tab === 'learn'
              ? 'Pick a subject to study. Answers show as soon as you tap.'
              : 'Pick a subject to start a timed paper.'}
          </Text>
          {groups.map((g) => (
            <View key={g.group} style={{ gap: 8 }}>
              <Text style={styles.group}>{g.group}</Text>
              {g.subjects.map((s) => {
                const n = counts[s] ?? 0;
                return (
                  <Pressable key={s} disabled={n === 0} onPress={() => open(s)}>
                    <Card style={[styles.row, n === 0 && { opacity: 0.55 }]}>
                      <Text style={styles.subject}>{s}</Text>
                      <Text style={styles.count}>
                        {n === 0 ? 'Coming soon' : tab === 'learn' ? 'Study' : 'Start CBT'}
                      </Text>
                    </Card>
                  </Pressable>
                );
              })}
            </View>
          ))}
        </ScrollView>
      )}
    </Screen>
  );
}

const styles = sheet({
  tabs: {
    flexDirection: 'row',
    margin: 16,
    marginBottom: 0,
    backgroundColor: colors.border,
    borderRadius: radius,
    padding: 4,
  },
  tab: { flex: 1, paddingVertical: 10, borderRadius: radius - 4, alignItems: 'center' },
  tabText: { fontWeight: '700', color: colors.text },
  content: { padding: 16, gap: 16, paddingBottom: 32 },
  hint: { color: colors.muted, fontSize: 14 },
  group: { fontSize: 14, fontWeight: '800', color: colors.primary },
  row: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  subject: { flex: 1, fontSize: 16, fontWeight: '700', color: colors.text },
  count: { color: colors.muted },
});
