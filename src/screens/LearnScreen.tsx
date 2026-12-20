import React, { useEffect, useState } from 'react';
import { ActivityIndicator, FlatList, StyleSheet, Text, View } from 'react-native';
import { Card, Screen } from '../components/ui';
import { QuestionCard } from '../components/QuestionCard';
import { getQuestions } from '../db';
import { colors } from '../theme';
import { ExamId, Question } from '../types';

interface Props {
  exam: ExamId;
  subject: string;
  onBack: () => void;
}

export function LearnScreen({ exam, subject, onBack }: Props) {
  const [questions, setQuestions] = useState<Question[] | null>(null);
  const [chosen, setChosen] = useState<Record<number, number>>({});

  useEffect(() => {
    getQuestions(exam, subject).then(setQuestions);
  }, [exam, subject]);

  const answered = Object.keys(chosen).length;
  const right = questions ? questions.filter((q) => chosen[q.id] === q.answer).length : 0;

  return (
    <Screen
      title={subject}
      subtitle={questions ? `${exam}  |  ${answered}/${questions.length} answered, ${right} correct` : exam}
      onBack={onBack}
    >
      {questions === null ? (
        <ActivityIndicator style={{ marginTop: 40 }} color={colors.primary} />
      ) : (
        <FlatList
          data={questions}
          keyExtractor={(q) => String(q.id)}
          contentContainerStyle={styles.list}
          ListEmptyComponent={<Text style={styles.empty}>No questions yet for this subject.</Text>}
          renderItem={({ item, index }) => (
            <Card>
              <QuestionCard
                question={item}
                number={index + 1}
                selected={chosen[item.id] ?? null}
                reveal={chosen[item.id] !== undefined}
                onSelect={(i) => {
                  // first tap locks the answer so the result is honest
                  if (chosen[item.id] === undefined) setChosen((c) => ({ ...c, [item.id]: i }));
                }}
              />
            </Card>
          )}
          ItemSeparatorComponent={() => <View style={{ height: 14 }} />}
        />
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  list: { padding: 16 },
  empty: { textAlign: 'center', color: colors.muted, marginTop: 40 },
});
