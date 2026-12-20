import React, { useCallback, useEffect, useState } from 'react';
import { ActivityIndicator, Alert, BackHandler, StyleSheet, Text, View } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { getDb, saveAttempt } from './src/db';
import { buildPaper } from './src/scoring';
import { colors } from './src/theme';
import { AttemptResult, CbtConfig, ExamId, Route } from './src/types';
import { CbtScreen } from './src/screens/CbtScreen';
import { ExamScreen } from './src/screens/ExamScreen';
import { HistoryScreen } from './src/screens/HistoryScreen';
import { HomeScreen } from './src/screens/HomeScreen';
import { LearnScreen } from './src/screens/LearnScreen';
import { ResultScreen } from './src/screens/ResultScreen';

export default function App() {
  const [ready, setReady] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [stack, setStack] = useState<Route[]>([{ name: 'home' }]);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    getDb()
      .then(() => setReady(true))
      .catch((e) => setError(String(e?.message ?? e)));
  }, []);

  const push = useCallback((r: Route) => setStack((s) => [...s, r]), []);
  const pop = useCallback(() => setStack((s) => (s.length > 1 ? s.slice(0, -1) : s)), []);
  const home = useCallback(() => setStack([{ name: 'home' }]), []);

  // Android back button walks back through the stack and exits only from Home.
  useEffect(() => {
    const sub = BackHandler.addEventListener('hardwareBackPress', () => {
      if (stack.length > 1) {
        const top = stack[stack.length - 1];
        if (top.name === 'result') home();
        else pop();
        return true;
      }
      return false;
    });
    return () => sub.remove();
  }, [stack, pop, home]);

  const startCbt = useCallback(
    async (config: CbtConfig) => {
      if (busy) return;
      setBusy(true);
      try {
        const { questions, totalSec } = await buildPaper(config);
        if (questions.length === 0) {
          Alert.alert('No questions', 'There are no questions for this selection yet.');
          return;
        }
        push({ name: 'cbt', config, questions, totalSec });
      } finally {
        setBusy(false);
      }
    },
    [busy, push]
  );

  const finishCbt = useCallback(async (result: AttemptResult) => {
    try {
      await saveAttempt(result);
    } catch {
      // the result is still shown even if saving to history fails
    }
    // replace the CBT screen with the result so Back never returns to a finished paper
    setStack((s) => [...s.slice(0, -1), { name: 'result', result }]);
  }, []);

  if (error) {
    return (
      <View style={styles.center}>
        <Text style={styles.errorTitle}>Could not open the question bank</Text>
        <Text style={styles.errorText}>{error}</Text>
      </View>
    );
  }
  if (!ready) {
    return (
      <View style={styles.center}>
        <ActivityIndicator size="large" color={colors.primary} />
        <Text style={styles.loading}>Preparing questions...</Text>
      </View>
    );
  }

  const route = stack[stack.length - 1];
  let screen: React.ReactNode = null;

  switch (route.name) {
    case 'home':
      screen = (
        <HomeScreen
          onOpenExam={(exam: ExamId) => push({ name: 'exam', exam })}
          onOpenHistory={() => push({ name: 'history' })}
        />
      );
      break;
    case 'exam':
      screen = (
        <ExamScreen
          exam={route.exam}
          onBack={pop}
          onLearn={(subject) => push({ name: 'learn', exam: route.exam, subject })}
          onStartCbt={startCbt}
        />
      );
      break;
    case 'learn':
      screen = <LearnScreen exam={route.exam} subject={route.subject} onBack={pop} />;
      break;
    case 'cbt':
      screen = (
        <CbtScreen
          key={stack.length}
          config={route.config}
          questions={route.questions}
          totalSec={route.totalSec}
          onFinish={finishCbt}
          onExit={pop}
        />
      );
      break;
    case 'result':
      screen = (
        <ResultScreen
          result={route.result}
          onHome={home}
          onRetake={async () => {
            const config: CbtConfig = {
              exam: route.result.exam,
              subjects: route.result.subjects.map((s) => s.subject),
              title: route.result.title,
            };
            home();
            await startCbt(config);
          }}
        />
      );
      break;
    case 'history':
      screen = <HistoryScreen onBack={pop} />;
      break;
  }

  return <SafeAreaProvider>{screen}</SafeAreaProvider>;
}

const styles = StyleSheet.create({
  center: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.bg,
    padding: 24,
    gap: 12,
  },
  loading: { color: colors.muted },
  errorTitle: { fontSize: 18, fontWeight: '700', color: colors.danger },
  errorText: { color: colors.muted, textAlign: 'center' },
});
