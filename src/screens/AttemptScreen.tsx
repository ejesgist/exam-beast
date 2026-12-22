import React, { useEffect, useState } from 'react';
import { ActivityIndicator, StyleSheet, Text } from 'react-native';
import { Screen } from '../components/ui';
import { getAttemptReview } from '../db';
import { colors } from '../theme';
import { AttemptResult, AttemptRow } from '../types';
import { ResultScreen } from './ResultScreen';

interface Props {
  attempt: AttemptRow;
  profileId: number;
  onBack: () => void;
}

/** Opens a saved result from History with every question, your answer and the explanation. */
export function AttemptScreen({ attempt, profileId, onBack }: Props) {
  const [result, setResult] = useState<AttemptResult | null | undefined>(undefined);

  useEffect(() => {
    getAttemptReview(attempt, profileId)
      .then(setResult)
      .catch(() => setResult(null));
  }, [attempt, profileId]);

  if (result === undefined) {
    return (
      <Screen title="Result" subtitle={attempt.title} onBack={onBack}>
        <ActivityIndicator style={{ marginTop: 40 }} color={colors.primary} />
      </Screen>
    );
  }
  if (result === null) {
    return (
      <Screen title="Result" subtitle={attempt.title} onBack={onBack}>
        <Text style={styles.empty}>The question details for this result were not saved.</Text>
      </Screen>
    );
  }
  return <ResultScreen result={result} saved profileId={profileId} onHome={onBack} />;
}

const styles = StyleSheet.create({
  empty: { textAlign: 'center', color: colors.muted, marginTop: 40, padding: 16 },
});
