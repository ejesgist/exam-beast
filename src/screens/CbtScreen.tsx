import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Alert, BackHandler, Modal, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { QuestionCard } from '../components/QuestionCard';
import { Button, Screen } from '../components/ui';
import { formatTime } from '../exams';
import { computeResult } from '../scoring';
import { colors, radius, sheet } from '../theme';
import { AttemptResult, CbtConfig, Question } from '../types';

interface Props {
  config: CbtConfig;
  questions: Question[];
  totalSec: number;
  onFinish: (result: AttemptResult) => void;
  onExit: () => void;
}

export function CbtScreen({ config, questions, totalSec, onFinish, onExit }: Props) {
  const [index, setIndex] = useState(0);
  const [answers, setAnswers] = useState<(number | null)[]>(() => questions.map(() => null));
  const [marked, setMarked] = useState<boolean[]>(() => questions.map(() => false));
  const [showNav, setShowNav] = useState(false);
  const [showSubmit, setShowSubmit] = useState(false);
  const endAt = useRef(Date.now() + totalSec * 1000);
  const [secondsLeft, setSecondsLeft] = useState(totalSec);
  const submitted = useRef(false);
  const latest = useRef({ answers, config, questions });
  latest.current = { answers, config, questions };

  const submit = useCallback(() => {
    if (submitted.current) return;
    submitted.current = true;
    const used = Math.min(totalSec, Math.round(totalSec - (endAt.current - Date.now()) / 1000));
    const { answers: a, config: c, questions: q } = latest.current;
    onFinish(computeResult(c, q, a, Math.max(0, used)));
  }, [onFinish, totalSec]);

  useEffect(() => {
    const timer = setInterval(() => {
      const left = Math.max(0, Math.ceil((endAt.current - Date.now()) / 1000));
      setSecondsLeft(left);
      if (left === 0) {
        clearInterval(timer);
        Alert.alert('Time up', 'Your paper has been submitted automatically.');
        submit();
      }
    }, 1000);
    return () => clearInterval(timer);
  }, [submit]);

  const subjectList = useMemo(() => Array.from(new Set(questions.map((q) => q.subject))), [questions]);
  const q = questions[index];
  const unanswered = answers.filter((a) => a === null).length;

  const flaggedCount = marked.filter(Boolean).length;

  /** Jump to the next question (after the current one, wrapping round) that matches. */
  const goToNext = (match: (i: number) => boolean) => {
    for (let step = 1; step <= questions.length; step++) {
      const i = (index + step) % questions.length;
      if (match(i)) {
        setIndex(i);
        setShowNav(false);
        setShowSubmit(false);
        return;
      }
    }
  };

  const confirmExit = () =>
    Alert.alert('Leave this paper?', 'Your progress will be lost and no result will be saved.', [
      { text: 'Stay', style: 'cancel' },
      { text: 'Leave', style: 'destructive', onPress: onExit },
    ]);

  // Android back button asks for confirmation instead of silently losing the paper.
  // Handlers run newest-first, so this one wins over the app-level handler.
  const confirmExitRef = useRef(confirmExit);
  confirmExitRef.current = confirmExit;
  useEffect(() => {
    const sub = BackHandler.addEventListener('hardwareBackPress', () => {
      confirmExitRef.current();
      return true;
    });
    return () => sub.remove();
  }, []);

  const lowTime = secondsLeft <= 300;

  return (
    <Screen
      title={config.exam === 'JAMB' ? 'JAMB UTME CBT' : `${config.exam} ${config.subjects[0]}`}
      subtitle={`Question ${index + 1} of ${questions.length}`}
      onBack={confirmExit}
      right={
        <View style={[styles.timer, lowTime && { backgroundColor: colors.danger }]}>
          <Text style={styles.timerText}>{formatTime(secondsLeft)}</Text>
        </View>
      }
    >
      {subjectList.length > 1 ? (
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.subjectTabs}>
          {subjectList.map((s) => {
            const active = q.subject === s;
            return (
              <Pressable
                key={s}
                onPress={() => setIndex(questions.findIndex((x) => x.subject === s))}
                style={[styles.subjectTab, active && { backgroundColor: colors.primary }]}
              >
                <Text style={[styles.subjectTabText, active && { color: '#fff' }]}>{s}</Text>
              </Pressable>
            );
          })}
        </ScrollView>
      ) : null}

      <ScrollView contentContainerStyle={styles.content}>
        {showNav ? (
          <View style={styles.navPanel}>
            <Text style={styles.navTitle}>
              Answered {questions.length - unanswered}/{questions.length}. Orange = flagged to check later.
            </Text>
            <View style={styles.grid}>
              {questions.map((item, i) => {
                const isAnswered = answers[i] !== null;
                const isMarked = marked[i];
                return (
                  <Pressable
                    key={item.id}
                    onPress={() => {
                      setIndex(i);
                      setShowNav(false);
                    }}
                    style={[
                      styles.cell,
                      isAnswered && { backgroundColor: colors.primary, borderColor: colors.primary },
                      isMarked && { backgroundColor: colors.warn, borderColor: colors.warn },
                      i === index && { borderColor: colors.text, borderWidth: 2.5 },
                    ]}
                  >
                    <Text style={[styles.cellText, (isAnswered || isMarked) && { color: '#fff' }]}>{i + 1}</Text>
                  </Pressable>
                );
              })}
            </View>
          </View>
        ) : (
          <QuestionCard
            question={q}
            number={index + 1}
            selected={answers[index]}
            reveal={false}
            onSelect={(i) =>
              setAnswers((cur) => cur.map((a, k) => (k === index ? (a === i ? null : i) : a)))
            }
          />
        )}
        {!showNav ? (
          <Text style={styles.flagHint}>
            {marked[index]
              ? 'Flagged. You can come back to this question before you submit.'
              : 'Not sure? Tap Flag to come back to this question later.'}
          </Text>
        ) : null}
      </ScrollView>

      <Modal visible={showSubmit} transparent animationType="fade" onRequestClose={() => setShowSubmit(false)}>
        <View style={styles.backdrop}>
          <View style={styles.dialog}>
            <Text style={styles.dialogTitle}>Submit paper?</Text>
            <Text style={styles.dialogLine}>Answered: {questions.length - unanswered} of {questions.length}</Text>
            <Text style={styles.dialogLine}>Not answered: {unanswered}</Text>
            <Text style={styles.dialogLine}>Flagged to check: {flaggedCount}</Text>
            <View style={{ gap: 8, marginTop: 14 }}>
              {unanswered > 0 ? (
                <Button
                  label={`Go to not answered (${unanswered})`}
                  variant="outline"
                  onPress={() => goToNext((i) => answers[i] === null)}
                />
              ) : null}
              {flaggedCount > 0 ? (
                <Button
                  label={`Go to flagged (${flaggedCount})`}
                  variant="outline"
                  onPress={() => goToNext((i) => marked[i])}
                />
              ) : null}
              <Button label="Keep going" variant="outline" onPress={() => setShowSubmit(false)} />
              <Button
                label="Submit now"
                onPress={() => {
                  setShowSubmit(false);
                  submit();
                }}
              />
            </View>
          </View>
        </View>
      </Modal>

      <View style={styles.footer}>
        <View style={styles.footerRow}>
          <Button
            label="Previous"
            variant="outline"
            disabled={index === 0}
            onPress={() => setIndex((i) => Math.max(0, i - 1))}
            style={styles.flex}
          />
          <Button
            label={marked[index] ? 'Unflag' : 'Flag'}
            variant="outline"
            onPress={() => setMarked((cur) => cur.map((m, k) => (k === index ? !m : m)))}
            style={styles.flex}
          />
          <Button
            label="Next"
            variant="outline"
            disabled={index === questions.length - 1}
            onPress={() => setIndex((i) => Math.min(questions.length - 1, i + 1))}
            style={styles.flex}
          />
        </View>
        <View style={styles.footerRow}>
          <Button
            label={showNav ? 'Back to question' : 'All questions'}
            variant="outline"
            onPress={() => setShowNav((s) => !s)}
            style={styles.flex}
          />
          <Button label="Submit" onPress={() => setShowSubmit(true)} style={styles.flex} />
        </View>
      </View>
    </Screen>
  );
}

const styles = sheet({
  timer: {
    backgroundColor: 'rgba(255,255,255,0.2)',
    paddingVertical: 6,
    paddingHorizontal: 12,
    borderRadius: 20,
  },
  timerText: { color: '#fff', fontWeight: '800', fontSize: 16, fontVariant: ['tabular-nums'] },
  subjectTabs: { paddingHorizontal: 16, paddingVertical: 10, gap: 8 },
  subjectTab: {
    paddingVertical: 8,
    paddingHorizontal: 14,
    borderRadius: 20,
    backgroundColor: colors.track,
  },
  subjectTabText: { fontWeight: '700', color: colors.text },
  content: { padding: 16 },
  footer: {
    padding: 12,
    gap: 8,
    backgroundColor: colors.card,
    borderTopWidth: 1,
    borderTopColor: colors.border,
  },
  footerRow: { flexDirection: 'row', gap: 8 },
  flex: { flex: 1, paddingHorizontal: 6, paddingVertical: 12 },
  navPanel: {
    backgroundColor: colors.card,
    borderRadius: radius,
    padding: 14,
    borderWidth: 1,
    borderColor: colors.border,
  },
  flagHint: { color: colors.muted, fontSize: 13, marginTop: 12, textAlign: 'center' },
  backdrop: { flex: 1, backgroundColor: 'rgba(0,0,0,0.5)', justifyContent: 'center', padding: 24 },
  dialog: { backgroundColor: colors.card, borderRadius: radius, padding: 20 },
  dialogTitle: { fontSize: 20, fontWeight: '800', color: colors.text, marginBottom: 10 },
  dialogLine: { fontSize: 16, color: colors.text, marginBottom: 4 },
  navTitle: { color: colors.muted, marginBottom: 12 },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  cell: {
    width: 44,
    height: 44,
    borderRadius: 10,
    borderWidth: 1.5,
    borderColor: colors.border,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.card,
  },
  cellText: { fontWeight: '700', color: colors.text },
});
