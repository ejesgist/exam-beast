import React, { useCallback, useEffect, useState } from 'react';
import { ActivityIndicator, Alert, BackHandler, StyleSheet, Text, View } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { getDb, getMeta, saveAttempt, setMeta } from './src/db';
import { buildPaper } from './src/scoring';
import { colors, sheet } from './src/theme';
import { AttemptResult, CbtConfig, Profile, Route, User } from './src/types';
import { CbtScreen } from './src/screens/CbtScreen';
import { ExamScreen } from './src/screens/ExamScreen';
import { AttemptScreen } from './src/screens/AttemptScreen';
import { HistoryScreen } from './src/screens/HistoryScreen';
import { HomeScreen } from './src/screens/HomeScreen';
import { AboutScreen, ContactScreen, PrivacyScreen } from './src/screens/InfoScreens';
import { JambCourseScreen } from './src/screens/JambCourseScreen';
import { JambCoursesScreen } from './src/screens/JambCoursesScreen';
import { clearDelivered } from './src/reminders';
import { initAds, showCbtInterstitial } from './src/ads';
import { DailyStudyScreen } from './src/screens/DailyStudyScreen';
import { LearnScreen } from './src/screens/LearnScreen';
import { NewProfileScreen } from './src/screens/NewProfileScreen';
import { PinScreen } from './src/screens/PinScreen';
import { ProfilesScreen } from './src/screens/ProfilesScreen';
import { BookmarksScreen } from './src/screens/BookmarksScreen';
import { HowCbtScreen } from './src/screens/HowCbtScreen';
import { OnboardingScreen } from './src/screens/OnboardingScreen';
import { PracticeScreen } from './src/screens/PracticeScreen';
import { ProgressScreen } from './src/screens/ProgressScreen';
import { SettingsScreen } from './src/screens/SettingsScreen';
import { ResultScreen } from './src/screens/ResultScreen';
import { NavBar, TabId } from './src/components/NavBar';
import { TabContext } from './src/components/ui';

const GUEST: User = { kind: 'guest' };
const asUser = (p: Profile): User => ({ kind: 'profile', id: p.id, name: p.name });

export default function App() {
  const [ready, setReady] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [stack, setStack] = useState<Route[]>([{ name: 'profiles' }]);
  const [user, setUser] = useState<User | null>(null);
  const [busy, setBusy] = useState(false);
  const [onboarded, setOnboarded] = useState<boolean | null>(null);

  useEffect(() => {
    clearDelivered();
    initAds();
  }, []);

  useEffect(() => {
    getDb()
      .then(async () => {
        setOnboarded((await getMeta('onboarded')) === '1');
        setReady(true);
      })
      .catch((e) => setError(String(e?.message ?? e)));
  }, []);

  const push = useCallback((r: Route) => setStack((s) => [...s, r]), []);
  const pop = useCallback(() => setStack((s) => (s.length > 1 ? s.slice(0, -1) : s)), []);
  const home = useCallback(() => setStack([{ name: 'home' }]), []);

  const selectUser = useCallback((u: User) => {
    setUser(u);
    setStack([{ name: 'home' }]);
  }, []);
  const switchUser = useCallback(() => {
    setUser(null);
    setStack([{ name: 'profiles' }]);
  }, []);

  // Android back button walks back through the stack and exits only from the first screen.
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
        const { questions, totalSec } = await buildPaper(config, user && user.kind === 'profile' ? user.id : null);
        if (questions.length === 0) {
          Alert.alert('No questions', 'There are no questions for this selection yet.');
          return;
        }
        push({ name: 'cbt', config, questions, totalSec });
      } finally {
        setBusy(false);
      }
    },
    [busy, push, user]
  );

  const finishCbt = useCallback(
    async (result: AttemptResult) => {
      let saved = false;
      if (user && user.kind === 'profile') {
        try {
          await saveAttempt(result, user.id);
          saved = true;
        } catch {
          // the result is still shown even if saving to history fails
        }
      }
      // the result is calculated and saved first; the ad (if any) never blocks it
      await showCbtInterstitial(result.total).catch(() => {});
      // replace the CBT screen with the result so Back never returns to a finished paper
      setStack((s) => [...s.slice(0, -1), { name: 'result', result, saved }]);
    },
    [user]
  );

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

  if (onboarded === false) {
    return (
      <OnboardingScreen
        onDone={() => {
          setMeta('onboarded', '1').catch(() => {});
          setOnboarded(true);
        }}
      />
    );
  }

  const route = stack[stack.length - 1];
  const current: User = user ?? GUEST;
  let screen: React.ReactNode = null;

  switch (route.name) {
    case 'profiles':
      screen = (
        <ProfilesScreen
          key={stack.length}
          onPick={(p) => (p.hasPin ? push({ name: 'pin', profile: p }) : selectUser(asUser(p)))}
          onNew={() => push({ name: 'newProfile' })}
          onGuest={() => selectUser(GUEST)}
        />
      );
      break;
    case 'newProfile':
      screen = <NewProfileScreen onBack={pop} onCreated={(p) => selectUser(asUser(p))} />;
      break;
    case 'pin':
      screen = (
        <PinScreen
          profile={route.profile}
          onBack={pop}
          onUnlocked={() => selectUser(asUser(route.profile))}
          onReset={() => setStack([{ name: 'profiles' }])}
        />
      );
      break;
    case 'home':
      screen = (
        <HomeScreen
          user={current}
          onOpenExam={(exam) => push(exam === 'JAMB' ? { name: 'jambCourses' } : { name: 'exam', exam })}
          onOpenHistory={() => push({ name: 'history' })}
          onProgress={() => push({ name: 'progress' })}
          onBookmarks={() => push({ name: 'daily' })}
          onPractice={() => push({ name: 'practice' })}
          onSettings={() => push({ name: 'settings' })}
          onSwitchUser={switchUser}
          onAbout={() => push({ name: 'about' })}
          onContact={() => push({ name: 'contact' })}
          onPrivacy={() => push({ name: 'privacy' })}
        />
      );
      break;
    case 'jambCourses':
      screen = (
        <JambCoursesScreen user={current} onBack={pop} onPick={(course) => push({ name: 'jambCourse', course })} />
      );
      break;
    case 'jambCourse':
      screen = (
        <JambCourseScreen
          course={route.course}
          onBack={pop}
          onLearn={(subject) => push({ name: 'learn', exam: 'JAMB', subject })}
          onStartCbt={startCbt}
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
      screen = (
        <LearnScreen
          key={stack.length}
          exam={route.exam}
          subject={route.subject}
          onBack={pop}
          profileId={current.kind === 'profile' ? current.id : null}
          initialTopic={route.topic}
          limit={route.limit}
        />
      );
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
          saved={route.saved}
          profileId={current.kind === 'profile' ? current.id : null}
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
      screen = (
        <HistoryScreen
          user={current}
          onBack={pop}
          onOpen={(attempt) => push({ name: 'attempt', attempt })}
        />
      );
      break;
    case 'attempt':
      screen =
        current.kind === 'profile' ? (
          <AttemptScreen attempt={route.attempt} profileId={current.id} onBack={pop} />
        ) : (
          <HistoryScreen user={current} onBack={pop} onOpen={() => {}} />
        );
      break;
    case 'progress':
      screen = (
        <ProgressScreen
          user={current}
          onBack={pop}
          onResults={() => push({ name: 'history' })}
          onPractice={(subject, topic) => push({ name: 'learn', exam: 'WAEC', subject, topic, limit: 20 })}
        />
      );
      break;
    case 'daily':
      screen = <DailyStudyScreen onBack={pop} />;
      break;
    case 'bookmarks':
      screen = <BookmarksScreen user={current} onBack={pop} />;
      break;
    case 'practice':
      screen = (
        <PracticeScreen
          onBack={pop}
          onStart={(subject, topic, count) =>
            push({ name: 'learn', exam: 'WAEC', subject, topic, limit: count })
          }
        />
      );
      break;
    case 'settings':
      screen = (
        <SettingsScreen
          onBack={pop}
          onSaved={() => push({ name: 'bookmarks' })}
          onHow={() => push({ name: 'howCbt' })}
          onAbout={() => push({ name: 'about' })}
          onContact={() => push({ name: 'contact' })}
          onPrivacy={() => push({ name: 'privacy' })}
        />
      );
      break;
    case 'howCbt':
      screen = <HowCbtScreen onBack={pop} />;
      break;
    case 'about':
      screen = <AboutScreen onBack={pop} />;
      break;
    case 'contact':
      screen = <ContactScreen onBack={pop} />;
      break;
    case 'privacy':
      screen = <PrivacyScreen onBack={pop} />;
      break;
  }

  const TAB_ROUTES: Record<string, TabId> = { home: 'home', practice: 'practice', progress: 'progress', daily: 'daily', settings: 'settings' };
  const activeTab = TAB_ROUTES[route.name];
  // the bar shows only on the main screens, never during an exam, Learn questions or onboarding
  const pickTab = (t: TabId) => {
    if (t === activeTab) return;
    setStack(t === 'home' ? [{ name: 'home' }] : [{ name: 'home' }, { name: t } as Route]);
  };

  return (
    <SafeAreaProvider>
      <View style={{ flex: 1, backgroundColor: colors.bg }}>
        <TabContext.Provider value={activeTab !== undefined}>
          <View style={{ flex: 1 }}>{screen}</View>
        </TabContext.Provider>
        {activeTab !== undefined ? <NavBar active={activeTab} onPick={pickTab} /> : null}
      </View>
    </SafeAreaProvider>
  );
}

const styles = sheet({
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
