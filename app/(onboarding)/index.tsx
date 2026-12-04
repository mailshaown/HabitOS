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
import { Sparkles } from 'lucide-react-native';
import { BloomieLogo } from '@/components/BloomieLogo';
import { Card } from '@/components/Card';
import { CompanionMascot } from '@/components/CompanionMascot';
import {
  ActiveAnimalSpecies,
  COMPANION_CATALOG,
  generateCompanionNameSuggestions,
  getCompanionDefinition,
  NamingStyle,
  validateCompanionName,
} from '@/features/companion/companionCatalog';
import { useBloomieStore } from '@/stores/useBloomieStore';
import { radii, spacing, typography, useTheme } from '@/theme';
import { HabitCategory, MascotPersonality, MascotState } from '@/types/domain';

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
    label: 'Calm & Mindful Guide',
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
  {
    key: 'balanced_companion',
    label: 'Balanced Companion',
    desc: 'A steady mix of calm and motivation.',
  },
];

const NAMING_STYLES: { key: NamingStyle; label: string }[] = [
  { key: 'cute_playful', label: 'Cute' },
  { key: 'nature_inspired', label: 'Nature' },
  { key: 'short_modern', label: 'Modern' },
  { key: 'cozy_comforting', label: 'Cozy' },
  { key: 'random_surprise', label: 'Surprise' },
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
];

export default function OnboardingScreen() {
  const { colors } = useTheme();
  const router = useRouter();
  const completeOnboarding = useBloomieStore((s) => s.completeOnboarding);

  const [step, setStep] = useState(0);
  const [displayName, setDisplayName] = useState('');
  const [species, setSpecies] = useState<ActiveAnimalSpecies>('red_panda');
  const [previewState, setPreviewState] = useState<MascotState>('waving');
  const [mascotName, setMascotName] = useState('Milo');
  const [namingStyle, setNamingStyle] = useState<NamingStyle>('cute_playful');
  const [nameError, setNameError] = useState<string | null>(null);
  const [personality, setPersonality] =
    useState<MascotPersonality>('gentle_companion');
  const [selectedStarters, setSelectedStarters] = useState<number[]>([0, 1]);

  const totalSteps = 6;
  const activeDef = getCompanionDefinition(species);
  const nameSuggestions = generateCompanionNameSuggestions({
    species,
    style: namingStyle,
    count: 6,
  });

  const handleSelectSpecies = (nextSpecies: ActiveAnimalSpecies) => {
    const def = getCompanionDefinition(nextSpecies);
    setSpecies(nextSpecies);
    setMascotName(def.defaultName);
    setPersonality(def.defaultPersonality);
    setPreviewState('celebrating');
    setTimeout(() => setPreviewState('greeting'), 1200);
  };

  const toggleStarter = (idx: number) => {
    setSelectedStarters((prev) =>
      prev.includes(idx) ? prev.filter((x) => x !== idx) : [...prev, idx],
    );
  };

  const handleFinish = async () => {
    const check = validateCompanionName(mascotName);
    const finalName = check.valid ? check.sanitized : activeDef.defaultName;
    const starterHabits = selectedStarters.map((i) => STARTER_OPTIONS[i]);

    await completeOnboarding({
      displayName: displayName.trim() || 'Friend',
      priorities: ['Consistent Routines'],
      challenges: [],
      dailyAvailableMinutes: 15,
      preferredRoutines: ['morning'],
      personality,
      starterHabits,
      mascotName: finalName,
      mascotSpecies: species,
    });
    router.replace('/(tabs)');
  };

  return (
    <SafeAreaView style={[styles.safe, { backgroundColor: colors.background }]}>
      <ScrollView contentContainerStyle={styles.container}>
        <View style={styles.topRow}>
          <BloomieLogo size={30} />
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
          <CompanionMascot
            species={species}
            companionName={mascotName || activeDef.defaultName}
            state={step === totalSteps - 1 ? 'celebrating' : previewState}
            size={130}
            onTap={() => setPreviewState('waving')}
          />
        </View>

        {step === 0 && (
          <Card>
            <Text style={[styles.title, { color: colors.textPrimary }]}>
              Welcome to bloomie.
            </Text>
            <Text style={[styles.body, { color: colors.textSecondary }]}>
              A little better, together. Choose a personal animal companion who
              remembers your journey, celebrates your steps, and guides you
              privately on your device.
            </Text>
            <Text style={[styles.label, { color: colors.textPrimary }]}>
              What should we call you?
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
              Choose your companion
            </Text>
            <Text style={[styles.body, { color: colors.textSecondary }]}>
              All five companions are free. Tap any animal to preview their
              greeting—you can switch anytime without losing progress.
            </Text>
            <View style={styles.speciesGrid}>
              {COMPANION_CATALOG.map((item) => {
                const active = species === item.species;
                return (
                  <Pressable
                    key={item.species}
                    onPress={() => handleSelectSpecies(item.species)}
                    style={[
                      styles.speciesCard,
                      {
                        borderColor: active ? colors.primary : colors.border,
                        backgroundColor: active
                          ? colors.surfaceAlt
                          : colors.surface,
                      },
                    ]}
                  >
                    <CompanionMascot
                      species={item.species}
                      companionName={item.defaultName}
                      state={active ? 'greeting' : 'idle'}
                      size={68}
                    />
                    <Text
                      style={[styles.optionTitle, { color: colors.textPrimary }]}
                    >
                      {item.label}
                    </Text>
                    <Text
                      style={{
                        color: colors.textSecondary,
                        fontSize: 11,
                        textAlign: 'center',
                      }}
                    >
                      {item.personalityTraits.slice(0, 2).join(' · ')}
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
              Name your {activeDef.label}
            </Text>
            <TextInput
              value={mascotName}
              onChangeText={(val) => {
                setMascotName(val);
                const res = validateCompanionName(val);
                setNameError(res.valid ? null : (res.error ?? null));
              }}
              placeholder={activeDef.defaultName}
              placeholderTextColor={colors.textMuted}
              style={[
                styles.input,
                {
                  color: colors.textPrimary,
                  borderColor: nameError ? colors.danger : colors.border,
                  backgroundColor: colors.surfaceAlt,
                },
              ]}
            />
            {nameError && (
              <Text style={{ color: colors.danger, fontSize: 12, marginBottom: 8 }}>
                {nameError}
              </Text>
            )}
            <View style={styles.rowHeader}>
              <Sparkles size={15} color={colors.primary} />
              <Text style={[styles.label, { color: colors.textPrimary, marginBottom: 0 }]}>
                Name My Companion (Offline)
              </Text>
            </View>
            <View style={styles.chipGrid}>
              {NAMING_STYLES.map((s) => (
                <Pressable
                  key={s.key}
                  onPress={() => setNamingStyle(s.key)}
                  style={[
                    styles.chip,
                    {
                      backgroundColor:
                        namingStyle === s.key ? colors.primary : colors.surfaceAlt,
                      borderColor: colors.border,
                    },
                  ]}
                >
                  <Text
                    style={{
                      color:
                        namingStyle === s.key
                          ? colors.primaryText
                          : colors.textPrimary,
                      fontSize: 12,
                    }}
                  >
                    {s.label}
                  </Text>
                </Pressable>
              ))}
            </View>
            <View style={[styles.chipGrid, { marginTop: spacing.sm }]}>
              {nameSuggestions.map((n) => (
                <Pressable
                  key={n}
                  onPress={() => {
                    setMascotName(n);
                    setNameError(null);
                  }}
                  style={[
                    styles.chip,
                    {
                      backgroundColor:
                        mascotName === n ? colors.secondary : colors.surface,
                      borderColor: colors.border,
                    },
                  ]}
                >
                  <Text style={{ color: colors.textPrimary, fontSize: 13 }}>
                    {n}
                  </Text>
                </Pressable>
              ))}
            </View>
          </Card>
        )}

        {step === 3 && (
          <Card>
            <Text style={[styles.title, { color: colors.textPrimary }]}>
              Personality & Starter Blooms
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
            <Text style={[styles.label, { color: colors.textPrimary, marginTop: 8 }]}>
              Starter Daily Blooms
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
                </Pressable>
              );
            })}
          </Card>
        )}

        {step === 4 && (
          <Card>
            <Text style={[styles.title, { color: colors.textPrimary }]}>
              On-Device Intelligence
            </Text>
            <Text style={[styles.body, { color: colors.textSecondary }]}>
              • Bloomie runs locally on your device—no cloud LLM API keys
              required.{'\n'}• Compatible Android devices can use Gemini Nano
              (AICore), and iOS/Android dev builds support Gemma via LiteRT-LM.
              {'\n'}• On all devices, deterministic Bloom Guide coaching works
              offline right away with zero extra downloads.
            </Text>
          </Card>
        )}

        {step === 5 && (
          <Card>
            <Text style={[styles.title, { color: colors.textPrimary }]}>
              Meet {mascotName || activeDef.defaultName}!
            </Text>
            <Text style={[styles.body, { color: colors.textSecondary }]}>
              “Hi {displayName.trim() || 'Friend'}! I’m{' '}
              {mascotName || activeDef.defaultName}, your new{' '}
              {activeDef.label.toLowerCase()} companion. I’ll help you build
              better habits, remember your progress, and discover small ways to
              grow every day.”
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
              if (step === 2) {
                const check = validateCompanionName(mascotName);
                if (!check.valid) {
                  setNameError(check.error ?? 'Invalid name');
                  return;
                }
              }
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
  container: { padding: spacing.xl, gap: spacing.md, paddingBottom: 40 },
  topRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  skip: { fontSize: 15, fontFamily: typography.bodyMedium },
  progressTrack: {
    height: 6,
    borderRadius: radii.pill,
    backgroundColor: 'rgba(128,128,128,0.18)',
    overflow: 'hidden',
  },
  progressFill: { height: '100%', borderRadius: radii.pill },
  miloWrap: { alignItems: 'center', marginVertical: 4 },
  title: { fontSize: 22, fontFamily: typography.headingFont, marginBottom: spacing.sm },
  body: { fontSize: 14, lineHeight: 21, fontFamily: typography.bodyFont, marginBottom: spacing.md },
  label: { fontSize: 14, fontFamily: typography.bodySemiBold, marginBottom: spacing.xs },
  input: {
    borderWidth: 1,
    borderRadius: radii.md,
    paddingHorizontal: spacing.md,
    paddingVertical: 10,
    fontSize: 15,
    marginBottom: spacing.sm,
  },
  speciesGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10, justifyContent: 'space-between' },
  speciesCard: {
    width: '48%',
    borderWidth: 1.5,
    borderRadius: radii.md,
    padding: 10,
    alignItems: 'center',
    gap: 4,
  },
  rowHeader: { flexDirection: 'row', alignItems: 'center', gap: 6, marginBottom: 8 },
  chipGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  chip: { paddingHorizontal: 10, paddingVertical: 6, borderRadius: radii.pill, borderWidth: 1 },
  optionRow: { padding: 10, borderRadius: radii.md, borderWidth: 1, marginBottom: 6 },
  optionTitle: { fontSize: 14, fontFamily: typography.bodySemiBold },
  optionDesc: { fontSize: 12, marginTop: 2 },
  navRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginTop: 8 },
  primaryBtn: { paddingHorizontal: spacing.xxl, paddingVertical: 12, borderRadius: radii.md },
  secondaryBtn: { paddingHorizontal: spacing.xl, paddingVertical: 12, borderRadius: radii.md, borderWidth: 1 },
});
