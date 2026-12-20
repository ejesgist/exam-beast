import React, { useEffect, useState } from 'react';
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { Button, Card, Screen } from '../components/ui';
import { getSubjects } from '../db';
import { EXAMS, JAMB_SUBJECT_COUNT, isEnglish } from '../exams';
import { colors, radius } from '../theme';
import { CbtConfig, ExamId } from '../types';

interface Props {
  exam: ExamId;
  onBack: () => void;
  onLearn: (subject: string) => void;
  onStartCbt: (config: CbtConfig) => void;
}

type Tab = 'learn' | 'cbt';

export function ExamScreen({ exam, onBack, onLearn, onStartCbt }: Props) {
  const info = EXAMS[exam];
  const [tab, setTab] = useState<Tab>('learn');
  const [subjects, setSubjects] = useState<{ subject: string; n: number }[] | null>(null);
  const [picked, setPicked] = useState<string[]>([]);

  useEffect(() => {
    getSubjects(exam).then((rows) => {
      setSubjects(rows);
      // JAMB: English is compulsory, so it is always in the combination
      setPicked(exam === 'JAMB' ? rows.filter((r) => isEnglish(r.subject)).map((r) => r.subject) : []);
    });
  }, [exam]);

  const togglePick = (subject: string) => {
    if (isEnglish(subject)) return;
    setPicked((cur) =>
      cur.includes(subject)
        ? cur.filter((s) => s !== subject)
        : cur.length < JAMB_SUBJECT_COUNT
        ? [...cur, subject]
        : cur
    );
  };

  const hasEnglish = subjects?.some((s) => isEnglish(s.subject)) ?? false;
  const available = subjects?.length ?? 0;
  const jambNeeds = Math.min(JAMB_SUBJECT_COUNT, available);
  const jambReady = hasEnglish && picked.length === jambNeeds && jambNeeds > 0;

  return (
    <Screen title={info.name} subtitle={info.blurb} onBack={onBack}>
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

      {subjects === null ? (
        <ActivityIndicator style={{ marginTop: 40 }} color={colors.primary} />
      ) : (
        <ScrollView contentContainerStyle={styles.content}>
          {tab === 'learn' ? (
            <>
              <Text style={styles.hint}>Pick a subject to study. Answers show as soon as you tap.</Text>
              {subjects.map((s) => (
                <Pressable key={s.subject} onPress={() => onLearn(s.subject)}>
                  <Card style={styles.row}>
                    <Text style={styles.subject}>{s.subject}</Text>
                    <Text style={styles.count}>{s.n} questions</Text>
                  </Card>
                </Pressable>
              ))}
            </>
          ) : exam === 'JAMB' ? (
            <>
              <Text style={styles.hint}>
                Choose {jambNeeds} subjects. English is compulsory. ({picked.length}/{jambNeeds} selected)
              </Text>
              {subjects.map((s) => {
                const on = picked.includes(s.subject);
                const locked = isEnglish(s.subject);
                return (
                  <Pressable key={s.subject} onPress={() => togglePick(s.subject)}>
                    <Card
                      style={[
                        styles.row,
                        on && { borderColor: colors.primary, backgroundColor: colors.selectedBg },
                      ]}
                    >
                      <Text style={styles.subject}>
                        {on ? '[x] ' : '[ ] '}
                        {s.subject}
                      </Text>
                      <Text style={styles.count}>{locked ? 'Compulsory' : `${s.n} questions`}</Text>
                    </Card>
                  </Pressable>
                );
              })}
              <Button
                label="Start JAMB CBT"
                disabled={!jambReady}
                onPress={() =>
                  onStartCbt({ exam, subjects: picked, title: `JAMB UTME: ${picked.join(', ')}` })
                }
              />
            </>
          ) : (
            <>
              <Text style={styles.hint}>Pick a subject to start a timed paper.</Text>
              {subjects.map((s) => (
                <Pressable
                  key={s.subject}
                  onPress={() =>
                    onStartCbt({ exam, subjects: [s.subject], title: `${exam} ${s.subject}` })
                  }
                >
                  <Card style={styles.row}>
                    <Text style={styles.subject}>{s.subject}</Text>
                    <Text style={styles.count}>Start CBT</Text>
                  </Card>
                </Pressable>
              ))}
            </>
          )}
          {subjects.length === 0 ? <Text style={styles.hint}>No questions loaded for this exam yet.</Text> : null}
        </ScrollView>
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  tabs: {
    flexDirection: 'row',
    margin: 16,
    marginBottom: 0,
    backgroundColor: '#E5E7EB',
    borderRadius: radius,
    padding: 4,
  },
  tab: { flex: 1, paddingVertical: 10, borderRadius: radius - 4, alignItems: 'center' },
  tabText: { fontWeight: '700', color: colors.text },
  content: { padding: 16, gap: 12 },
  hint: { color: colors.muted, fontSize: 14 },
  row: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  subject: { fontSize: 17, fontWeight: '700', color: colors.text },
  count: { color: colors.muted },
});
