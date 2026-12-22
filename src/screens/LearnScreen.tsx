import React, { useCallback, useEffect, useState } from 'react';
import { ActivityIndicator, FlatList, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { Button, Card, Screen } from '../components/ui';
import { QuestionCard } from '../components/QuestionCard';
import { getLearnQuestions, getTopics, recordAnswers } from '../db';
import { useBookmarks } from '../useBookmarks';
import { colors } from '../theme';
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
  // undefined = choosing a topic, null = all topics mixed, string = one topic
  const [topic, setTopic] = useState<string | null | undefined>(undefined);
  const [questions, setQuestions] = useState<Question[] | null>(null);
  const [shown, setShown] = useState(PAGE);
  const [chosen, setChosen] = useState<Record<number, number>>({});

  useEffect(() => {
    getTopics(subject).then(setTopics);
  }, [subject]);

  const open = useCallback(
    (t: string | null) => {
      setTopic(t);
      setQuestions(null);
      setShown(PAGE);
      setChosen({});
      getLearnQuestions(exam, subject, t, limit ?? SET_SIZE).then(setQuestions);
    },
    [exam, subject, limit]
  );

  useEffect(() => {
    if (initialTopic !== undefined) open(initialTopic);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const backToTopics = () => {
    if (initialTopic !== undefined) return onBack();
    setTopic(undefined);
    setQuestions(null);
  };

  // topic list
  if (topic === undefined) {
    return (
      <Screen title={subject} subtitle={`${exam}  |  Choose a topic`} onBack={onBack}>
        {topics === null ? (
          <ActivityIndicator style={{ marginTop: 40 }} color={colors.primary} />
        ) : (
          <ScrollView contentContainerStyle={styles.list}>
            <Pressable onPress={() => open(null)}>
              <Card style={[styles.topicRow, { backgroundColor: colors.primary }]}>
                <Text style={[styles.topicName, { color: '#fff' }]}>All topics (mixed)</Text>
                <Text style={[styles.arrow, { color: '#fff' }]}>{'>'}</Text>
              </Card>
            </Pressable>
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
                {shown < questions.length ? (
                  <Button label="Load more questions" onPress={() => setShown((n) => n + PAGE)} />
                ) : null}
                <Button label="New set of questions" variant="outline" onPress={() => open(topic)} />
              </View>
            ) : undefined
          }
        />
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  list: { padding: 16, gap: 10 },
  topicRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  topicName: { flex: 1, fontSize: 16, fontWeight: '700', color: colors.text },
  arrow: { fontSize: 18, color: colors.muted, fontWeight: '700' },
  empty: { textAlign: 'center', color: colors.muted, marginTop: 40 },
});
