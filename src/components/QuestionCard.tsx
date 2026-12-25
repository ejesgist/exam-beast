import React from 'react';
import { Image, Linking, Pressable, StyleSheet, Text, View } from 'react-native';
import legal from '../data/legal.json';
import { colors, radius, sheet } from '../theme';
import { Question } from '../types';
import { RichText } from './RichText';
import { questionImages } from '../data/questionImages';

const LETTERS = ['A', 'B', 'C', 'D'];

interface Props {
  question: Question;
  selected: number | null;
  /** when true, shows correct/incorrect colouring and the explanation */
  reveal: boolean;
  onSelect?: (index: number) => void;
  number?: number;
  /** when given, a Save star is shown */
  bookmarked?: boolean;
  onToggleBookmark?: () => void;
  /** shows a Report link (used on answers you can review) */
  allowReport?: boolean;
}

const reportQuestion = (q: Question) => {
  const body = `Subject: ${q.subject}\nTopic: ${q.topic ?? ''}\n\nQuestion: ${q.question}\nA. ${q.options[0]}\nB. ${q.options[1]}\nC. ${q.options[2]}\nD. ${q.options[3]}\nKeyed answer: ${'ABCD'[q.answer]}\n\nWhat is wrong with it?\n`;
  Linking.openURL(
    `mailto:${legal.email}?subject=${encodeURIComponent('Question report')}&body=${encodeURIComponent(body)}`
  ).catch(() => {});
};

export function QuestionCard({
  question,
  selected,
  reveal,
  onSelect,
  number,
  bookmarked,
  onToggleBookmark,
  allowReport,
}: Props) {
  return (
    <View>
      <View style={styles.metaRow}>
        <Text style={[styles.meta, { flex: 1 }]}>
          {number ? `Question ${number}` : ''}
          {question.year ? `  ${question.year}` : ''}
          {question.topic ? `  |  ${question.topic}` : ''}
        </Text>
        {onToggleBookmark ? (
          <Pressable onPress={onToggleBookmark} hitSlop={10}>
            <Text style={[styles.star, bookmarked && { color: colors.warn }]}>
              {bookmarked ? 'Saved' : 'Save'}
            </Text>
          </Pressable>
        ) : null}
      </View>
      {question.image && questionImages[question.image] ? (
        <Image source={questionImages[question.image]} style={styles.diagram} resizeMode="contain" />
      ) : null}
      {question.passage ? (
        <View style={styles.passage}>
          {question.passageTitle ? <Text style={styles.passageTitle}>{question.passageTitle}</Text> : null}
          <RichText style={styles.passageText} text={question.passage} />
        </View>
      ) : null}
      <RichText style={styles.question} text={question.question} />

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
            <RichText style={styles.optionText} text={opt} />
          </Pressable>
        );
      })}

      {reveal ? (
        <View style={[styles.explanation, selected === question.answer ? styles.expRight : selected === null ? null : styles.expWrong]}>
          <Text style={[styles.explanationTitle, selected === question.answer ? { color: colors.success } : selected === null ? null : { color: colors.danger }]}>
            Answer: {LETTERS[question.answer]}
            {selected === null ? '  (not answered)' : selected === question.answer ? '  (correct)' : '  (wrong)'}
          </Text>
          {question.explanation ? (
            <Text style={styles.explanationText}>{question.explanation}</Text>
          ) : null}
          {allowReport ? (
            <Pressable onPress={() => reportQuestion(question)} hitSlop={8}>
              <Text style={styles.report}>Report a problem with this question</Text>
            </Pressable>
          ) : null}
        </View>
      ) : null}
    </View>
  );
}

const styles = sheet({
  metaRow: { flexDirection: 'row', alignItems: 'center', marginBottom: 8 },
  meta: { color: colors.muted, fontSize: 12 },
  star: { color: colors.primary, fontWeight: '800', fontSize: 13 },
  report: { color: colors.muted, fontSize: 12, marginTop: 8, textDecorationLine: 'underline' },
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
    backgroundColor: colors.soft,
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
  expRight: { backgroundColor: colors.successBg, borderWidth: 1, borderColor: colors.success },
  expWrong: { backgroundColor: colors.dangerBg, borderWidth: 1, borderColor: colors.danger },
  diagram: { width: '100%', height: 220, backgroundColor: '#fff', borderRadius: radius, marginBottom: 12 },
  passage: { backgroundColor: colors.card, borderWidth: 1, borderColor: colors.border, borderRadius: radius, padding: 12, marginBottom: 12 },
  passageTitle: { fontWeight: '800', color: colors.text, marginBottom: 6, fontSize: 15 },
  passageText: { color: colors.text, lineHeight: 22, fontSize: 15 },
  explanationTitle: { fontWeight: '700', color: colors.text, marginBottom: 4 },
  explanationText: { color: colors.text, lineHeight: 21 },
});
