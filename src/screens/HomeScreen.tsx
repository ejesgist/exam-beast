import React from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { Button, Screen } from '../components/ui';
import { EXAMS, EXAM_ORDER } from '../exams';
import { colors, radius } from '../theme';
import { ExamId, User } from '../types';

interface Props {
  user: User;
  onOpenExam: (exam: ExamId) => void;
  onOpenHistory: () => void;
  onSwitchUser: () => void;
  onAbout: () => void;
  onContact: () => void;
  onPrivacy: () => void;
}

export function HomeScreen({
  user,
  onOpenExam,
  onOpenHistory,
  onSwitchUser,
  onAbout,
  onContact,
  onPrivacy,
}: Props) {
  const name = user.kind === 'profile' ? user.name : 'Guest';
  return (
    <Screen title="Exam Beast" subtitle="Master Every Test.">
      <ScrollView contentContainerStyle={styles.content}>
        <View style={styles.userBar}>
          <View style={{ flex: 1 }}>
            <Text style={styles.studying}>Studying as</Text>
            <Text style={styles.userName}>
              {name}
              {user.kind === 'guest' ? '  (scores not saved)' : ''}
            </Text>
          </View>
          <Pressable onPress={onSwitchUser} style={styles.switch}>
            <Text style={styles.switchText}>Switch</Text>
          </Pressable>
        </View>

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
              <View style={styles.badge}>
                <Text style={[styles.badgeText, { color: exam.color }]}>{id}</Text>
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
        <Button label="My results history" variant="outline" onPress={onOpenHistory} />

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
      </ScrollView>
    </Screen>
  );
}

const styles = StyleSheet.create({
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
  userName: { color: colors.text, fontSize: 16, fontWeight: '800' },
  switch: {
    paddingVertical: 8,
    paddingHorizontal: 16,
    borderRadius: 20,
    backgroundColor: colors.selectedBg,
  },
  switchText: { color: colors.primaryDark, fontWeight: '800' },
  heading: { fontSize: 16, color: colors.muted, fontWeight: '600' },
  examCard: { padding: 18, borderRadius: radius, flexDirection: 'row', alignItems: 'center', gap: 14 },
  badge: {
    width: 64,
    height: 64,
    borderRadius: 32,
    backgroundColor: '#fff',
    alignItems: 'center',
    justifyContent: 'center',
  },
  badgeText: { fontSize: 14, fontWeight: '900', letterSpacing: 0.5 },
  examName: { color: '#fff', fontSize: 22, fontWeight: '800' },
  examBlurb: { color: 'rgba(255,255,255,0.9)', fontSize: 14 },
  links: { flexDirection: 'row', justifyContent: 'center', alignItems: 'center', gap: 12, marginTop: 10 },
  link: { color: colors.primary, fontWeight: '700' },
  dot: { color: colors.border },
});
