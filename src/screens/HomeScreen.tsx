import React, { useEffect, useState } from 'react';
import { Image, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { Button, Screen } from '../components/ui';
import { AdBanner } from '../components/AdBanner';
import { EXAMS, EXAM_ORDER } from '../exams';
import { getMeta, getStreak, getTodayCount } from '../db';
import { colors, radius, sheet } from '../theme';
import { ExamId, User } from '../types';

const LOGOS: Record<string, number> = {
  JAMB: require('../../assets/logos/jamb.png'),
  WAEC: require('../../assets/logos/waec.png'),
  NECO: require('../../assets/logos/neco.png'),
};

interface Props {
  user: User;
  onOpenExam: (exam: ExamId) => void;
  onOpenHistory: () => void;
  onProgress: () => void;
  onBookmarks: () => void;
  onPractice: () => void;
  onSettings: () => void;
  onSwitchUser: () => void;
  onAbout: () => void;
  onContact: () => void;
  onPrivacy: () => void;
}

export function HomeScreen({
  user,
  onOpenExam,
  onOpenHistory,
  onProgress,
  onBookmarks,
  onPractice,
  onSettings,
  onSwitchUser,
  onAbout,
  onContact,
  onPrivacy,
}: Props) {
  const name = user.kind === 'profile' ? user.name : 'Guest';
  const [streak, setStreak] = useState(0);
  const [goal, setGoal] = useState<string[]>([]);
  const [dailyGoal, setDailyGoal] = useState(20);
  const [today, setToday] = useState(0);
  useEffect(() => {
    getMeta('goal_exams').then((v) => setGoal(v ? v.split(',') : [])).catch(() => {});
    getMeta('goal_daily').then((v) => setDailyGoal(v ? Number(v) : 20)).catch(() => {});
    if (user.kind === 'profile') getTodayCount(user.id).then(setToday).catch(() => {});
  }, [user]);
  const order = [...EXAM_ORDER].sort((a, b) => Number(goal.includes(b)) - Number(goal.includes(a)));
  useEffect(() => {
    if (user.kind === 'profile') getStreak(user.id).then(setStreak).catch(() => {});
  }, [user]);
  return (
    <Screen title="Exam Beast" titleSize={32} subtitle="Master Every Test.">
      <ScrollView contentContainerStyle={styles.content}>
        <View style={styles.userBar}>
          <View style={{ flex: 1 }}>
            <Text style={styles.studying}>Studying as</Text>
            <Text style={styles.userName}>
              {name}
              {user.kind === 'guest' ? '  (scores not saved)' : ''}
            </Text>
            {streak > 0 ? (
              <Text style={styles.streak}>
                {streak} day{streak === 1 ? '' : 's'} streak. Keep it going!
              </Text>
            ) : null}
          </View>
          <Pressable onPress={onSwitchUser} style={styles.switch}>
            <Text style={styles.switchText}>Switch</Text>
          </Pressable>
        </View>

        <Text style={styles.heading}>Choose your exam</Text>
        {user.kind === 'profile' ? (
          <View style={styles.goalCard}>
            <Text style={styles.goalTitle}>
              {today >= dailyGoal ? 'Daily goal reached. Well done!' : `Today's goal: ${today} of ${dailyGoal} questions`}
            </Text>
            <View style={styles.goalTrack}>
              <View style={[styles.goalFill, { width: `${Math.min(100, Math.round((today / dailyGoal) * 100))}%` }]} />
            </View>
          </View>
        ) : null}
        {order.map((id) => {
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
              <View style={styles.badge}>
                <Image source={LOGOS[id]} style={styles.logo} resizeMode="contain" />
              </View>
              <View style={{ flex: 1, gap: 4 }}>
                <Text style={styles.examName}>{exam.name}</Text>
                <Text style={styles.examBlurb}>
                  {id === 'JAMB' ? 'Pick your course, practise your subjects. Scored out of 400' : exam.blurb}
                </Text>
              </View>
            </Pressable>
          );
        })}

        <View style={{ height: 4 }} />
        <Button label="Practice (build your own set)" onPress={onPractice} />
        <Text style={styles.practiceDesc}>
          Pick any subject and topic, choose 10, 20 or 50 questions, and see each answer as soon as you tap.
        </Text>
        <View style={styles.grid}>
          <Button label="My progress" variant="outline" onPress={onProgress} style={styles.half} />
          <Button label="My results" variant="outline" onPress={onOpenHistory} style={styles.half} />
        </View>
        <View style={styles.grid}>
          <Button label="Study Reminder" variant="outline" onPress={onBookmarks} style={styles.half} />
          <Button label="More" variant="outline" onPress={onSettings} style={styles.half} />
        </View>

        <View style={styles.links}>
          <Pressable onPress={onAbout} hitSlop={8}>
            <Text style={styles.link}>About us</Text>
          </Pressable>
          <Text style={styles.dot}>|</Text>
          <Pressable onPress={onContact} hitSlop={8}>
            <Text style={styles.link}>Contact us</Text>
          </Pressable>
          <Text style={styles.dot}>|</Text>
          <Pressable onPress={onPrivacy} hitSlop={8}>
            <Text style={styles.link}>Privacy policy</Text>
          </Pressable>
        </View>
        <AdBanner />
      </ScrollView>
    </Screen>
  );
}

const styles = sheet({
  content: { padding: 16, gap: 14, paddingBottom: 32 },
  userBar: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.card,
    borderRadius: radius,
    borderWidth: 1,
    borderColor: colors.border,
    padding: 12,
    gap: 12,
  },
  studying: { color: colors.muted, fontSize: 12 },
  goalCard: { backgroundColor: colors.card, borderRadius: radius, padding: 14, borderWidth: 1, borderColor: colors.border, gap: 8 },
  goalTitle: { color: colors.text, fontWeight: '700', fontSize: 14 },
  goalTrack: { height: 8, borderRadius: 4, backgroundColor: colors.track, overflow: 'hidden' },
  goalFill: { height: 8, backgroundColor: colors.primary },
  streak: { color: colors.primary, fontWeight: '700', fontSize: 12, marginTop: 2 },
  grid: { flexDirection: 'row', gap: 10 },
  half: { flex: 1, paddingHorizontal: 8 },
  userName: { color: colors.text, fontSize: 16, fontWeight: '800' },
  switch: {
    paddingVertical: 8,
    paddingHorizontal: 16,
    borderRadius: 20,
    backgroundColor: colors.selectedBg,
  },
  practiceDesc: { color: colors.muted, fontSize: 12, lineHeight: 17, textAlign: 'center', marginTop: -4 },
  switchText: { color: colors.onSelected, fontWeight: '800' },
  heading: { fontSize: 16, color: colors.muted, fontWeight: '600' },
  examCard: { padding: 18, borderRadius: radius, flexDirection: 'row', alignItems: 'center', gap: 14 },
  badge: {
    width: 64,
    height: 64,
    borderRadius: 32,
    backgroundColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
  logo: { width: 52, height: 52 },
  badgeText: { fontSize: 14, fontWeight: '900', letterSpacing: 0.5 },
  examName: { color: '#fff', fontSize: 22, fontWeight: '800' },
  examBlurb: { color: 'rgba(255,255,255,0.9)', fontSize: 14 },
  links: { flexDirection: 'row', justifyContent: 'center', alignItems: 'center', gap: 12, marginTop: 10 },
  link: { color: colors.primary, fontWeight: '700' },
  dot: { color: colors.border },
});
