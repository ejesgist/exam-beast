import React from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { Button, Screen } from '../components/ui';
import { EXAMS, EXAM_ORDER } from '../exams';
import { colors, radius } from '../theme';
import { ExamId } from '../types';

interface Props {
  onOpenExam: (exam: ExamId) => void;
  onOpenHistory: () => void;
}

export function HomeScreen({ onOpenExam, onOpenHistory }: Props) {
  return (
    <Screen title="Exam Prep" subtitle="Past questions and CBT practice, fully offline">
      <ScrollView contentContainerStyle={styles.content}>
        <Text style={styles.heading}>Choose your exam</Text>
        {EXAM_ORDER.map((id) => {
          const exam = EXAMS[id];
          return (
            <Pressable
              key={id}
              onPress={() => onOpenExam(id)}
              style={({ pressed }) => [
                styles.examCard,
                { backgroundColor: exam.color, opacity: pressed ? 0.9 : 1 },
              ]}
            >
              <Text style={styles.examName}>{exam.name}</Text>
              <Text style={styles.examBlurb}>{exam.blurb}</Text>
            </Pressable>
          );
        })}
        <View style={{ height: 8 }} />
        <Button label="My results history" variant="outline" onPress={onOpenHistory} />
      </ScrollView>
    </Screen>
  );
}

const styles = StyleSheet.create({
  content: { padding: 16, gap: 14 },
  heading: { fontSize: 16, color: colors.muted, fontWeight: '600' },
  examCard: { padding: 20, borderRadius: radius, gap: 6 },
  examName: { color: '#fff', fontSize: 22, fontWeight: '800' },
  examBlurb: { color: 'rgba(255,255,255,0.9)', fontSize: 14 },
});
