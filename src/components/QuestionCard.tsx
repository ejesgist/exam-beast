import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { colors, radius } from '../theme';
import { Question } from '../types';

const LETTERS = ['A', 'B', 'C', 'D'];

interface Props {
  question: Question;
  selected: number | null;
  /** when true, shows correct/incorrect colouring and the explanation */
  reveal: boolean;
  onSelect?: (index: number) => void;
  number?: number;
}

export function QuestionCard({ question, selected, reveal, onSelect, number }: Props) {
  return (
    <View>
      <Text style={styles.meta}>
        {number ? `Question ${number}  ` : ''}
        {question.year ? `${question.year}` : 'Sample'}
        {question.topic ? `  |  ${question.topic}` : ''}
      </Text>
      <Text style={styles.question}>{question.question}</Text>

      {question.options.map((opt, i) => {
        const isCorrect = i === question.answer;
        const isSelected = selected === i;
        let bg = colors.card;
        let border = colors.border;
        if (reveal && isCorrect) {
          bg = colors.successBg;
          border = colors.success;
        } else if (reveal && isSelected) {
          bg = colors.dangerBg;
          border = colors.danger;
        } else if (!reveal && isSelected) {
          bg = colors.selectedBg;
          border = colors.primary;
        }
        return (
          <Pressable
            key={i}
            disabled={!onSelect}
            onPress={() => onSelect?.(i)}
            style={[styles.option, { backgroundColor: bg, borderColor: border }]}
          >
            <View
              style={[
                styles.letter,
                isSelected && !reveal ? { backgroundColor: colors.primary } : null,
              ]}
            >
              <Text style={[styles.letterText, isSelected && !reveal ? { color: '#fff' } : null]}>
                {LETTERS[i]}
              </Text>
            </View>
            <Text style={styles.optionText}>{opt}</Text>
          </Pressable>
        );
      })}

      {reveal ? (
        <View style={styles.explanation}>
          <Text style={styles.explanationTitle}>
            Answer: {LETTERS[question.answer]}
            {selected === null ? '  (not answered)' : selected === question.answer ? '  (correct)' : '  (wrong)'}
          </Text>
          {question.explanation ? (
            <Text style={styles.explanationText}>{question.explanation}</Text>
          ) : null}
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  meta: { color: colors.muted, fontSize: 12, marginBottom: 8 },
  question: { color: colors.text, fontSize: 18, lineHeight: 26, fontWeight: '600', marginBottom: 14 },
  option: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    padding: 12,
    borderRadius: radius,
    borderWidth: 1.5,
    marginBottom: 10,
  },
  letter: {
    width: 30,
    height: 30,
    borderRadius: 15,
    backgroundColor: '#EEF2F7',
    alignItems: 'center',
    justifyContent: 'center',
  },
  letterText: { fontWeight: '700', color: colors.text },
  optionText: { flex: 1, fontSize: 16, color: colors.text, lineHeight: 22 },
  explanation: {
    backgroundColor: colors.warnBg,
    borderRadius: radius,
    padding: 12,
    marginTop: 4,
  },
  explanationTitle: { fontWeight: '700', color: colors.text, marginBottom: 4 },
  explanationText: { color: colors.text, lineHeight: 21 },
});
