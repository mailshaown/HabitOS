import { getDatabase } from '@/database/client';
import { DailyBriefing } from '@/types/ai';
import { addDays, nowIso, toLocalDateKey } from '@/utilities/date';
import { generateId } from '@/utilities/id';

export async function generateDailyBriefing(
  userId: string,
  kind: 'morning_bloom' | 'evening_bloom',
): Promise<DailyBriefing> {
  const db = await getDatabase();
  const today = toLocalDateKey();

  const habits = await db.getAllAsync<{ id: string; title: string }>(
    'SELECT id, title FROM habits WHERE user_id = ? AND deleted_at IS NULL AND is_paused = 0 AND is_archived = 0;',
    [userId],
  );

  const todayEvents = await db.getAllAsync<{
    habit_id: string;
    event_type: string;
  }>(
    'SELECT habit_id, event_type FROM habit_events WHERE user_id = ? AND event_date = ?;',
    [userId, today],
  );

  const completedIds = new Set(
    todayEvents
      .filter((e) => e.event_type === 'completed')
      .map((e) => e.habit_id),
  );

  const completedCount = habits.filter((h) => completedIds.has(h.id)).length;
  const nextHabit = habits.find((h) => !completedIds.has(h.id));

  const headline =
    kind === 'morning_bloom'
      ? `Morning Bloom · ${habits.length} Daily Blooms today`
      : `Evening Bloom · ${completedCount}/${habits.length} completed`;

  const summary =
    kind === 'morning_bloom'
      ? habits.length > 0
        ? `You have ${habits.length} Daily Blooms planned today. ${nextHabit ? `Starting with "${nextHabit.title}" is a calm first step.` : 'Everything is already complete!'}`
        : 'You have an open day ahead. Would you like to plant one small Daily Bloom?'
      : completedCount > 0
        ? `You completed ${completedCount} Daily ${completedCount === 1 ? 'Bloom' : 'Blooms'} today. Take a moment to appreciate your effort and rest well.`
        : 'Today was quiet, and that is okay. Tomorrow is a fresh chance for one small step.';

  const recommendedPriority = nextHabit
    ? nextHabit.title
    : 'Rest and reflect in Bloom Notes';

  const id = generateId('brf');
  const ts = nowIso();

  await db.runAsync(
    `INSERT OR REPLACE INTO daily_briefings (
      id, user_id, briefing_date, kind, headline, summary, recommended_priority, estimated_minutes, created_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?);`,
    [
      id,
      userId,
      today,
      kind,
      headline,
      summary,
      recommendedPriority,
      Math.max(5, habits.length * 5),
      ts,
    ],
  );

  return {
    id,
    userId,
    briefingDate: today,
    kind,
    headline,
    summary,
    recommendedPriority,
    estimatedMinutes: Math.max(5, habits.length * 5),
    createdAt: ts,
  };
}

export async function generateWeeklyGrowthReview(userId: string): Promise<{
  summary: string;
  completionsCount: number;
  focusMinutes: number;
}> {
  const db = await getDatabase();
  const today = toLocalDateKey();
  const sevenDaysAgo = addDays(today, -6);

  const compRow = await db.getFirstAsync<{ cnt: number }>(
    `SELECT COUNT(*) AS cnt FROM habit_events
     WHERE user_id = ? AND event_date >= ? AND event_type = 'completed';`,
    [userId, sevenDaysAgo],
  );
  const focusRow = await db.getFirstAsync<{ mins: number | null }>(
    `SELECT COALESCE(SUM(actual_minutes), 0) AS mins FROM focus_sessions
     WHERE user_id = ? AND started_at >= ?;`,
    [userId, sevenDaysAgo],
  );

  const completionsCount = compRow?.cnt ?? 0;
  const focusMinutes = focusRow?.mins ?? 0;

  const summary =
    completionsCount === 0 && focusMinutes === 0
      ? 'You have no recorded blooms in the last 7 days yet. Every small step you take this week will appear here.'
      : `Over the last 7 days, you completed ${completionsCount} Daily ${completionsCount === 1 ? 'Bloom' : 'Blooms'} and logged ${focusMinutes} minutes in Focus Bloom.`;

  await db.runAsync(
    `INSERT INTO weekly_growth_reviews (id, user_id, week_start, summary, highlights_json, created_at)
     VALUES (?, ?, ?, ?, ?, ?);`,
    [
      generateId('wgr'),
      userId,
      sevenDaysAgo,
      summary,
      JSON.stringify([`completions:${completionsCount}`, `focus_min:${focusMinutes}`]),
      nowIso(),
    ],
  );

  return { summary, completionsCount, focusMinutes };
}

export async function generateMonthlyGrowthStory(userId: string): Promise<{
  summary: string;
  completionsCount: number;
}> {
  const db = await getDatabase();
  const today = toLocalDateKey();
  const thirtyDaysAgo = addDays(today, -29);

  const compRow = await db.getFirstAsync<{ cnt: number }>(
    `SELECT COUNT(*) AS cnt FROM habit_events
     WHERE user_id = ? AND event_date >= ? AND event_type = 'completed';`,
    [userId, thirtyDaysAgo],
  );
  const completionsCount = compRow?.cnt ?? 0;

  const summary =
    completionsCount === 0
      ? 'Your Monthly Growth Story will fill in as you complete Daily Blooms over the coming weeks.'
      : `In the past 30 days, you recorded ${completionsCount} completed Daily Blooms. Consistent small steps are building your long-term momentum.`;

  await db.runAsync(
    `INSERT INTO monthly_growth_stories (id, user_id, month_key, summary, highlights_json, created_at)
     VALUES (?, ?, ?, ?, ?, ?);`,
    [
      generateId('mgs'),
      userId,
      today.slice(0, 7),
      summary,
      JSON.stringify([`30d_completions:${completionsCount}`]),
      nowIso(),
    ],
  );

  return { summary, completionsCount };
}
