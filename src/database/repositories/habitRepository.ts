import { getDatabase } from '@/database/client';
import {
  Habit,
  HabitCategory,
  HabitEvent,
  HabitEventType,
  HabitPolarity,
  HabitTargetType,
  RecurrenceType,
} from '@/types/domain';
import { nowIso, toLocalDateKey } from '@/utilities/date';
import { buildIdempotencyKey, generateId } from '@/utilities/id';

export interface CreateHabitInput {
  userId: string;
  title: string;
  description?: string | null;
  category: HabitCategory;
  polarity?: HabitPolarity;
  targetType?: HabitTargetType;
  targetValue?: number;
  unit?: string;
  recurrenceType?: RecurrenceType;
  recurrenceDays?: number[];
  scheduledTime?: string | null;
  isFlexible?: boolean;
  goalId?: string | null;
}

function mapHabitRow(r: any): Habit {
  return {
    id: r.id,
    userId: r.user_id,
    title: r.title,
    description: r.description,
    category: r.category,
    polarity: r.polarity,
    targetType: r.target_type,
    targetValue: r.target_value,
    unit: r.unit,
    recurrenceType: r.recurrence_type,
    recurrenceDays: JSON.parse(r.recurrence_days_json),
    scheduledTime: r.scheduled_time,
    isFlexible: Boolean(r.is_flexible),
    isPaused: Boolean(r.is_paused),
    isArchived: Boolean(r.is_archived),
    goalId: r.goal_id,
    sortOrder: r.sort_order,
    createdAt: r.created_at,
    updatedAt: r.updated_at,
    deletedAt: r.deleted_at,
    version: r.version,
  };
}

function mapHabitEventRow(r: any): HabitEvent {
  return {
    id: r.id,
    idempotencyKey: r.idempotency_key,
    habitId: r.habit_id,
    userId: r.user_id,
    eventDate: r.event_date,
    eventType: r.event_type,
    value: r.value,
    note: r.note,
    deviceId: r.device_id,
    createdAt: r.created_at,
  };
}

export async function listActiveHabits(userId: string): Promise<Habit[]> {
  const db = await getDatabase();
  const rows = await db.getAllAsync<any>(
    `SELECT * FROM habits
     WHERE user_id = ? AND deleted_at IS NULL AND is_archived = 0
     ORDER BY sort_order ASC, created_at ASC;`,
    [userId],
  );
  return rows.map(mapHabitRow);
}

export async function createHabit(input: CreateHabitInput): Promise<Habit> {
  const db = await getDatabase();
  const id = generateId('hab');
  const ts = nowIso();
  const recurrenceDays = input.recurrenceDays ?? [0, 1, 2, 3, 4, 5, 6];

  await db.runAsync(
    `INSERT INTO habits (
      id, user_id, title, description, category, polarity, target_type,
      target_value, unit, recurrence_type, recurrence_days_json, scheduled_time,
      is_flexible, is_paused, is_archived, goal_id, sort_order,
      created_at, updated_at, version
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 0, 0, ?, 0, ?, ?, 1);`,
    [
      id,
      input.userId,
      input.title.trim(),
      input.description ?? null,
      input.category,
      input.polarity ?? 'build',
      input.targetType ?? 'boolean',
      input.targetValue ?? 1,
      input.unit ?? 'times',
      input.recurrenceType ?? 'daily',
      JSON.stringify(recurrenceDays),
      input.scheduledTime ?? null,
      input.isFlexible === false ? 0 : 1,
      input.goalId ?? null,
      ts,
      ts,
    ],
  );

  const row = await db.getFirstAsync<any>(
    'SELECT * FROM habits WHERE id = ?;',
    [id],
  );
  return mapHabitRow(row);
}

export async function updateHabit(
  habitId: string,
  patch: Partial<
    Pick<
      Habit,
      | 'title'
      | 'description'
      | 'category'
      | 'targetValue'
      | 'unit'
      | 'scheduledTime'
      | 'isPaused'
      | 'isArchived'
      | 'goalId'
    >
  >,
): Promise<void> {
  const db = await getDatabase();
  const ts = nowIso();
  const fields: string[] = ['updated_at = ?', 'version = version + 1'];
  const values: (string | number | null)[] = [ts];

  if (patch.title !== undefined) {
    fields.push('title = ?');
    values.push(patch.title.trim());
  }
  if (patch.description !== undefined) {
    fields.push('description = ?');
    values.push(patch.description);
  }
  if (patch.category !== undefined) {
    fields.push('category = ?');
    values.push(patch.category);
  }
  if (patch.targetValue !== undefined) {
    fields.push('target_value = ?');
    values.push(patch.targetValue);
  }
  if (patch.unit !== undefined) {
    fields.push('unit = ?');
    values.push(patch.unit);
  }
  if (patch.scheduledTime !== undefined) {
    fields.push('scheduled_time = ?');
    values.push(patch.scheduledTime);
  }
  if (patch.isPaused !== undefined) {
    fields.push('is_paused = ?');
    values.push(patch.isPaused ? 1 : 0);
  }
  if (patch.isArchived !== undefined) {
    fields.push('is_archived = ?');
    values.push(patch.isArchived ? 1 : 0);
  }
  if (patch.goalId !== undefined) {
    fields.push('goal_id = ?');
    values.push(patch.goalId);
  }

  values.push(habitId);
  await db.runAsync(
    `UPDATE habits SET ${fields.join(', ')} WHERE id = ?;`,
    values,
  );
}

export async function recordHabitEvent(params: {
  habitId: string;
  userId: string;
  eventDate?: string;
  eventType: HabitEventType;
  value: number;
  note?: string | null;
  awardSeeds?: number;
}): Promise<{ event: HabitEvent; seedsAwarded: number }> {
  const db = await getDatabase();
  const eventDate = params.eventDate ?? toLocalDateKey();
  const ts = nowIso();
  const id = generateId('hev');
  const idempotencyKey = buildIdempotencyKey(
    `habit_${params.eventType}`,
    params.habitId,
    `${eventDate}:${params.value}`,
  );

  // Check if same idempotencyKey already exists
  const existing = await db.getFirstAsync<any>(
    'SELECT * FROM habit_events WHERE idempotency_key = ?;',
    [idempotencyKey],
  );
  if (existing) {
    return { event: mapHabitEventRow(existing), seedsAwarded: 0 };
  }

  let seedsAwarded = 0;

  await db.withTransactionAsync(async () => {
    await db.runAsync(
      `INSERT INTO habit_events (id, idempotency_key, habit_id, user_id, event_date, event_type, value, note, device_id, created_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, 'local', ?);`,
      [
        id,
        idempotencyKey,
        params.habitId,
        params.userId,
        eventDate,
        params.eventType,
        params.value,
        params.note ?? null,
        ts,
      ],
    );

    const rewardAmount =
      params.awardSeeds ??
      (params.eventType === 'completed'
        ? 10
        : params.eventType === 'partial'
          ? 4
          : 0);

    if (rewardAmount > 0) {
      const seedKey = buildIdempotencyKey(
        'seed_habit',
        params.habitId,
        eventDate,
      );
      const existingSeed = await db.getFirstAsync<any>(
        'SELECT id FROM bloom_seed_transactions WHERE idempotency_key = ?;',
        [seedKey],
      );
      if (!existingSeed) {
        await db.runAsync(
          `INSERT INTO bloom_seed_transactions (id, idempotency_key, user_id, amount, reason, reference_id, created_at)
           VALUES (?, ?, ?, ?, ?, ?, ?);`,
          [
            generateId('seed'),
            seedKey,
            params.userId,
            rewardAmount,
            `Completed Daily Bloom (${eventDate})`,
            params.habitId,
            ts,
          ],
        );
        seedsAwarded = rewardAmount;
      }
    }
  });

  const created = await db.getFirstAsync<any>(
    'SELECT * FROM habit_events WHERE id = ?;',
    [id],
  );
  return { event: mapHabitEventRow(created), seedsAwarded };
}

export async function undoHabitEventsForDate(
  habitId: string,
  userId: string,
  eventDate: string = toLocalDateKey(),
): Promise<void> {
  const db = await getDatabase();
  await db.withTransactionAsync(async () => {
    await db.runAsync(
      'DELETE FROM habit_events WHERE habit_id = ? AND user_id = ? AND event_date = ?;',
      [habitId, userId, eventDate],
    );
    const seedKey = buildIdempotencyKey('seed_habit', habitId, eventDate);
    await db.runAsync(
      'DELETE FROM bloom_seed_transactions WHERE idempotency_key = ? AND user_id = ?;',
      [seedKey, userId],
    );
  });
}

export async function listHabitEventsForDate(
  userId: string,
  eventDate: string = toLocalDateKey(),
): Promise<HabitEvent[]> {
  const db = await getDatabase();
  const rows = await db.getAllAsync<any>(
    `SELECT * FROM habit_events
     WHERE user_id = ? AND event_date = ?
     ORDER BY created_at DESC;`,
    [userId, eventDate],
  );
  return rows.map(mapHabitEventRow);
}

export async function listHabitEventsInRange(
  userId: string,
  startDate: string,
  endDate: string,
): Promise<HabitEvent[]> {
  const db = await getDatabase();
  const rows = await db.getAllAsync<any>(
    `SELECT * FROM habit_events
     WHERE user_id = ? AND event_date >= ? AND event_date <= ?
     ORDER BY event_date DESC, created_at DESC;`,
    [userId, startDate, endDate],
  );
  return rows.map(mapHabitEventRow);
}
