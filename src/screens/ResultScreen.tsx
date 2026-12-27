import React, { useEffect, useState } from 'react';
import { FlatList, Pressable, Share, StyleSheet, Text, View } from 'react-native';
import { QuestionCard } from '../components/QuestionCard';
import { Button, Card, Screen } from '../components/ui';
import { formatTime } from '../exams';
import { colors, radius, sheet } from '../theme';
import { AttemptResult } from '../types';
import { useBookmarks } from '../useBookmarks';
import legal from '../data/legal.json';

interface Props {
  result: AttemptResult;
  saved: boolean;
  profileId?: number | null;
  onHome: () => void;
  onRetake?: () => void;
}

import { showResultInterstitial } from '../ads';

export function ResultScreen({ result, saved, profileId = null, onHome, onRetake }: Props) {
  const bookmarks = useBookmarks(profileId);
  useEffect(() => { showResultInterstitial(); }, []);
  const share = () =>
    Share.share({
      message: `I scored ${result.score}/${result.maxScore}${result.grade ? ` (${result.grade})` : ''} in ${result.title} on ${legal.appName}. Master Every Test. Can you beat me?`,
    }).catch(() => {});
  const [wrongOnly, setWrongOnly] = useState(true);
  const [showReview, setShowReview] = useState(false);
  const wrongCount = result.total - result.correct;

  const rows = result.questions
    .map((q, i) => ({ q, chosen: result.answers[i], number: i + 1 }))
    .filter((r) => !wrongOnly || r.chosen !== r.q.answer);

  const percent = result.maxScore === 0 ? 0 : (result.score / result.maxScore) * 100;
  const passColor = percent >= 50 ? colors.success : colors.danger;

  const header = (
    <View style={{ gap: 14, marginBottom: 14 }}>
      <Card style={{ alignItems: 'center', gap: 4 }}>
        <Text style={styles.label}>Your score</Text>
        <Text style={[styles.score, { color: passColor }]}>
          {result.score}
          <Text style={styles.outOf}> / {result.maxScore}</Text>
        </Text>
        {result.grade ? <Text style={styles.grade}>Grade {result.grade}</Text> : null}
        <Text style={styles.meta}>
          {result.correct} of {result.total} correct  |  Time used {formatTime(result.durationSec)}
        </Text>
      </Card>

      <Card style={{ gap: 12 }}>
        <Text style={styles.sectionTitle}>By subject</Text>
        {result.subjects.map((s) => (
          <View key={s.subject}>
            <View style={styles.subjectRow}>
              <Text style={styles.subjectName}>{s.subject}</Text>
              <Text style={styles.subjectScore}>
                {s.correct}/{s.total}  ({Math.round(s.percent)}%)
              </Text>
            </View>
            <View style={styles.barTrack}>
              <View
                style={[
                  styles.barFill,
                  { width: `${Math.round(s.percent)}%`, backgroundColor: s.percent >= 50 ? colors.success : colors.danger },
                ]}
              />
            </View>
          </View>
        ))}
      </Card>

      {!saved ? (
        <Text style={styles.notSaved}>This result was not saved (Guest mode).</Text>
      ) : null}

      <View style={{ flexDirection: 'row', gap: 10 }}>
        {onRetake ? <Button label="Retake" onPress={onRetake} style={{ flex: 1 }} /> : null}
        <Button label="Share" variant="outline" onPress={share} style={{ flex: 1 }} />
        <Button label="Home" variant="outline" onPress={onHome} style={{ flex: 1 }} />
      </View>

      {!showReview ? (
        <Button
          label={wrongCount > 0 ? `Review wrong and skipped answers (${wrongCount})` : 'Review all questions'}
          onPress={() => {
            setWrongOnly(wrongCount > 0);
            setShowReview(true);
          }}
        />
      ) : (
        <View style={styles.filterRow}>
          <Text style={styles.sectionTitle}>Review</Text>
          <Pressable onPress={() => setWrongOnly((w) => !w)} style={styles.filter}>
            <Text style={styles.filterText}>{wrongOnly ? 'Showing: wrong and skipped' : 'Showing: all'}</Text>
          </Pressable>
        </View>
      )}
    </View>
  );

  return (
    <Screen title="Result" subtitle={result.title} onBack={onHome}>
      <FlatList
        data={showReview ? rows : []}
        keyExtractor={(r) => String(r.number)}
        contentContainerStyle={{ padding: 16 }}
        ListHeaderComponent={header}
        ListEmptyComponent={showReview ? <Text style={styles.empty}>Nothing to review. Perfect score!</Text> : undefined}
        ItemSeparatorComponent={() => <View style={{ height: 14 }} />}
        renderItem={({ item }) => (
          <Card>
            <QuestionCard
              question={item.q}
              number={item.number}
              selected={item.chosen}
              reveal
              allowReport
              bookmarked={bookmarks.isSaved(item.q)}
              onToggleBookmark={bookmarks.enabled ? () => bookmarks.toggle(item.q) : undefined}
            />
          </Card>
        )}
      />
    </Screen>
  );
}

const styles = sheet({
  notSaved: { color: colors.warn, textAlign: 'center', fontWeight: '600' },
  label: { color: colors.muted, fontSize: 14 },
  score: { fontSize: 56, fontWeight: '800' },
  outOf: { fontSize: 22, color: colors.muted, fontWeight: '600' },
  grade: { fontSize: 20, fontWeight: '700', color: colors.text },
  meta: { color: colors.muted, marginTop: 4, textAlign: 'center' },
  sectionTitle: { fontSize: 17, fontWeight: '700', color: colors.text },
  subjectRow: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 6 },
  subjectName: { fontWeight: '600', color: colors.text },
  subjectScore: { color: colors.muted },
  barTrack: { height: 8, borderRadius: 4, backgroundColor: colors.track, overflow: 'hidden' },
  barFill: { height: 8, borderRadius: 4 },
  filterRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  filter: {
    paddingVertical: 6,
    paddingHorizontal: 12,
    borderRadius: radius,
    backgroundColor: colors.track,
  },
  filterText: { fontWeight: '600', color: colors.text, fontSize: 13 },
  empty: { textAlign: 'center', color: colors.muted, marginTop: 20 },
});
