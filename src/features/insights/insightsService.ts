import { getDatabase } from '@/database/client';
import { AchievementEvent } from '@/types/domain';
import { addDays, nowIso, toLocalDateKey } from '@/utilities/date';
import { buildIdempotencyKey, generateId } from '@/utilities/id';

export interface GrowthInsightsSummary {
  lifetimeCompletions: number;
  sevenDayRate: number;
  thirtyDayRate: number;
  totalFocusMinutes: number;
  heatmapDays: { date: string; count: number }[];
  thenAndNow: {
    hasEnoughHistory: boolean;
    message: string;
  };
}

export async function getGrowthInsights(
  userId: string,
): Promise<GrowthInsightsSummary> {
  const db = await getDatabase();
  const today = toLocalDateKey();
  const ninetyDaysAgo = addDays(today, -89);
  const thirtyDaysAgo = addDays(today, -29);
  const sevenDaysAgo = addDays(today, -6);

  const activeHabits = await db.getAllAsync<{ id: string }>(
    'SELECT id FROM habits WHERE user_id = ? AND deleted_at IS NULL AND is_paused = 0 AND is_archived = 0;',
    [userId],
  );
  const activeCount = Math.max(1, activeHabits.length);

  const lifetimeRow = await db.getFirstAsync<{ cnt: number }>(
    `SELECT COUNT(*) AS cnt FROM habit_events WHERE user_id = ? AND event_type = 'completed';`,
    [userId],
  );
  const lifetimeCompletions = lifetimeRow?.cnt ?? 0;

  const focusRow = await db.getFirstAsync<{ mins: number | null }>(
    `SELECT COALESCE(SUM(actual_minutes), 0) AS mins FROM focus_sessions WHERE user_id = ? AND deleted_at IS NULL;`,
    [userId],
  );
  const totalFocusMinutes = focusRow?.mins ?? 0;

  const events90 = await db.getAllAsync<{
    event_date: string;
    event_type: string;
  }>(
    `SELECT event_date, event_type FROM habit_events
     WHERE user_id = ? AND event_date >= ? AND event_type IN ('completed', 'partial');`,
    [userId, ninetyDaysAgo],
  );

  const countByDate = new Map<string, number>();
  for (const ev of events90) {
    countByDate.set(ev.event_date, (countByDate.get(ev.event_date) ?? 0) + 1);
  }

  const heatmapDays: { date: string; count: number }[] = [];
  for (let i = 27; i >= 0; i--) {
    const d = addDays(today, -i);
    heatmapDays.push({ date: d, count: countByDate.get(d) ?? 0 });
  }

  const sevenDayCompletions = events90.filter(
    (e) => e.event_date >= sevenDaysAgo && e.event_type === 'completed',
  ).length;
  const thirtyDayCompletions = events90.filter(
    (e) => e.event_date >= thirtyDaysAgo && e.event_type === 'completed',
  ).length;

  const sevenDayRate = Math.min(
    100,
    Math.round((sevenDayCompletions / (activeCount * 7)) * 100),
  );
  const thirtyDayRate = Math.min(
    100,
    Math.round((thirtyDayCompletions / (activeCount * 30)) * 100),
  );

  // Then & Now comparison (requires history older than 14 days)
  const earlierEvents = events90.filter((e) => e.event_date < addDays(today, -14));
  const recentEvents = events90.filter((e) => e.event_date >= addDays(today, -14));

  let thenAndNow = {
    hasEnoughHistory: false,
    message:
      'Keep growing with Milo for a couple of weeks to unlock your Then & Now comparison.',
  };

  if (earlierEvents.length >= 3 && recentEvents.length >= 3) {
    thenAndNow = {
      hasEnoughHistory: true,
      message: `Earlier this month you logged ${earlierEvents.length} blooms; in the last two weeks you logged ${recentEvents.length} blooms.`,
    };
  }

  return {
    lifetimeCompletions,
    sevenDayRate,
    thirtyDayRate,
    totalFocusMinutes,
    heatmapDays,
    thenAndNow,
  };
}

export async function listAchievements(
  userId: string,
): Promise<AchievementEvent[]> {
  const db = await getDatabase();
  const rows = await db.getAllAsync<any>(
    'SELECT * FROM achievement_events WHERE user_id = ? ORDER BY unlocked_at DESC;',
    [userId],
  );
  return rows.map((r) => ({
    id: r.id,
    idempotencyKey: r.idempotency_key,
    userId: r.user_id,
    achievementKey: r.achievement_key,
    title: r.title,
    description: r.description,
    unlockedAt: r.unlocked_at,
  }));
}

export async function evaluateAndUnlockAchievements(
  userId: string,
): Promise<AchievementEvent[]> {
  const db = await getDatabase();
  const lifetimeRow = await db.getFirstAsync<{ cnt: number }>(
    `SELECT COUNT(*) AS cnt FROM habit_events WHERE user_id = ? AND event_type = 'completed';`,
    [userId],
  );
  const count = lifetimeRow?.cnt ?? 0;

  const thresholds: {
    key: string;
    min: number;
    title: string;
    description: string;
    seeds: number;
  }[] = [
    {
      key: 'first_bloom',
      min: 1,
      title: 'First Daily Bloom',
      description: 'Completed your very first Daily Bloom with Milo.',
      seeds: 15,
    },
    {
      key: 'ten_blooms',
      min: 10,
      title: 'Steady Sprout',
      description: 'Completed 10 Daily Blooms.',
      seeds: 25,
    },
    {
      key: 'fifty_blooms',
      min: 50,
      title: 'Growing Grove',
      description: 'Completed 50 Daily Blooms.',
      seeds: 50,
    },
    {
      key: 'hundred_blooms',
      min: 100,
      title: 'Century of Growth',
      description: 'Completed your first 100 Daily Blooms!',
      seeds: 100,
    },
  ];

  const newlyUnlocked: AchievementEvent[] = [];
  const ts = nowIso();

  for (const item of thresholds) {
    if (count < item.min) continue;
    const key = buildIdempotencyKey('ach', userId, item.key);
    const existing = await db.getFirstAsync<any>(
      'SELECT id FROM achievement_events WHERE idempotency_key = ?;',
      [key],
    );
    if (existing) continue;

    const id = generateId('ach');
    await db.withTransactionAsync(async () => {
      await db.runAsync(
        `INSERT INTO achievement_events (id, idempotency_key, user_id, achievement_key, title, description, unlocked_at)
         VALUES (?, ?, ?, ?, ?, ?, ?);`,
        [id, key, userId, item.key, item.title, item.description, ts],
      );
      const seedKey = buildIdempotencyKey('seed_ach', userId, item.key);
      await db.runAsync(
        `INSERT OR IGNORE INTO bloom_seed_transactions (id, idempotency_key, user_id, amount, reason, reference_id, created_at)
         VALUES (?, ?, ?, ?, ?, ?, ?);`,
        [
          generateId('seed'),
          seedKey,
          userId,
          item.seeds,
          `Achievement: ${item.title}`,
          id,
          ts,
        ],
      );
    });

    newlyUnlocked.push({
      id,
      idempotencyKey: key,
      userId,
      achievementKey: item.key,
      title: item.title,
      description: item.description,
      unlockedAt: ts,
    });
  }

  return newlyUnlocked;
}
