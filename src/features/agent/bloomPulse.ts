import { getDatabase } from '@/database/client';
import { isWithinQuietHours } from '@/services/notificationEngine';
import { NotificationPreferences, UserPreferences } from '@/types/domain';
import { addDays, toLocalDateKey } from '@/utilities/date';

export interface ProactivePulsePrompt {
  ruleKey: string;
  headline: string;
  message: string;
  suggestedActionLabel: string;
  intent: 'recovery_support' | 'habit_optimization' | 'goal_review' | 'welcome_back';
}

/**
 * Deterministic Bloom Pulse evaluator.
 * Never runs an LLM in the background; strictly respects user consent & quiet hours.
 */
export async function evaluateBloomPulse(params: {
  userId: string;
  preferences: UserPreferences;
  notificationPrefs: NotificationPreferences | null;
  now?: Date;
}): Promise<ProactivePulsePrompt | null> {
  if (!params.preferences.proactiveCoachingEnabled) {
    return null;
  }

  const now = params.now ?? new Date();
  if (params.notificationPrefs) {
    if (
      isWithinQuietHours(
        now.getHours(),
        now.getMinutes(),
        params.notificationPrefs.quietHoursStart,
        params.notificationPrefs.quietHoursEnd,
      )
    ) {
      return null;
    }
  }

  const db = await getDatabase();
  const today = toLocalDateKey(now);
  const fourteenDaysAgo = addDays(today, -14);

  const habits = await db.getAllAsync<{
    id: string;
    title: string;
    target_type: string;
    target_value: number;
  }>(
    'SELECT id, title, target_type, target_value FROM habits WHERE user_id = ? AND deleted_at IS NULL AND is_paused = 0 AND is_archived = 0;',
    [params.userId],
  );

  if (habits.length === 0) return null;

  const events = await db.getAllAsync<{
    habit_id: string;
    event_date: string;
    event_type: string;
  }>(
    `SELECT habit_id, event_date, event_type FROM habit_events
     WHERE user_id = ? AND event_date >= ?;`,
    [params.userId, fourteenDaysAgo],
  );

  // Check for consistent 14-day progress
  for (const h of habits) {
    const completions = events.filter(
      (e) => e.habit_id === h.id && e.event_type === 'completed',
    ).length;
    if (completions >= 10) {
      return {
        ruleKey: `consistent_${h.id}`,
        headline: 'Steady consistency!',
        message: `You've completed "${h.title}" ${completions} times in the last two weeks. Would you like to review or adjust your target?`,
        suggestedActionLabel: 'Talk to Milo',
        intent: 'habit_optimization',
      };
    }
  }

  // Check for recent inactivity (>= 3 days with no events)
  const lastEvent = await db.getFirstAsync<{ event_date: string }>(
    `SELECT event_date FROM habit_events WHERE user_id = ? ORDER BY event_date DESC LIMIT 1;`,
    [params.userId],
  );
  if (lastEvent) {
    const diffDays =
      (new Date(today).getTime() - new Date(lastEvent.event_date).getTime()) /
      (1000 * 60 * 60 * 24);
    if (diffDays >= 3) {
      return {
        ruleKey: 'gentle_restart',
        headline: 'Ready for a calm restart?',
        message:
          'Life gets busy. Would you like Milo to suggest a tiny 2-minute ReBloom step today?',
        suggestedActionLabel: 'Open ReBloom',
        intent: 'recovery_support',
      };
    }
  }

  return null;
}
