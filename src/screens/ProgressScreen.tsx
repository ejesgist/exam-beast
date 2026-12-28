import React, { useEffect, useState } from 'react';
import { ActivityIndicator, Alert, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { Button, Card, Screen } from '../components/ui';
import { getStreak, getSubjectCoverage, getSubjectProgress, SubjectCoverage, getWeakTopics, resetProgress, SubjectProgress, TopicProgress } from '../db';
import { colors, sheet } from '../theme';
import { User } from '../types';

interface Props {
  user: User;
  onBack: () => void;
  onResults: () => void;
  onPractice: (subject: string, topic: string) => void;
}

const pct = (c: number, t: number) => (t === 0 ? 0 : Math.round((c / t) * 100));

export function ProgressScreen({ user, onBack, onPractice, onResults }: Props) {
  const profileId = user.kind === 'profile' ? user.id : null;
  const [subjects, setSubjects] = useState<SubjectProgress[] | null>(null);
  const [cov, setCov] = useState<SubjectCoverage[]>([]);
  const [weak, setWeak] = useState<TopicProgress[]>([]);
  const [streak, setStreak] = useState(0);

  const load = () => {
    if (profileId === null) return setSubjects([]);
    Promise.all([getSubjectProgress(profileId), getWeakTopics(profileId), getStreak(profileId), getSubjectCoverage(profileId)]).then(([s, w, st, cv]) => {
      setCov(cv);
      setSubjects(s);
      setWeak(w);
      setStreak(st);
    });
  };
  useEffect(load, [profileId]);

  const reset = () =>
    Alert.alert('Reset progress?', 'This clears your subject percentages and weak topics. Your saved results stay.', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Reset',
        style: 'destructive',
        onPress: async () => {
          if (profileId !== null) await resetProgress(profileId);
          load();
        },
      },
    ]);

  return (
    <Screen title="My progress" subtitle={user.kind === 'profile' ? user.name : 'Guest'} onBack={onBack} banner="bottom">
      <View style={{ flexDirection: 'row', gap: 10, paddingHorizontal: 16, paddingTop: 12 }}>
        <Button label="Coverage" onPress={() => {}} style={{ flex: 1 }} />
        <Button label="My results" variant="outline" onPress={onResults} style={{ flex: 1 }} />
      </View>
      {subjects === null ? (
        <ActivityIndicator style={{ marginTop: 40 }} color={colors.primary} />
      ) : profileId === null ? (
        <Text style={styles.empty}>Progress is only kept for student profiles. Switch from Guest to see yours.</Text>
      ) : subjects.length === 0 ? (
        <Text style={styles.empty}>Answer some questions in Learn or CBT and your progress will appear here.</Text>
      ) : (
        <ScrollView contentContainerStyle={styles.content}>
          <Card style={{ alignItems: 'center' }}>
            <Text style={styles.big}>{streak}</Text>
            <Text style={styles.muted}>{streak === 1 ? 'day streak' : 'days streak'}</Text>
          </Card>

          <Text style={styles.heading}>By subject</Text>
          <Card style={{ gap: 14 }}>
            {subjects.map((s) => {
              const c = cov.find((x) => x.subject === s.subject);
              const done = c && c.total > 0 ? Math.min(100, Math.round((c.seen / c.total) * 100)) : 0;
              const acc = pct(s.correct, s.total);
              return (
                <View key={s.subject}>
                  <View style={styles.row}>
                    <Text style={styles.name}>{s.subject}</Text>
                    <Text style={styles.muted}>{done}% covered</Text>
                  </View>
                  <View style={styles.track}>
                    <View style={[styles.fill, { width: `${done}%`, backgroundColor: colors.primary }]} />
                  </View>
                  <Text style={[styles.muted, { fontSize: 12, marginTop: 4 }]}>
                    {c ? `${c.seen} of ${c.total} questions answered` : ''}  |  {acc}% correct ({s.correct}/{s.total})
                  </Text>
                </View>
              );
            })}
          </Card>

          <Text style={styles.heading}>Practice my weak topics</Text>
          {weak.length === 0 ? (
            <Text style={styles.muted}>Answer at least 3 questions in a topic to see it here.</Text>
          ) : (
            weak.map((w) => (
              <Pressable key={w.subject + w.topic} onPress={() => onPractice(w.subject, w.topic)}>
                <Card style={styles.row}>
                  <View style={{ flex: 1 }}>
                    <Text style={styles.name}>{w.topic}</Text>
                    <Text style={styles.muted}>{w.subject}</Text>
                  </View>
                  <Text style={[styles.pct, { color: pct(w.correct, w.total) >= 50 ? colors.success : colors.danger }]}>
                    {pct(w.correct, w.total)}%
                  </Text>
                </Card>
              </Pressable>
            ))
          )}
          <Button label="Reset progress" variant="outline" onPress={reset} style={{ marginTop: 8 }} />
        </ScrollView>
      )}
    </Screen>
  );
}

const styles = sheet({
  content: { padding: 16, gap: 12, paddingBottom: 32 },
  empty: { textAlign: 'center', color: colors.muted, marginTop: 40, padding: 16 },
  big: { fontSize: 44, fontWeight: '800', color: colors.primary },
  muted: { color: colors.muted },
  heading: { fontSize: 16, fontWeight: '800', color: colors.text, marginTop: 6 },
  row: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 4 },
  name: { fontWeight: '700', color: colors.text, fontSize: 15 },
  pct: { fontSize: 18, fontWeight: '800' },
  track: { height: 8, borderRadius: 4, backgroundColor: colors.track, overflow: 'hidden' },
  fill: { height: 8, borderRadius: 4 },
});
