import { getDatabase } from '@/database/client';
import {
  BehavioralInsight,
  CoachingRecommendation,
  Habit,
  HabitEvent,
  MascotPersonality,
  MascotState,
} from '@/types/domain';
import { getGreeting, nowIso, toLocalDateKey, addDays } from '@/utilities/date';
import { generateId } from '@/utilities/id';

export interface MiloContextMessage {
  headline: string;
  subtext: string;
  mascotState: MascotState;
  actionLabel?: string;
  actionRoute?: string;
}

export function buildMiloContextMessage(params: {
  displayName: string;
  personality: MascotPersonality;
  habits: Habit[];
  todayEvents: HabitEvent[];
  totalLifetimeCompletions: number;
  insights: BehavioralInsight[];
  isReturningAfterBreak: boolean;
}): MiloContextMessage {
  const {
    displayName,
    personality,
    habits,
    todayEvents,
    totalLifetimeCompletions,
    insights,
    isReturningAfterBreak,
  } = params;

  const activeHabits = habits.filter((h) => !h.isPaused && !h.isArchived);
  const completedIds = new Set(
    todayEvents
      .filter((e) => e.eventType === 'completed')
      .map((e) => e.habitId),
  );
  const completedToday = activeHabits.filter((h) => completedIds.has(h.id)).length;
  const remainingToday = Math.max(0, activeHabits.length - completedToday);

  if (isReturningAfterBreak && totalLifetimeCompletions > 0) {
    return {
      headline: `Welcome back, ${displayName}!`,
      subtext: `Everything you've accomplished (${totalLifetimeCompletions} Daily Blooms) is still here. We can start with one small step today.`,
      mascotState: 'waving',
      actionLabel: 'Explore ReBloom',
      actionRoute: '/(tabs)/garden',
    };
  }

  if (activeHabits.length > 0 && remainingToday === 0) {
    return {
      headline:
        personality === 'energetic_motivator'
          ? `Amazing work today, ${displayName}!`
          : `You completed all your Daily Blooms today, ${displayName}.`,
      subtext: `That brings you to ${totalLifetimeCompletions} lifetime completions. Take time to rest and enjoy your evening.`,
      mascotState: 'celebrating',
      actionLabel: 'Visit Bloom Garden',
      actionRoute: '/(tabs)/garden',
    };
  }

  if (activeHabits.length > 0 && remainingToday === 1) {
    const nextHabit = activeHabits.find((h) => !completedIds.has(h.id));
    return {
      headline: `One small step left today!`,
      subtext: nextHabit
        ? `Ready for "${nextHabit.title}"? Small, steady steps build lasting change.`
        : `You're one step away from completing today's plan.`,
      mascotState: 'encouraging',
    };
  }

  if (totalLifetimeCompletions >= 10 && insights.length > 0) {
    return {
      headline: `${getGreeting()}, ${displayName}!`,
      subtext: insights[0].explanation,
      mascotState: 'greeting',
    };
  }

  const gentleSubtext =
    personality === 'calm_mindfulness'
      ? 'Breathe in, take your time, and choose one gentle step today.'
      : personality === 'productivity_mentor'
        ? 'Focus on consistency over intensity. Pick your first high-impact Bloom.'
        : 'Ready to grow a little together today?';

  return {
    headline: `${getGreeting()}, ${displayName}!`,
    subtext: gentleSubtext,
    mascotState: 'greeting',
  };
}

export async function generateDeterministicRecommendations(
  userId: string,
): Promise<CoachingRecommendation[]> {
  const db = await getDatabase();
  const today = toLocalDateKey();
  const fourteenDaysAgo = addDays(today, -14);

  const habits = await db.getAllAsync<any>(
    'SELECT * FROM habits WHERE user_id = ? AND deleted_at IS NULL AND is_paused = 0 AND is_archived = 0;',
    [userId],
  );

  const events = await db.getAllAsync<any>(
    `SELECT * FROM habit_events WHERE user_id = ? AND event_date >= ?;`,
    [userId, fourteenDaysAgo],
  );

  const existingPending = await db.getAllAsync<any>(
    `SELECT * FROM coaching_recommendations WHERE user_id = ? AND status = 'pending' AND deleted_at IS NULL;`,
    [userId],
  );

  const ts = nowIso();
  const created: CoachingRecommendation[] = [];

  for (const h of habits) {
    const habitEvents = events.filter((e) => e.habit_id === h.id);
    const completedCount = habitEvents.filter(
      (e) => e.event_type === 'completed',
    ).length;

    const alreadyHasPending = existingPending.some((r) => r.habit_id === h.id);
    if (alreadyHasPending) continue;

    // Rule 1: Consistent for >= 10 of last 14 days on duration/quantity habit -> gentle step up
    if (
      completedCount >= 10 &&
      (h.target_type === 'duration' || h.target_type === 'quantity')
    ) {
      const nextTarget = Math.max(h.target_value + 1, Math.round(h.target_value * 1.25));
      const recId = generateId('rec');
      const title = `Gentle step up for "${h.title}"`;
      const suggestedAction = `Increase target from ${h.target_value} to ${nextTarget} ${h.unit}`;
      const reason = `You completed "${h.title}" ${completedCount} times in the last 14 days. You've built a steady rhythm!`;

      await db.runAsync(
        `INSERT INTO coaching_recommendations (
          id, user_id, recommendation_type, habit_id, title, suggested_action,
          reason, evidence_refs_json, confidence, status, created_at, updated_at, version
        ) VALUES (?, ?, 'increase_target', ?, ?, ?, ?, ?, 0.85, 'pending', ?, ?, 1);`,
        [
          recId,
          userId,
          h.id,
          title,
          suggestedAction,
          reason,
          JSON.stringify([`14d_completions:${completedCount}`]),
          ts,
          ts,
        ],
      );
    }
  }

  const allPending = await db.getAllAsync<any>(
    `SELECT * FROM coaching_recommendations WHERE user_id = ? AND status = 'pending' AND deleted_at IS NULL ORDER BY created_at DESC;`,
    [userId],
  );

  for (const r of allPending) {
    created.push({
      id: r.id,
      userId: r.user_id,
      recommendationType: r.recommendation_type,
      habitId: r.habit_id,
      title: r.title,
      suggestedAction: r.suggested_action,
      reason: r.reason,
      evidenceRefs: JSON.parse(r.evidence_refs_json || '[]'),
      confidence: r.confidence,
      status: r.status,
      createdAt: r.created_at,
      updatedAt: r.updated_at,
      deletedAt: r.deleted_at,
      version: r.version,
    });
  }

  return created;
}

export async function resolveRecommendation(
  recommendationId: string,
  decision: 'accepted' | 'rejected',
): Promise<void> {
  const db = await getDatabase();
  const ts = nowIso();
  await db.runAsync(
    `UPDATE coaching_recommendations SET status = ?, updated_at = ?, version = version + 1 WHERE id = ?;`,
    [decision, ts, recommendationId],
  );
}
