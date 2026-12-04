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
import { useRouter } from 'expo-router';
import { BloomieLogo } from '@/components/BloomieLogo';
import { Card } from '@/components/Card';
import { MiloMascot } from '@/components/MiloMascot';
import { useBloomieStore } from '@/stores/useBloomieStore';
import { radii, spacing, typography, useTheme } from '@/theme';
import { HabitCategory, MascotPersonality } from '@/types/domain';

const PRIORITIES = [
  'Health & Energy',
  'Mindfulness & Calm',
  'Focus & Learning',
  'Consistent Routines',
  'Self-Care',
];

const CHALLENGES = [
  'Staying consistent after busy days',
  'Starting too big and burning out',
  'Forgetting evening routines',
  'Low energy or focus',
];

const PERSONALITIES: {
  key: MascotPersonality;
  label: string;
  desc: string;
}[] = [
  {
    key: 'gentle_companion',
    label: 'Gentle Companion',
    desc: 'Warm, patient, and encouraging.',
  },
  {
    key: 'calm_mindfulness',
    label: 'Calm Mindfulness',
    desc: 'Grounded, peaceful, and reflective.',
  },
  {
    key: 'productivity_mentor',
    label: 'Productivity Mentor',
    desc: 'Clear, structured, and action-focused.',
  },
  {
    key: 'energetic_motivator',
    label: 'Energetic Motivator',
    desc: 'Upbeat celebrations and cheerful nudges.',
  },
];

const STARTER_OPTIONS: {
  title: string;
  category: HabitCategory;
  targetType: 'boolean' | 'duration' | 'quantity';
  targetValue: number;
  unit: string;
}[] = [
  {
    title: 'Drink a glass of water',
    category: 'health_fitness',
    targetType: 'quantity',
    targetValue: 1,
    unit: 'glass',
  },
  {
    title: 'Read for 5 minutes',
    category: 'education',
    targetType: 'duration',
    targetValue: 5,
    unit: 'min',
  },
  {
    title: 'Take 3 calm breaths',
    category: 'mindfulness',
    targetType: 'boolean',
    targetValue: 1,
    unit: 'session',
  },
  {
    title: 'Walk for 15 minutes',
    category: 'health_fitness',
    targetType: 'duration',
    targetValue: 15,
    unit: 'min',
  },
];

export default function OnboardingScreen() {
  const { colors } = useTheme();
  const router = useRouter();
  const completeOnboarding = useBloomieStore((s) => s.completeOnboarding);

  const [step, setStep] = useState(0);
  const [displayName, setDisplayName] = useState('');
  const [priorities, setPriorities] = useState<string[]>(['Consistent Routines']);
  const [challenges, setChallenges] = useState<string[]>([]);
  const [dailyMinutes, setDailyMinutes] = useState(15);
  const [personality, setPersonality] =
    useState<MascotPersonality>('gentle_companion');
  const [mascotName, setMascotName] = useState('Milo');
  const [selectedStarters, setSelectedStarters] = useState<number[]>([0, 1]);

  const totalSteps = 6;

  const toggleItem = (list: string[], setList: (v: string[]) => void, val: string) => {
    setList(list.includes(val) ? list.filter((x) => x !== val) : [...list, val]);
  };

  const toggleStarter = (idx: number) => {
    setSelectedStarters((prev) =>
      prev.includes(idx) ? prev.filter((x) => x !== idx) : [...prev, idx],
    );
  };

  const handleFinish = async () => {
    const starterHabits = selectedStarters.map((i) => STARTER_OPTIONS[i]);
    await completeOnboarding({
      displayName: displayName.trim() || 'Friend',
      priorities,
      challenges,
      dailyAvailableMinutes: dailyMinutes,
      preferredRoutines: ['morning'],
      personality,
      starterHabits,
      mascotName: mascotName.trim() || 'Milo',
    });
    router.replace('/(tabs)');
  };

  return (
    <SafeAreaView style={[styles.safe, { backgroundColor: colors.background }]}>
      <ScrollView contentContainerStyle={styles.container}>
        <View style={styles.topRow}>
          <BloomieLogo size={32} />
          <Pressable onPress={handleFinish}>
            <Text style={[styles.skip, { color: colors.textSecondary }]}>
              Skip
            </Text>
          </Pressable>
        </View>

        <View style={styles.progressTrack}>
          <View
            style={[
              styles.progressFill,
              {
                backgroundColor: colors.primary,
                width: `${((step + 1) / totalSteps) * 100}%`,
              },
            ]}
          />
        </View>

        <View style={styles.miloWrap}>
          <MiloMascot
            state={step === 0 ? 'waving' : step === totalSteps - 1 ? 'celebrating' : 'greeting'}
            size={140}
          />
        </View>

        {step === 0 && (
          <Card>
            <Text style={[styles.title, { color: colors.textPrimary }]}>
              Welcome to bloomie.
            </Text>
            <Text style={[styles.body, { color: colors.textSecondary }]}>
              I’m Milo, your red panda companion. Together we’ll focus on
              progress over perfection—remembering where you began and celebrating
              every small step.
            </Text>
            <Text style={[styles.label, { color: colors.textPrimary }]}>
              What should I call you?
            </Text>
            <TextInput
              value={displayName}
              onChangeText={setDisplayName}
              placeholder="Your name (optional)"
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
          </Card>
        )}

        {step === 1 && (
          <Card>
            <Text style={[styles.title, { color: colors.textPrimary }]}>
              What matters most right now?
            </Text>
            <Text style={[styles.body, { color: colors.textSecondary }]}>
              Choose a few priorities. You can always adjust them later.
            </Text>
            <View style={styles.chipGrid}>
              {PRIORITIES.map((p) => {
                const active = priorities.includes(p);
                return (
                  <Pressable
                    key={p}
                    onPress={() => toggleItem(priorities, setPriorities, p)}
                    style={[
                      styles.chip,
                      {
                        backgroundColor: active ? colors.primary : colors.surfaceAlt,
                        borderColor: active ? colors.primary : colors.border,
                      },
                    ]}
                  >
                    <Text
                      style={{
                        color: active ? colors.primaryText : colors.textPrimary,
                        fontFamily: typography.bodyMedium,
                      }}
                    >
                      {p}
                    </Text>
                  </Pressable>
                );
              })}
            </View>
          </Card>
        )}

        {step === 2 && (
          <Card>
            <Text style={[styles.title, { color: colors.textPrimary }]}>
              What gets in the way?
            </Text>
            <Text style={[styles.body, { color: colors.textSecondary }]}>
              Optional—helps Milo offer gentler recovery options when life gets busy.
            </Text>
            <View style={styles.chipGrid}>
              {CHALLENGES.map((c) => {
                const active = challenges.includes(c);
                return (
                  <Pressable
                    key={c}
                    onPress={() => toggleItem(challenges, setChallenges, c)}
                    style={[
                      styles.chip,
                      {
                        backgroundColor: active ? colors.primary : colors.surfaceAlt,
                        borderColor: active ? colors.primary : colors.border,
                      },
                    ]}
                  >
                    <Text
                      style={{
                        color: active ? colors.primaryText : colors.textPrimary,
                        fontFamily: typography.bodyMedium,
                      }}
                    >
                      {c}
                    </Text>
                  </Pressable>
                );
              })}
            </View>
            <Text style={[styles.label, { color: colors.textPrimary, marginTop: spacing.lg }]}>
              Realistic daily time: {dailyMinutes} min
            </Text>
            <View style={styles.rowGap}>
              {[10, 15, 30, 45].map((m) => (
                <Pressable
                  key={m}
                  onPress={() => setDailyMinutes(m)}
                  style={[
                    styles.chip,
                    {
                      backgroundColor:
                        dailyMinutes === m ? colors.primary : colors.surfaceAlt,
                      borderColor: colors.border,
                    },
                  ]}
                >
                  <Text
                    style={{
                      color:
                        dailyMinutes === m ? colors.primaryText : colors.textPrimary,
                    }}
                  >
                    {m}m
                  </Text>
                </Pressable>
              ))}
            </View>
          </Card>
        )}

        {step === 3 && (
          <Card>
            <Text style={[styles.title, { color: colors.textPrimary }]}>
              How should Milo support you?
            </Text>
            {PERSONALITIES.map((p) => {
              const active = personality === p.key;
              return (
                <Pressable
                  key={p.key}
                  onPress={() => setPersonality(p.key)}
                  style={[
                    styles.optionRow,
                    {
                      borderColor: active ? colors.primary : colors.border,
                      backgroundColor: active ? colors.surfaceAlt : colors.surface,
                    },
                  ]}
                >
                  <Text style={[styles.optionTitle, { color: colors.textPrimary }]}>
                    {p.label}
                  </Text>
                  <Text style={[styles.optionDesc, { color: colors.textSecondary }]}>
                    {p.desc}
                  </Text>
                </Pressable>
              );
            })}
            <Text style={[styles.label, { color: colors.textPrimary }]}>
              Companion name
            </Text>
            <TextInput
              value={mascotName}
              onChangeText={setMascotName}
              placeholder="Milo"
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
          </Card>
        )}

        {step === 4 && (
          <Card>
            <Text style={[styles.title, { color: colors.textPrimary }]}>
              Choose 2–3 starter Daily Blooms
            </Text>
            <Text style={[styles.body, { color: colors.textSecondary }]}>
              Starting small makes consistency effortless.
            </Text>
            {STARTER_OPTIONS.map((item, idx) => {
              const active = selectedStarters.includes(idx);
              return (
                <Pressable
                  key={item.title}
                  onPress={() => toggleStarter(idx)}
                  style={[
                    styles.optionRow,
                    {
                      borderColor: active ? colors.primary : colors.border,
                      backgroundColor: active ? colors.surfaceAlt : colors.surface,
                    },
                  ]}
                >
                  <Text style={[styles.optionTitle, { color: colors.textPrimary }]}>
                    {active ? '✓ ' : ''}
                    {item.title}
                  </Text>
                  <Text style={[styles.optionDesc, { color: colors.textSecondary }]}>
                    Target: {item.targetValue} {item.unit}
                  </Text>
                </Pressable>
              );
            })}
          </Card>
        )}

        {step === 5 && (
          <Card>
            <Text style={[styles.title, { color: colors.textPrimary }]}>
              Your memories stay yours
            </Text>
            <Text style={[styles.body, { color: colors.textSecondary }]}>
              • Everything is stored locally on your device in SQLite.{'\n'}• No
              account registration is required.{'\n'}• External AI & cloud sync
              are off by default and strictly opt-in.{'\n'}• You can review, edit,
              export, or delete any memory anytime in Me → My Memory.
            </Text>
          </Card>
        )}

        <View style={styles.navRow}>
          {step > 0 ? (
            <Pressable
              onPress={() => setStep((s) => s - 1)}
              style={[styles.secondaryBtn, { borderColor: colors.border }]}
            >
              <Text style={{ color: colors.textPrimary, fontFamily: typography.bodySemiBold }}>
                Back
              </Text>
            </Pressable>
          ) : (
            <View />
          )}

          <Pressable
            onPress={() => {
              if (step < totalSteps - 1) setStep((s) => s + 1);
              else handleFinish();
            }}
            style={[styles.primaryBtn, { backgroundColor: colors.primary }]}
          >
            <Text style={{ color: colors.primaryText, fontFamily: typography.bodySemiBold }}>
              {step < totalSteps - 1 ? 'Continue' : 'Begin Growing'}
            </Text>
          </Pressable>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1 },
  container: { padding: spacing.xl, gap: spacing.lg },
  topRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  skip: { fontSize: 15, fontFamily: typography.bodyMedium },
  progressTrack: {
    height: 6,
    borderRadius: radii.pill,
    backgroundColor: 'rgba(128,128,128,0.18)',
    overflow: 'hidden',
  },
  progressFill: { height: '100%', borderRadius: radii.pill },
  miloWrap: { alignItems: 'center', marginVertical: spacing.sm },
  title: {
    fontSize: 22,
    fontFamily: typography.headingFont,
    marginBottom: spacing.sm,
  },
  body: {
    fontSize: 15,
    lineHeight: 22,
    fontFamily: typography.bodyFont,
    marginBottom: spacing.md,
  },
  label: {
    fontSize: 14,
    fontFamily: typography.bodySemiBold,
    marginBottom: spacing.xs,
  },
  input: {
    borderWidth: 1,
    borderRadius: radii.md,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.md,
    fontSize: 15,
  },
  chipGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
  rowGap: { flexDirection: 'row', gap: spacing.sm },
  chip: {
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    borderRadius: radii.pill,
    borderWidth: 1,
  },
  optionRow: {
    padding: spacing.md,
    borderRadius: radii.md,
    borderWidth: 1,
    marginBottom: spacing.sm,
  },
  optionTitle: { fontSize: 15, fontFamily: typography.bodySemiBold },
  optionDesc: { fontSize: 13, marginTop: 2 },
  navRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: spacing.md,
  },
  primaryBtn: {
    paddingHorizontal: spacing.xxl,
    paddingVertical: spacing.md,
    borderRadius: radii.md,
  },
  secondaryBtn: {
    paddingHorizontal: spacing.xl,
    paddingVertical: spacing.md,
    borderRadius: radii.md,
    borderWidth: 1,
  },
});
