import React, { useCallback, useEffect, useRef, useState } from 'react';
import { ActivityIndicator, Alert, FlatList, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { Button, Card, Screen } from '../components/ui';
import { QuestionCard } from '../components/QuestionCard';
import { AdBanner } from '../components/AdBanner';
import { getLearnQuestions, getMeta, getSubjectCoverage, getTopics, markSeen, recordAnswers, setMeta } from '../db';
import { useBookmarks } from '../useBookmarks';
import { colors, sheet } from '../theme';
import { ExamId, Question } from '../types';

interface Props {
  exam: ExamId;
  subject: string;
  onBack: () => void;
  profileId: number | null;
  /** open straight into a topic (null = mixed) instead of showing the topic list */
  initialTopic?: string | null;
  /** number of questions in the set (default 200) */
  limit?: number;
}

const SET_SIZE = 200; // fresh random set each time a topic is opened
const PAGE = 20;

export function LearnScreen({ exam, subject, onBack, profileId, initialTopic, limit }: Props) {
  const bookmarks = useBookmarks(profileId);
  const [topics, setTopics] = useState<string[] | null>(null);
  const [coverage, setCoverage] = useState<{ seen: number; total: number } | null>(null);
  const [last, setLast] = useState<string | null>(null);
  const resumeKey = `learn_last_${profileId ?? 'guest'}_${subject}`;
  // undefined = choosing a topic, null = all topics mixed, string = one topic
  const [topic, setTopic] = useState<string | null | undefined>(undefined);
  const [questions, setQuestions] = useState<Question[] | null>(null);
  const [shown, setShown] = useState(PAGE);
  const [chosen, setChosen] = useState<Record<number, number>>({});
  // 'mode' = the two-option screen, 'topics' = topic list
  const [step, setStep] = useState<'mode' | 'topics'>('mode');
  // questions already shown in this session, per topic (null key = Learn All)
  const seen = useRef<Record<string, number[]>>({});
  const listRef = useRef<FlatList<Question>>(null);

  useEffect(() => {
    getTopics(subject).then(setTopics).catch(() => setTopics([]));
    if (profileId !== null)
      getSubjectCoverage(profileId)
        .then((rows) => setCoverage(rows.find((r) => r.subject === subject) ?? null))
        .catch(() => {});
    getMeta(resumeKey).then((v) => setLast(v || null)).catch(() => {});
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [subject, profileId]);

  const open = useCallback(
    (t: string | null) => {
      setTopic(t);
      setLast(t === null ? '__all__' : t);
      setMeta(resumeKey, t === null ? '__all__' : t).catch(() => {});
      setQuestions(null);
      setShown(PAGE);
      setChosen({});
      const key = t ?? '__all__';
      getLearnQuestions(exam, subject, t, limit ?? SET_SIZE, seen.current[key] ?? [], profileId).then((qs) => {
        const prev = seen.current[key] ?? [];
        // a fresh round starts once the pool has been used up
        seen.current[key] = qs.some((q) => prev.includes(q.id)) ? qs.map((q) => q.id) : [...prev, ...qs.map((q) => q.id)];
        setQuestions(qs);
      });
    },
    [exam, subject, limit, resumeKey, profileId]
  );

  useEffect(() => {
    if (initialTopic !== undefined) open(initialTopic);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const backToTopics = () => {
    if (initialTopic !== undefined) return onBack();
    setTopic(undefined);
    setQuestions(null);
    setStep(topic === null ? 'mode' : 'topics');
  };

  // mode screen: Learn All / Learn by Topics
  if (topic === undefined && step === 'mode') {
    return (
      <Screen title={subject} subtitle={`${exam}  |  Choose your learning mode`} onBack={onBack} banner="bottom">
        <ScrollView contentContainerStyle={styles.list}>
          {coverage && coverage.total > 0 ? (
            <Card style={styles.modeCard}>
              <Text style={styles.modeSub}>
                Your {subject} progress: {coverage.seen} of {coverage.total} questions answered (
                {Math.round((coverage.seen / coverage.total) * 100)}%)
              </Text>
              <View style={styles.track}>
                <View style={[styles.fill, { width: `${Math.min(100, Math.round((coverage.seen / coverage.total) * 100))}%` }]} />
              </View>
            </Card>
          ) : null}
          <Card style={styles.modeCard}>
            <View style={styles.modeHead}>
              <Text style={styles.modeTitle}>1. Learn All</Text>
              <Text style={styles.badge}>Recommended</Text>
            </View>
            <Text style={styles.modeText}>Practise questions from all {subject} topics mixed randomly.</Text>
            <Text style={styles.modeSub}>Questions are selected randomly across the entire subject.</Text>
            <Button label="Learn All" onPress={() => open(null)} />
          </Card>
          {last ? (
            <Button
              label={`Continue: ${last === '__all__' ? 'Learn All' : last}`}
              variant="outline"
              onPress={() => open(last === '__all__' ? null : last)}
            />
          ) : null}
          <Card style={styles.modeCard}>
            <Text style={styles.modeTitle}>2. Learn by Topics</Text>
            <Text style={styles.modeText}>Choose a specific {subject} topic and practise questions from that topic only.</Text>
            <Button label="Choose Topics" variant="outline" onPress={() => setStep('topics')} />
          </Card>
        </ScrollView>
      </Screen>
    );
  }

  // topic list
  if (topic === undefined) {
    return (
      <Screen title={subject} subtitle={`${exam}  |  Choose a topic`} onBack={() => setStep('mode')} banner="bottom">
        {topics === null ? (
          <ActivityIndicator style={{ marginTop: 40 }} color={colors.primary} />
        ) : (
          <ScrollView contentContainerStyle={styles.list}>
            {topics.map((t) => (
              <Pressable key={t} onPress={() => open(t)}>
                <Card style={styles.topicRow}>
                  <Text style={styles.topicName}>{t}</Text>
                  <Text style={styles.arrow}>{'>'}</Text>
                </Card>
              </Pressable>
            ))}
            {topics.length === 0 ? <Text style={styles.empty}>No questions yet for this subject.</Text> : null}
          </ScrollView>
        )}
      </Screen>
    );
  }

  const answered = Object.keys(chosen).length;
  const right = questions ? questions.filter((q) => chosen[q.id] === q.answer).length : 0;
  const visible = questions ? questions.slice(0, shown) : [];

  // Warn (softly) about unanswered questions before loading more or starting a new set.
  const guard = (what: string, proceed: () => void) => {
    const open = visible.map((q, i) => (chosen[q.id] === undefined ? i : -1)).filter((i) => i >= 0);
    if (open.length === 0) return proceed();
    const nums = open.slice(0, 15).map((i) => `Q${i + 1}`).join(', ') + (open.length > 15 ? ` and ${open.length - 15} more` : '');
    Alert.alert(
      `${open.length} unanswered question${open.length === 1 ? '' : 's'}`,
      `${nums}\n\nAnswer them first for the best practice. ${what}`,
      [
        {
          text: 'Go back and answer',
          style: 'cancel',
          onPress: () => listRef.current?.scrollToIndex({ index: open[0], animated: true, viewPosition: 0 }),
        },
        { text: 'Skip and continue', onPress: proceed },
      ]
    );
  };

  return (
    <Screen
      title={topic === null ? subject : topic}
      subtitle={`${subject}  |  ${answered} answered, ${right} correct`}
      onBack={backToTopics}
    >
      {questions === null ? (
        <ActivityIndicator style={{ marginTop: 40 }} color={colors.primary} />
      ) : (
        <FlatList
          ref={listRef}
          onScrollToIndexFailed={(info) => listRef.current?.scrollToOffset({ offset: info.averageItemLength * info.index, animated: true })}
          data={visible}
          keyExtractor={(q) => String(q.id)}
          contentContainerStyle={styles.list}
          ListEmptyComponent={<Text style={styles.empty}>No questions yet for this topic.</Text>}
          renderItem={({ item, index }) => (
            <Card>
              <QuestionCard
                question={item}
                number={index + 1}
                selected={chosen[item.id] ?? null}
                reveal={chosen[item.id] !== undefined}
                onSelect={(i) => {
                  // first tap locks the answer so the result is honest
                  if (chosen[item.id] === undefined) {
                    setChosen((c) => ({ ...c, [item.id]: i }));
                    if (profileId !== null) {
                      recordAnswers(profileId, [{ q: item, correct: i === item.answer }]).catch(() => {});
                      markSeen(profileId, [item]).catch(() => {});
                    }
                  }
                }}
                allowReport
                bookmarked={bookmarks.isSaved(item)}
                onToggleBookmark={bookmarks.enabled ? () => bookmarks.toggle(item) : undefined}
              />
            </Card>
          )}
          ItemSeparatorComponent={() => <View style={{ height: 14 }} />}
          ListFooterComponent={
            questions.length > 0 ? (
              <View style={{ marginTop: 16, gap: 10 }}>
                <AdBanner position="bottom" />
                {shown < questions.length ? (
                  <Button
                    label="Load more questions"
                    onPress={() => guard('Skipped ones stay unanswered.', () => setShown((n) => n + PAGE))}
                  />
                ) : null}
                <Button
                  label="New set of questions"
                  variant="outline"
                  onPress={() => guard('A new set replaces this one.', () => open(topic))}
                />
              </View>
            ) : undefined
          }
        />
      )}
    </Screen>
  );
}

const styles = sheet({
  list: { padding: 16, gap: 10 },
  topicRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  topicName: { flex: 1, fontSize: 16, fontWeight: '700', color: colors.text },
  arrow: { fontSize: 18, color: colors.muted, fontWeight: '700' },
  topicMeta: { color: colors.muted, fontSize: 12, marginTop: 4 },
  track: { height: 6, borderRadius: 3, backgroundColor: colors.track, overflow: 'hidden', marginTop: 8 },
  fill: { height: 6, backgroundColor: colors.primary },
  modeCard: { gap: 10 },
  modeHead: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  modeTitle: { fontSize: 18, fontWeight: '800', color: colors.text },
  modeText: { fontSize: 16, color: colors.text },
  modeSub: { fontSize: 13, color: colors.muted },
  badge: { fontSize: 12, fontWeight: '700', color: colors.primary, backgroundColor: colors.successBg, paddingHorizontal: 10, paddingVertical: 3, borderRadius: 10, overflow: 'hidden' },
  empty: { textAlign: 'center', color: colors.muted, marginTop: 40 },
});
