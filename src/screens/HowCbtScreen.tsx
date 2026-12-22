import React from 'react';
import { ScrollView, StyleSheet, Text } from 'react-native';
import { Card, Screen } from '../components/ui';
import {
  JAMB_ENGLISH_QUESTIONS,
  JAMB_OTHER_QUESTIONS,
  JAMB_SECONDS_PER_QUESTION,
  SSCE_QUESTIONS,
  SSCE_SECONDS_PER_QUESTION,
} from '../exams';
import { colors } from '../theme';

export function HowCbtScreen({ onBack }: { onBack: () => void }) {
  const jambMin = Math.round(
    ((JAMB_ENGLISH_QUESTIONS + 3 * JAMB_OTHER_QUESTIONS) * JAMB_SECONDS_PER_QUESTION) / 60
  );
  const ssceMin = Math.round((SSCE_QUESTIONS * SSCE_SECONDS_PER_QUESTION) / 60);
  const blocks: { title: string; lines: string[] }[] = [
    {
      title: 'JAMB / UTME practice',
      lines: [
        `Four subjects: English (${JAMB_ENGLISH_QUESTIONS} questions) and three others (${JAMB_OTHER_QUESTIONS} each).`,
        `About ${jambMin} minutes in total. Each subject is scored out of 100, so the paper is out of 400.`,
      ],
    },
    {
      title: 'WAEC / NECO practice',
      lines: [
        `One subject at a time, ${SSCE_QUESTIONS} questions, about ${ssceMin} minutes.`,
        'You get a percentage and a grade from A1 to F9.',
      ],
    },
    {
      title: 'During the paper',
      lines: [
        'Tap an option to answer. Tap it again to clear it.',
        'Flag: tap it on a question you are not sure about. You can come back to it before you submit.',
        'All questions: shows every question number. Green is answered, orange is flagged.',
        'Submit: shows how many are not answered or flagged, and takes you straight to them.',
      ],
    },
    {
      title: 'After the paper',
      lines: [
        'Review wrong and skipped answers with explanations.',
        'Student profiles keep their results, progress and saved questions on this phone. Guest results are not saved.',
      ],
    },
    {
      title: 'Please note',
      lines: [
        'Exam Beast is an independent practice app. Question counts and timing follow the usual exam format but can change, so always check the official exam body for the real rules.',
      ],
    },
  ];
  return (
    <Screen title="How CBT works" onBack={onBack}>
      <ScrollView contentContainerStyle={styles.content}>
        {blocks.map((b) => (
          <Card key={b.title} style={{ gap: 8 }}>
            <Text style={styles.title}>{b.title}</Text>
            {b.lines.map((l, i) => (
              <Text key={i} style={styles.body}>
                {l}
              </Text>
            ))}
          </Card>
        ))}
      </ScrollView>
    </Screen>
  );
}

const styles = StyleSheet.create({
  content: { padding: 16, gap: 12, paddingBottom: 32 },
  title: { fontSize: 16, fontWeight: '800', color: colors.text },
  body: { color: colors.text, lineHeight: 21 },
});
