import React, { useState } from 'react';
import {
  Pressable,
  SafeAreaView,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { useRouter } from 'expo-router';
import * as Haptics from 'expo-haptics';
import {
  Check,
  Droplets,
  MessageCircle,
  RotateCcw,
  Sparkles,
  Timer,
} from 'lucide-react-native';
import { BloomieLogo } from '@/components/BloomieLogo';
import { Card } from '@/components/Card';
import { MiloMascot } from '@/components/MiloMascot';
import { useBloomieStore } from '@/stores/useBloomieStore';
import { radii, spacing, typography, useTheme } from '@/theme';
import { formatReadableDate, getGreeting } from '@/utilities/date';

export default function TodayScreen() {
  const { colors } = useTheme();
  const router = useRouter();
  const {
    profile,
    preferences,
    mascot,
    habits,
    todayEvents,
    routines,
    recommendations,
    seedBalance,
    todayWaterMl,
    miloStateOverride,
    miloMessage,
    completeHabit,
    undoHabitToday,
    logWater,
    handleRecommendation,
    triggerMiloState,
  } = useBloomieStore();

  const [petToast, setPetToast] = useState<string | null>(null);

  const activeHabits = habits.filter((h) => !h.isPaused && !h.isArchived);
  const completedIds = new Set(
    todayEvents
      .filter((e) => e.eventType === 'completed')
      .map((e) => e.habitId),
  );
  const partialIds = new Set(
    todayEvents
      .filter((e) => e.eventType === 'partial')
      .map((e) => e.habitId),
  );

  const completedCount = activeHabits.filter((h) => completedIds.has(h.id)).length;
  const progressPct =
    activeHabits.length > 0
      ? Math.round((completedCount / activeHabits.length) * 100)
      : 0;

  const activeMiloState =
    miloStateOverride ?? miloMessage?.mascotState ?? 'idle';

  const topRec = recommendations[0];

  return (
    <SafeAreaView style={[styles.safe, { backgroundColor: colors.background }]}>
      <ScrollView contentContainerStyle={styles.container}>
        {/* Header */}
        <View style={styles.header}>
          <View>
            <BloomieLogo size={28} />
            <Text style={[styles.dateText, { color: colors.textSecondary }]}>
              {formatReadableDate()}
            </Text>
          </View>
          <View
            style={[
              styles.seedPill,
              { backgroundColor: colors.surfaceAlt, borderColor: colors.border },
            ]}
          >
            <Sparkles size={15} color={colors.primary} />
            <Text style={[styles.seedText, { color: colors.textPrimary }]}>
              {seedBalance} Seeds
            </Text>
          </View>
        </View>

        {/* Milo Hero Section */}
        <Card
          elevated
          style={{
            backgroundColor: colors.surface,
            borderColor: colors.border,
          }}
        >
          <View style={styles.heroRow}>
            <MiloMascot
              species={mascot?.species}
              companionName={mascot?.name}
              state={activeMiloState}
              size={118}
              reducedMotion={preferences?.reducedMotion ?? false}
              hapticsEnabled={preferences?.hapticsEnabled ?? true}
              equippedOutfit={mascot?.equippedOutfit}
              equippedAccessory={mascot?.equippedAccessory}
              onTap={() => triggerMiloState('waving', 1500)}
              onPet={() => {
                triggerMiloState('celebrating', 1800);
                setPetToast(`${mascot?.name ?? 'Milo'} loved that!`);
                setTimeout(() => setPetToast(null), 2200);
              }}
            />
            <View style={styles.speechWrap}>
              <Text style={[styles.heroHeadline, { color: colors.textPrimary }]}>
                {petToast ??
                  miloMessage?.headline ??
                  `${getGreeting()}, ${profile?.displayName ?? 'Friend'}!`}
              </Text>
              <Text style={[styles.heroSub, { color: colors.textSecondary }]}>
                {miloMessage?.subtext ??
                  'Ready to take one small, calm step today?'}
              </Text>
              {miloMessage?.actionLabel && miloMessage.actionRoute && (
                <Pressable
                  onPress={() => router.push(miloMessage.actionRoute as any)}
                  style={[
                    styles.heroActionBtn,
                    { backgroundColor: colors.primary },
                  ]}
                >
                  <Text
                    style={{
                      color: colors.primaryText,
                      fontSize: 12,
                      fontFamily: typography.bodySemiBold,
                    }}
                  >
                    {miloMessage.actionLabel}
                  </Text>
                </Pressable>
              )}
            </View>
          </View>

          {/* Daily Progress Bar */}
          <View style={styles.progressSection}>
            <View style={styles.progressLabels}>
              <Text style={[styles.progressTitle, { color: colors.textPrimary }]}>
                Today’s Progress
              </Text>
              <Text style={[styles.progressMeta, { color: colors.textSecondary }]}>
                {completedCount}/{activeHabits.length} Daily Blooms ({progressPct}%)
              </Text>
            </View>
            <View
              style={[
                styles.progressTrack,
                { backgroundColor: colors.surfaceAlt },
              ]}
            >
              <View
                style={[
                  styles.progressFill,
                  {
                    backgroundColor: colors.primary,
                    width: `${progressPct}%`,
                  },
                ]}
              />
            </View>
          </View>
        </Card>

        {/* Quick Actions */}
        <View style={styles.quickRow}>
          <Pressable
            onPress={() => router.push('/milo')}
            style={[
              styles.quickBtn,
              { backgroundColor: colors.primary, borderColor: colors.primary },
            ]}
          >
            <MessageCircle size={18} color={colors.primaryText} />
            <Text style={[styles.quickLabel, { color: colors.primaryText }]}>
              Talk to {mascot?.name ?? 'Milo'}
            </Text>
          </Pressable>
          <Pressable
            onPress={() => router.push('/focus')}
            style={[
              styles.quickBtn,
              { backgroundColor: colors.surface, borderColor: colors.border },
            ]}
          >
            <Timer size={18} color={colors.primary} />
            <Text style={[styles.quickLabel, { color: colors.textPrimary }]}>
              Focus
            </Text>
          </Pressable>
          <Pressable
            onPress={() => logWater(250)}
            style={[
              styles.quickBtn,
              { backgroundColor: colors.surface, borderColor: colors.border },
            ]}
          >
            <Droplets size={18} color={colors.primary} />
            <Text style={[styles.quickLabel, { color: colors.textPrimary }]}>
              +{todayWaterMl}ml
            </Text>
          </Pressable>
        </View>

        {/* Next Recommended Action from Bloom Guide */}
        {topRec && (
          <Card
            style={{
              backgroundColor: colors.surfaceAlt,
              borderColor: colors.accentBeige,
            }}
          >
            <Text style={[styles.sectionKicker, { color: colors.primary }]}>
              BLOOM GUIDE SUGGESTION
            </Text>
            <Text style={[styles.recTitle, { color: colors.textPrimary }]}>
              {topRec.title}
            </Text>
            <Text style={[styles.recBody, { color: colors.textSecondary }]}>
              {topRec.reason}
            </Text>
            <View style={styles.recActions}>
              <Pressable
                onPress={() => handleRecommendation(topRec, 'accepted')}
                style={[styles.recAccept, { backgroundColor: colors.primary }]}
              >
                <Text
                  style={{
                    color: colors.primaryText,
                    fontSize: 13,
                    fontFamily: typography.bodySemiBold,
                  }}
                >
                  Apply
                </Text>
              </Pressable>
              <Pressable
                onPress={() => handleRecommendation(topRec, 'rejected')}
                style={[styles.recDecline, { borderColor: colors.border }]}
              >
                <Text
                  style={{
                    color: colors.textSecondary,
                    fontSize: 13,
                    fontFamily: typography.bodyMedium,
                  }}
                >
                  Not now
                </Text>
              </Pressable>
            </View>
          </Card>
        )}

        {/* Daily Blooms */}
        <View style={styles.sectionHeader}>
          <Text style={[styles.sectionTitle, { color: colors.textPrimary }]}>
            Daily Blooms
          </Text>
          <Pressable onPress={() => router.push('/(tabs)/plan')}>
            <Text style={{ color: colors.primary, fontFamily: typography.bodyMedium }}>
              Manage
            </Text>
          </Pressable>
        </View>

        {activeHabits.length === 0 ? (
          <Card>
            <Text style={[styles.emptyText, { color: colors.textSecondary }]}>
              No Daily Blooms scheduled yet. Tap “Add Bloom” to plant your first
              small habit.
            </Text>
          </Card>
        ) : (
          activeHabits.map((habit) => {
            const isDone = completedIds.has(habit.id);
            const isPartial = !isDone && partialIds.has(habit.id);
            return (
              <Card key={habit.id} padding="md">
                <View style={styles.habitRow}>
                  <Pressable
                    onPress={async () => {
                      if (preferences?.hapticsEnabled) {
                        Haptics.impactAsync(
                          Haptics.ImpactFeedbackStyle.Medium,
                        ).catch(() => {});
                      }
                      if (isDone) {
                        await undoHabitToday(habit.id);
                      } else {
                        await completeHabit(habit);
                      }
                    }}
                    accessibilityRole="checkbox"
                    accessibilityState={{ checked: isDone }}
                    accessibilityLabel={`${habit.title}, ${isDone ? 'completed' : 'not completed'}`}
                    style={[
                      styles.checkCircle,
                      {
                        backgroundColor: isDone
                          ? colors.primary
                          : isPartial
                            ? colors.secondary
                            : 'transparent',
                        borderColor: isDone ? colors.primary : colors.border,
                      },
                    ]}
                  >
                    {isDone && <Check size={16} color={colors.primaryText} />}
                  </Pressable>

                  <View style={styles.habitInfo}>
                    <Text
                      style={[
                        styles.habitTitle,
                        {
                          color: colors.textPrimary,
                          textDecorationLine: isDone ? 'line-through' : 'none',
                          opacity: isDone ? 0.65 : 1,
                        },
                      ]}
                    >
                      {habit.title}
                    </Text>
                    <Text
                      style={[styles.habitMeta, { color: colors.textSecondary }]}
                    >
                      Target: {habit.targetValue} {habit.unit}
                      {habit.scheduledTime ? ` · ${habit.scheduledTime}` : ''}
                      {isPartial ? ' · Partial progress saved' : ''}
                    </Text>
                  </View>

                  {!isDone && habit.targetValue > 1 && (
                    <Pressable
                      onPress={() =>
                        completeHabit(habit, Math.max(1, Math.floor(habit.targetValue / 2)))
                      }
                      style={[
                        styles.partialBtn,
                        { backgroundColor: colors.surfaceAlt },
                      ]}
                    >
                      <Text
                        style={{
                          color: colors.primary,
                          fontSize: 12,
                          fontFamily: typography.bodySemiBold,
                        }}
                      >
                        Half
                      </Text>
                    </Pressable>
                  )}

                  {isDone && (
                    <Pressable
                      onPress={() => undoHabitToday(habit.id)}
                      accessibilityLabel={`Undo ${habit.title}`}
                      style={styles.undoBtn}
                    >
                      <RotateCcw size={16} color={colors.textMuted} />
                    </Pressable>
                  )}
                </View>
              </Card>
            );
          })
        )}

        {/* Bloom Loop Routines Preview */}
        {routines.length > 0 && (
          <View style={{ gap: spacing.sm }}>
            <Text style={[styles.sectionTitle, { color: colors.textPrimary }]}>
              Bloom Loop Routines
            </Text>
            {routines.map(({ routine, steps }) => (
              <Card key={routine.id} padding="md">
                <Text style={[styles.habitTitle, { color: colors.textPrimary }]}>
                  {routine.title}
                </Text>
                <Text style={[styles.habitMeta, { color: colors.textSecondary }]}>
                  {steps.length} steps · ~{routine.estimatedMinutes} min
                </Text>
              </Card>
            ))}
          </View>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1 },
  container: { padding: spacing.lg, gap: spacing.md, paddingBottom: 40 },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  dateText: { fontSize: 13, marginTop: 2, fontFamily: typography.bodyFont },
  seedPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: spacing.md,
    paddingVertical: 6,
    borderRadius: radii.pill,
    borderWidth: 1,
  },
  seedText: { fontSize: 13, fontFamily: typography.bodySemiBold },
  heroRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
  speechWrap: { flex: 1, gap: 6 },
  heroHeadline: { fontSize: 18, fontFamily: typography.headingFont },
  heroSub: { fontSize: 14, lineHeight: 20, fontFamily: typography.bodyFont },
  heroActionBtn: {
    alignSelf: 'flex-start',
    paddingHorizontal: spacing.md,
    paddingVertical: 6,
    borderRadius: radii.pill,
    marginTop: 4,
  },
  progressSection: { marginTop: spacing.md, gap: 6 },
  progressLabels: { flexDirection: 'row', justifyContent: 'space-between' },
  progressTitle: { fontSize: 13, fontFamily: typography.bodySemiBold },
  progressMeta: { fontSize: 13, fontFamily: typography.bodyFont },
  progressTrack: { height: 8, borderRadius: radii.pill, overflow: 'hidden' },
  progressFill: { height: '100%', borderRadius: radii.pill },
  quickRow: { flexDirection: 'row', gap: spacing.sm },
  quickBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: spacing.md,
    borderRadius: radii.md,
    borderWidth: 1,
  },
  quickLabel: { fontSize: 12, fontFamily: typography.bodySemiBold },
  sectionKicker: { fontSize: 11, fontFamily: typography.bodySemiBold, letterSpacing: 0.8 },
  recTitle: { fontSize: 16, fontFamily: typography.headingFont, marginTop: 4 },
  recBody: { fontSize: 13, lineHeight: 19, marginTop: 4 },
  recActions: { flexDirection: 'row', gap: spacing.sm, marginTop: spacing.md },
  recAccept: { paddingHorizontal: spacing.lg, paddingVertical: 8, borderRadius: radii.sm },
  recDecline: {
    paddingHorizontal: spacing.lg,
    paddingVertical: 8,
    borderRadius: radii.sm,
    borderWidth: 1,
  },
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: spacing.xs,
  },
  sectionTitle: { fontSize: 18, fontFamily: typography.headingFont },
  emptyText: { fontSize: 14, lineHeight: 20 },
  habitRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
  checkCircle: {
    width: 28,
    height: 28,
    borderRadius: 14,
    borderWidth: 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
  habitInfo: { flex: 1 },
  habitTitle: { fontSize: 15, fontFamily: typography.bodySemiBold },
  habitMeta: { fontSize: 12, marginTop: 2 },
  partialBtn: {
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: radii.sm,
  },
  undoBtn: { padding: 6 },
});
