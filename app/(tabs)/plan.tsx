import React, { useState } from 'react';
import {
  Pressable,
  SafeAreaView,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { Archive, Pause, Play, Plus } from 'lucide-react-native';
import { Card } from '@/components/Card';
import { useBloomieStore } from '@/stores/useBloomieStore';
import { radii, spacing, typography, useTheme } from '@/theme';
import { HabitCategory } from '@/types/domain';

const CATEGORIES: { key: HabitCategory; label: string }[] = [
  { key: 'health_fitness', label: 'Health' },
  { key: 'mindfulness', label: 'Mindfulness' },
  { key: 'education', label: 'Education' },
  { key: 'productivity', label: 'Productivity' },
  { key: 'self_care', label: 'Self-Care' },
  { key: 'creativity', label: 'Creativity' },
];

export default function PlanScreen() {
  const { colors } = useTheme();
  const {
    user,
    habits,
    routines,
    goals,
    addHabit,
    toggleHabitPause,
    archiveHabit,
    addGoal,
    addRoutine,
    completeRoutine,
  } = useBloomieStore();

  const [habitTitle, setHabitTitle] = useState('');
  const [habitTarget, setHabitTarget] = useState('1');
  const [habitUnit, setHabitUnit] = useState('times');
  const [habitCategory, setHabitCategory] =
    useState<HabitCategory>('personal_development');

  const [goalTitle, setGoalTitle] = useState('');
  const [goalTarget, setGoalTarget] = useState('10');

  const handleCreateHabit = async () => {
    if (!habitTitle.trim()) return;
    await addHabit({
      title: habitTitle.trim(),
      category: habitCategory,
      targetType: Number(habitTarget) > 1 ? 'quantity' : 'boolean',
      targetValue: Math.max(1, Number(habitTarget) || 1),
      unit: habitUnit.trim() || 'times',
    });
    setHabitTitle('');
    setHabitTarget('1');
  };

  const handleCreateGoal = async () => {
    if (!user || !goalTitle.trim()) return;
    await addGoal({
      userId: user.id,
      title: goalTitle.trim(),
      targetValue: Math.max(1, Number(goalTarget) || 10),
      unit: 'sessions',
      plantSpecies: 'lavender',
    });
    setGoalTitle('');
  };

  const handleCreateStarterRoutine = async () => {
    await addRoutine({
      title: 'Calm Morning Bloom Loop',
      kind: 'morning',
      steps: [
        { title: 'Drink a glass of water', estimatedMinutes: 2 },
        { title: 'Stretch gently', estimatedMinutes: 5 },
        { title: 'Review today’s 1 priority', estimatedMinutes: 3 },
      ],
    });
  };

  return (
    <SafeAreaView style={[styles.safe, { backgroundColor: colors.background }]}>
      <ScrollView contentContainerStyle={styles.container}>
        <Text style={[styles.pageTitle, { color: colors.textPrimary }]}>
          Plan & Routines
        </Text>

        {/* Create Daily Bloom */}
        <Card>
          <Text style={[styles.cardTitle, { color: colors.textPrimary }]}>
            Plant a New Daily Bloom
          </Text>
          <TextInput
            value={habitTitle}
            onChangeText={setHabitTitle}
            placeholder="e.g., Read 10 pages, Walk 20 min..."
            placeholderTextColor={colors.textMuted}
            style={[
              styles.input,
              {
                color: colors.textPrimary,
                borderColor: colors.border,
                backgroundColor: colors.surfaceAlt,
              },
            ]}
          />
          <View style={styles.row}>
            <TextInput
              value={habitTarget}
              onChangeText={setHabitTarget}
              keyboardType="numeric"
              placeholder="Target"
              placeholderTextColor={colors.textMuted}
              style={[
                styles.inputHalf,
                {
                  color: colors.textPrimary,
                  borderColor: colors.border,
                  backgroundColor: colors.surfaceAlt,
                },
              ]}
            />
            <TextInput
              value={habitUnit}
              onChangeText={setHabitUnit}
              placeholder="Unit (min, pages)"
              placeholderTextColor={colors.textMuted}
              style={[
                styles.inputHalf,
                {
                  color: colors.textPrimary,
                  borderColor: colors.border,
                  backgroundColor: colors.surfaceAlt,
                },
              ]}
            />
          </View>
          <View style={styles.chipWrap}>
            {CATEGORIES.map((c) => {
              const active = habitCategory === c.key;
              return (
                <Pressable
                  key={c.key}
                  onPress={() => setHabitCategory(c.key)}
                  style={[
                    styles.chip,
                    {
                      backgroundColor: active ? colors.primary : colors.surfaceAlt,
                      borderColor: colors.border,
                    },
                  ]}
                >
                  <Text
                    style={{
                      color: active ? colors.primaryText : colors.textPrimary,
                      fontSize: 12,
                    }}
                  >
                    {c.label}
                  </Text>
                </Pressable>
              );
            })}
          </View>
          <Pressable
            onPress={handleCreateHabit}
            style={[styles.primaryBtn, { backgroundColor: colors.primary }]}
          >
            <Plus size={16} color={colors.primaryText} />
            <Text style={{ color: colors.primaryText, fontFamily: typography.bodySemiBold }}>
              Add Daily Bloom
            </Text>
          </Pressable>
        </Card>

        {/* Active Daily Blooms List */}
        <Text style={[styles.sectionTitle, { color: colors.textPrimary }]}>
          Your Daily Blooms ({habits.length})
        </Text>
        {habits.map((h) => (
          <Card key={h.id} padding="md">
            <View style={styles.habitRow}>
              <View style={{ flex: 1 }}>
                <Text style={[styles.itemTitle, { color: colors.textPrimary }]}>
                  {h.title} {h.isPaused ? '(Paused)' : ''}
                </Text>
                <Text style={[styles.itemSub, { color: colors.textSecondary }]}>
                  {h.targetValue} {h.unit} · {h.category.replace('_', ' ')}
                </Text>
              </View>
              <Pressable
                onPress={() => toggleHabitPause(h.id, !h.isPaused)}
                style={styles.iconBtn}
              >
                {h.isPaused ? (
                  <Play size={18} color={colors.primary} />
                ) : (
                  <Pause size={18} color={colors.textSecondary} />
                )}
              </Pressable>
              <Pressable onPress={() => archiveHabit(h.id)} style={styles.iconBtn}>
                <Archive size={18} color={colors.textMuted} />
              </Pressable>
            </View>
          </Card>
        ))}

        {/* Bloom Loop Habit Stacking */}
        <View style={styles.sectionRow}>
          <Text style={[styles.sectionTitle, { color: colors.textPrimary }]}>
            Bloom Loop
          </Text>
          <Pressable onPress={handleCreateStarterRoutine}>
            <Text style={{ color: colors.primary, fontFamily: typography.bodySemiBold }}>
              + Morning Template
            </Text>
          </Pressable>
        </View>
        {routines.map(({ routine, steps }) => (
          <Card key={routine.id} padding="md">
            <Text style={[styles.itemTitle, { color: colors.textPrimary }]}>
              {routine.title} (~{routine.estimatedMinutes}m)
            </Text>
            <View style={{ marginTop: 8, gap: 4 }}>
              {steps.map((s, idx) => (
                <Text
                  key={s.id}
                  style={{ color: colors.textSecondary, fontSize: 13 }}
                >
                  {idx + 1}. {s.title} ({s.estimatedMinutes}m)
                </Text>
              ))}
            </View>
            <Pressable
              onPress={() =>
                completeRoutine(
                  routine.id,
                  steps.map((s) => s.id),
                  steps.length,
                )
              }
              style={[
                styles.secondaryBtn,
                { backgroundColor: colors.surfaceAlt, borderColor: colors.border },
              ]}
            >
              <Text style={{ color: colors.primary, fontFamily: typography.bodySemiBold }}>
                Complete Bloom Loop (+15 Seeds)
              </Text>
            </Pressable>
          </Card>
        ))}

        {/* Personal Goals */}
        <Card>
          <Text style={[styles.cardTitle, { color: colors.textPrimary }]}>
            Add Personal Goal
          </Text>
          <TextInput
            value={goalTitle}
            onChangeText={setGoalTitle}
            placeholder="e.g., Read 12 books this year"
            placeholderTextColor={colors.textMuted}
            style={[
              styles.input,
              {
                color: colors.textPrimary,
                borderColor: colors.border,
                backgroundColor: colors.surfaceAlt,
              },
            ]}
          />
          <TextInput
            value={goalTarget}
            onChangeText={setGoalTarget}
            keyboardType="numeric"
            placeholder="Target count"
            placeholderTextColor={colors.textMuted}
            style={[
              styles.input,
              {
                color: colors.textPrimary,
                borderColor: colors.border,
                backgroundColor: colors.surfaceAlt,
              },
            ]}
          />
          <Pressable
            onPress={handleCreateGoal}
            style={[styles.primaryBtn, { backgroundColor: colors.primary }]}
          >
            <Text style={{ color: colors.primaryText, fontFamily: typography.bodySemiBold }}>
              Create Goal & Plant
            </Text>
          </Pressable>
          {goals.length > 0 && (
            <Text style={[styles.itemSub, { color: colors.textSecondary, marginTop: 8 }]}>
              Active goals: {goals.length}
            </Text>
          )}
        </Card>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1 },
  container: { padding: spacing.lg, gap: spacing.md, paddingBottom: 40 },
  pageTitle: { fontSize: 26, fontFamily: typography.headingFont },
  cardTitle: {
    fontSize: 17,
    fontFamily: typography.headingFont,
    marginBottom: spacing.sm,
  },
  input: {
    borderWidth: 1,
    borderRadius: radii.md,
    paddingHorizontal: spacing.md,
    paddingVertical: 10,
    fontSize: 15,
    marginBottom: spacing.sm,
  },
  row: { flexDirection: 'row', gap: spacing.sm },
  inputHalf: {
    flex: 1,
    borderWidth: 1,
    borderRadius: radii.md,
    paddingHorizontal: spacing.md,
    paddingVertical: 10,
    fontSize: 15,
    marginBottom: spacing.sm,
  },
  chipWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
    marginBottom: spacing.md,
  },
  chip: {
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: radii.pill,
    borderWidth: 1,
  },
  primaryBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 12,
    borderRadius: radii.md,
  },
  secondaryBtn: {
    marginTop: spacing.md,
    paddingVertical: 10,
    borderRadius: radii.md,
    borderWidth: 1,
    alignItems: 'center',
  },
  sectionTitle: { fontSize: 18, fontFamily: typography.headingFont, marginTop: 4 },
  sectionRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  habitRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  itemTitle: { fontSize: 15, fontFamily: typography.bodySemiBold },
  itemSub: { fontSize: 12, marginTop: 2 },
  iconBtn: { padding: 6 },
});
