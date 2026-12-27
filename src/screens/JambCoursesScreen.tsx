import React, { useEffect, useMemo, useState } from 'react';
import { Pressable, SectionList, StyleSheet, Text, TextInput, View } from 'react-native';
import { Card, Screen } from '../components/ui';
import { COURSES, COURSE_CATEGORIES, Course } from '../data/courses';
import { getMeta, setMeta } from '../db';
import { colors, radius, sheet } from '../theme';
import { User } from '../types';

interface Props {
  user: User;
  onBack: () => void;
  onPick: (course: Course) => void;
}

const lastCourseKey = (user: User) => (user.kind === 'profile' ? `last_course:${user.id}` : null);

export function JambCoursesScreen({ user, onBack, onPick }: Props) {
  const [query, setQuery] = useState('');
  const [last, setLast] = useState<string | null>(null);

  useEffect(() => {
    const key = lastCourseKey(user);
    if (key) getMeta(key).then(setLast);
  }, [user]);

  const choose = (course: Course) => {
    const key = lastCourseKey(user);
    if (key) setMeta(key, course.name);
    onPick(course);
  };

  const sections = useMemo(() => {
    const q = query.trim().toLowerCase();
    return COURSE_CATEGORIES.map((category) => ({
      title: category,
      data: COURSES.filter(
        (c) => c.category === category && (q === '' || c.name.toLowerCase().includes(q))
      ),
    })).filter((s) => s.data.length > 0);
  }, [query]);

  const lastCourse = last ? COURSES.find((c) => c.name === last) : undefined;

  return (
    <Screen title="JAMB / UTME" subtitle="Pick your course" onBack={onBack} banner="top">
      <SectionList
        sections={sections}
        keyExtractor={(c) => c.name}
        contentContainerStyle={styles.list}
        keyboardShouldPersistTaps="handled"
        stickySectionHeadersEnabled={false}
        ListHeaderComponent={
          <View style={{ gap: 12, marginBottom: 6 }}>
            <TextInput
              value={query}
              onChangeText={setQuery}
              placeholder="Search your course, e.g. Medicine"
              style={styles.search}
              clearButtonMode="while-editing"
            />
            {lastCourse && query === '' ? (
              <Pressable onPress={() => choose(lastCourse)}>
                <Card style={styles.last}>
                  <Text style={styles.lastLabel}>Continue with</Text>
                  <Text style={styles.lastName}>{lastCourse.name}</Text>
                </Card>
              </Pressable>
            ) : null}
          </View>
        }
        ListEmptyComponent={<Text style={styles.empty}>No course matches your search.</Text>}
        renderSectionHeader={({ section }) => <Text style={styles.section}>{section.title}</Text>}
        renderItem={({ item }) => (
          <Pressable onPress={() => choose(item)}>
            <Card style={styles.row}>
              <Text style={styles.name}>{item.name}</Text>
              <Text style={styles.arrow}>{'>'}</Text>
            </Card>
          </Pressable>
        )}
        ItemSeparatorComponent={() => <View style={{ height: 8 }} />}
        SectionSeparatorComponent={() => <View style={{ height: 4 }} />}
      />
    </Screen>
  );
}

const styles = sheet({
  list: { padding: 16, paddingBottom: 32 },
  search: {
    backgroundColor: colors.card,
    borderWidth: 1.5,
    borderColor: colors.border,
    borderRadius: radius,
    paddingHorizontal: 14,
    paddingVertical: 12,
    fontSize: 16,
    color: colors.text,
  },
  last: { backgroundColor: colors.selectedBg, borderColor: colors.primary },
  lastLabel: { color: colors.muted, fontSize: 12 },
  lastName: { color: colors.onSelected, fontWeight: '800', fontSize: 17, marginTop: 2 },
  section: { fontSize: 14, fontWeight: '800', color: colors.primary, marginTop: 14, marginBottom: 8 },
  row: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingVertical: 14 },
  name: { flex: 1, fontSize: 16, fontWeight: '600', color: colors.text },
  arrow: { color: colors.muted, fontWeight: '700' },
  empty: { textAlign: 'center', color: colors.muted, marginTop: 30 },
});
