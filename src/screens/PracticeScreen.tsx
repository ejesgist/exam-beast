import React, { useEffect, useState } from 'react';
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { Button, Card, Screen } from '../components/ui';
import { getSubjects, getTopics } from '../db';
import { colors, radius } from '../theme';

interface Props {
  onBack: () => void;
  onStart: (subject: string, topic: string | null, count: number) => void;
}

const COUNTS = [10, 20, 50];

/** Build your own practice set: subject, optional topic, number of questions. */
export function PracticeScreen({ onBack, onStart }: Props) {
  const [subjects, setSubjects] = useState<string[] | null>(null);
  const [subject, setSubject] = useState<string | null>(null);
  const [topics, setTopics] = useState<string[]>([]);
  const [topic, setTopic] = useState<string | null>(null);
  const [count, setCount] = useState(20);

  useEffect(() => {
    getSubjects('WAEC').then((rows) => setSubjects(Array.from(new Set(rows.map((r) => r.subject))).sort()));
  }, []);
  useEffect(() => {
    setTopic(null);
    setTopics([]);
    if (subject) getTopics(subject).then(setTopics);
  }, [subject]);

  const Chip = ({ label, on, onPress }: { label: string; on: boolean; onPress: () => void }) => (
    <Pressable onPress={onPress} style={[styles.chip, on && { backgroundColor: colors.primary }]}>
      <Text style={[styles.chipText, on && { color: '#fff' }]}>{label}</Text>
    </Pressable>
  );

  return (
    <Screen title="Practice" subtitle="Build your own question set" onBack={onBack}>
      {subjects === null ? (
        <ActivityIndicator style={{ marginTop: 40 }} color={colors.primary} />
      ) : (
        <ScrollView contentContainerStyle={styles.content}>
          <Text style={styles.heading}>1. Subject</Text>
          <View style={styles.wrap}>
            {subjects.map((s) => (
              <Chip key={s} label={s} on={subject === s} onPress={() => setSubject(s)} />
            ))}
          </View>

          {subject ? (
            <>
              <Text style={styles.heading}>2. Topic</Text>
              <View style={styles.wrap}>
                <Chip label="All topics" on={topic === null} onPress={() => setTopic(null)} />
                {topics.map((t) => (
                  <Chip key={t} label={t} on={topic === t} onPress={() => setTopic(t)} />
                ))}
              </View>
              <Text style={styles.heading}>3. How many questions</Text>
              <View style={styles.wrap}>
                {COUNTS.map((n) => (
                  <Chip key={n} label={String(n)} on={count === n} onPress={() => setCount(n)} />
                ))}
              </View>
              <Card style={{ backgroundColor: colors.selectedBg }}>
                <Text style={{ color: colors.text }}>
                  {count} questions: {subject}
                  {topic ? `, ${topic}` : ''}. Answers show as soon as you tap.
                </Text>
              </Card>
              <Button label="Start practice" onPress={() => onStart(subject, topic, count)} />
            </>
          ) : null}
        </ScrollView>
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  content: { padding: 16, gap: 12, paddingBottom: 32 },
  heading: { fontSize: 16, fontWeight: '800', color: colors.text, marginTop: 4 },
  wrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  chip: { paddingVertical: 9, paddingHorizontal: 14, borderRadius: radius, backgroundColor: '#E5E7EB' },
  chipText: { fontWeight: '700', color: colors.text },
});
