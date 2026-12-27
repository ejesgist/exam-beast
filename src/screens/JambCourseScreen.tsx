import React, { useEffect, useMemo, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { Button, Card, Screen } from '../components/ui';
import { COMPULSORY_SUBJECT, Course, optionsFor } from '../data/courses';
import { getSubjects } from '../db';
import { colors, radius, sheet } from '../theme';
import { CbtConfig } from '../types';

interface Props {
  course: Course;
  onBack: () => void;
  onLearn: (subject: string) => void;
  onStartCbt: (config: CbtConfig) => void;
}

export function JambCourseScreen({ course, onBack, onLearn, onStartCbt }: Props) {
  const [selections, setSelections] = useState<string[][]>(() => course.picks.map(() => []));
  const [counts, setCounts] = useState<Record<string, number> | null>(null);

  useEffect(() => {
    getSubjects('JAMB').then((rows) => {
      const map: Record<string, number> = {};
      rows.forEach((r) => (map[r.subject] = r.n));
      setCounts(map);
    });
  }, []);

  const toggle = (group: number, subject: string) => {
    setSelections((cur) =>
      cur.map((chosen, i) => {
        if (i !== group) return chosen;
        const need = course.picks[group].count;
        if (chosen.includes(subject)) return chosen.filter((s) => s !== subject);
        if (need === 1) return [subject]; // single choice: tapping another swaps it
        return chosen.length < need ? [...chosen, subject] : chosen;
      })
    );
  };

  const complete = course.picks.every((p, i) => selections[i].length === p.count);
  const subjects = useMemo(
    () => [COMPULSORY_SUBJECT, ...course.fixed, ...selections.flat()],
    [course, selections]
  );
  const available = (s: string) => (counts?.[s] ?? 0) > 0;
  const withQuestions = subjects.filter(available);
  const missing = subjects.filter((s) => !available(s));

  return (
    <Screen title={course.name} subtitle="Your JAMB subject combination" onBack={onBack} banner="top">
      <ScrollView contentContainerStyle={styles.content}>
        <Card style={{ gap: 10 }}>
          <Text style={styles.heading}>Required subjects</Text>
          <View style={styles.chips}>
            <Chip label={`${COMPULSORY_SUBJECT} (compulsory)`} state="locked" />
            {course.fixed.map((s) => (
              <Chip key={s} label={s} state="locked" />
            ))}
          </View>
        </Card>

        {course.picks.map((p, i) => {
          const options = optionsFor(course, i, selections);
          return (
            <Card key={i} style={{ gap: 10 }}>
              <Text style={styles.heading}>
                {p.count === 1 ? 'Choose 1 subject' : `Choose ${p.count} subjects`}
                <Text style={styles.sub}>  ({selections[i].length}/{p.count})</Text>
              </Text>
              <View style={styles.chips}>
                {options.map((s) => (
                  <Chip
                    key={s}
                    label={s}
                    state={selections[i].includes(s) ? 'selected' : 'open'}
                    onPress={() => toggle(i, s)}
                  />
                ))}
              </View>
            </Card>
          );
        })}

        {complete ? (
          <>
            <Text style={styles.heading}>Study (Learn)</Text>
            {subjects.map((s) => {
              const n = counts?.[s] ?? 0;
              return (
                <Pressable key={s} disabled={n === 0} onPress={() => onLearn(s)}>
                  <Card style={[styles.row, n === 0 && { opacity: 0.55 }]}>
                    <Text style={styles.subject}>{s}</Text>
                    <Text style={styles.count}>{n > 0 ? 'Study' : 'Coming soon'}</Text>
                  </Card>
                </Pressable>
              );
            })}

            {missing.length > 0 && counts ? (
              <Text style={styles.notice}>
                No questions yet for: {missing.join(', ')}. CBT will use the subjects that have questions.
              </Text>
            ) : null}

            <Button
              label="Start JAMB CBT"
              disabled={withQuestions.length === 0}
              onPress={() =>
                onStartCbt({
                  exam: 'JAMB',
                  subjects: withQuestions,
                  title: `JAMB: ${course.name}`,
                })
              }
            />
          </>
        ) : (
          <Text style={styles.notice}>Choose your subjects above to continue.</Text>
        )}

        <Text style={styles.verify}>
          Always confirm your subject combination in the official JAMB brochure and with your chosen
          institution before you register.
        </Text>
      </ScrollView>
    </Screen>
  );
}

function Chip({
  label,
  state,
  onPress,
}: {
  label: string;
  state: 'locked' | 'open' | 'selected';
  onPress?: () => void;
}) {
  const selected = state === 'selected';
  const locked = state === 'locked';
  return (
    <Pressable
      disabled={locked}
      onPress={onPress}
      style={[
        styles.chip,
        locked && { backgroundColor: colors.selectedBg, borderColor: colors.selectedBg },
        selected && { backgroundColor: colors.primary, borderColor: colors.primary },
      ]}
    >
      <Text style={[styles.chipText, selected && { color: '#fff' }, locked && { color: colors.onSelected }]}>
        {selected ? '\u2713 ' : ''}
        {label}
      </Text>
    </Pressable>
  );
}

const styles = sheet({
  content: { padding: 16, gap: 12, paddingBottom: 32 },
  heading: { fontSize: 16, fontWeight: '800', color: colors.text },
  sub: { fontWeight: '600', color: colors.muted, fontSize: 13 },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  chip: {
    paddingVertical: 9,
    paddingHorizontal: 14,
    borderRadius: 20,
    borderWidth: 1.5,
    borderColor: colors.border,
    backgroundColor: colors.card,
  },
  chipText: { fontWeight: '700', color: colors.text },
  row: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  subject: { fontSize: 16, fontWeight: '700', color: colors.text },
  count: { color: colors.muted },
  notice: { color: colors.muted, fontSize: 14, lineHeight: 20 },
  verify: {
    color: colors.muted,
    fontSize: 12,
    lineHeight: 18,
    backgroundColor: colors.soft,
    padding: 12,
    borderRadius: radius,
  },
});
