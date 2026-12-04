import { getDatabase } from '@/database/client';
import { Habit, RecoveryPlan } from '@/types/domain';
import { nowIso, toLocalDateKey } from '@/utilities/date';
import { buildIdempotencyKey, generateId } from '@/utilities/id';

function mapRecoveryPlan(r: any): RecoveryPlan {
  return {
    id: r.id,
    userId: r.user_id,
    habitId: r.habit_id,
    originalTarget: r.original_target,
    minimumViableTitle: r.minimum_viable_title,
    minimumViableTarget: r.minimum_viable_target,
    reason: r.reason,
    isActive: Boolean(r.is_active),
    createdAt: r.created_at,
    updatedAt: r.updated_at,
    deletedAt: r.deleted_at,
    version: r.version,
  };
}

export function suggestMinimumViableHabit(habit: Habit): {
  title: string;
  target: number;
} {
  const lower = habit.title.toLowerCase();
  if (lower.includes('exercise') || lower.includes('workout')) {
    return { title: 'Stretch gently for 5 minutes', target: 5 };
  }
  if (lower.includes('read')) {
    return { title: 'Read 1 page', target: 1 };
  }
  if (lower.includes('meditate')) {
    return { title: 'Take 3 calm breaths', target: 1 };
  }
  if (habit.targetType === 'duration' || habit.targetType === 'quantity') {
    const minTarget = Math.max(1, Math.ceil(habit.targetValue * 0.25));
    return {
      title: `${habit.title} (${minTarget} ${habit.unit} minimum)`,
      target: minTarget,
    };
  }
  return { title: `Tiny step: ${habit.title}`, target: 1 };
}

export async function listActiveRecoveryPlans(
  userId: string,
): Promise<RecoveryPlan[]> {
  const db = await getDatabase();
  const rows = await db.getAllAsync<any>(
    'SELECT * FROM recovery_plans WHERE user_id = ? AND is_active = 1 AND deleted_at IS NULL ORDER BY created_at DESC;',
    [userId],
  );
  return rows.map(mapRecoveryPlan);
}

export async function createRecoveryPlan(params: {
  userId: string;
  habit: Habit;
  reason: string;
}): Promise<RecoveryPlan> {
  const db = await getDatabase();
  const id = generateId('rcp');
  const ts = nowIso();
  const mvh = suggestMinimumViableHabit(params.habit);

  await db.runAsync(
    `INSERT INTO recovery_plans (
      id, user_id, habit_id, original_target, minimum_viable_title,
      minimum_viable_target, reason, is_active, created_at, updated_at, version
    ) VALUES (?, ?, ?, ?, ?, ?, ?, 1, ?, ?, 1);`,
    [
      id,
      params.userId,
      params.habit.id,
      params.habit.targetValue,
      mvh.title,
      mvh.target,
      params.reason,
      ts,
      ts,
    ],
  );

  const row = await db.getFirstAsync<any>(
    'SELECT * FROM recovery_plans WHERE id = ?;',
    [id],
  );
  return mapRecoveryPlan(row);
}

export async function completeRecoveryStep(params: {
  planId: string;
  habitId: string;
  userId: string;
}): Promise<void> {
  const db = await getDatabase();
  const today = toLocalDateKey();
  const ts = nowIso();

  await db.withTransactionAsync(async () => {
    const eventKey = buildIdempotencyKey('rebloom_complete', params.planId, today);
    const existing = await db.getFirstAsync<any>(
      'SELECT id FROM habit_events WHERE idempotency_key = ?;',
      [eventKey],
    );
    if (!existing) {
      await db.runAsync(
        `INSERT INTO habit_events (id, idempotency_key, habit_id, user_id, event_date, event_type, value, note, device_id, created_at)
         VALUES (?, ?, ?, ?, ?, 'partial', 1, 'ReBloom minimum viable step', 'local', ?);`,
        [generateId('hev'), eventKey, params.habitId, params.userId, today, ts],
      );
    }

    const seedKey = buildIdempotencyKey('seed_rebloom', params.planId, today);
    const existingSeed = await db.getFirstAsync<any>(
      'SELECT id FROM bloom_seed_transactions WHERE idempotency_key = ?;',
      [seedKey],
    );
    if (!existingSeed) {
      await db.runAsync(
        `INSERT INTO bloom_seed_transactions (id, idempotency_key, user_id, amount, reason, reference_id, created_at)
         VALUES (?, ?, ?, 12, 'ReBloom fresh start', ?, ?);`,
        [generateId('seed'), seedKey, params.userId, params.planId, ts],
      );
    }
  });
}

export async function deactivateRecoveryPlan(planId: string): Promise<void> {
  const db = await getDatabase();
  await db.runAsync(
    'UPDATE recovery_plans SET is_active = 0, updated_at = ?, version = version + 1 WHERE id = ?;',
    [nowIso(), planId],
  );
}
