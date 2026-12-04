import { getDatabase } from '@/database/client';
import { Routine, RoutineEvent, RoutineKind, RoutineStep } from '@/types/domain';
import { nowIso, toLocalDateKey } from '@/utilities/date';
import { buildIdempotencyKey, generateId } from '@/utilities/id';

export interface RoutineWithSteps {
  routine: Routine;
  steps: RoutineStep[];
}

function mapRoutine(r: any): Routine {
  return {
    id: r.id,
    userId: r.user_id,
    title: r.title,
    kind: r.kind,
    estimatedMinutes: r.estimated_minutes,
    scheduledTime: r.scheduled_time,
    isActive: Boolean(r.is_active),
    createdAt: r.created_at,
    updatedAt: r.updated_at,
    deletedAt: r.deleted_at,
    version: r.version,
  };
}

function mapStep(r: any): RoutineStep {
  return {
    id: r.id,
    routineId: r.routine_id,
    habitId: r.habit_id,
    title: r.title,
    estimatedMinutes: r.estimated_minutes,
    stepOrder: r.step_order,
    createdAt: r.created_at,
    updatedAt: r.updated_at,
    deletedAt: r.deleted_at,
    version: r.version,
  };
}

export async function listRoutinesWithSteps(
  userId: string,
): Promise<RoutineWithSteps[]> {
  const db = await getDatabase();
  const routines = await db.getAllAsync<any>(
    'SELECT * FROM routines WHERE user_id = ? AND deleted_at IS NULL AND is_active = 1 ORDER BY created_at ASC;',
    [userId],
  );
  const result: RoutineWithSteps[] = [];
  for (const r of routines) {
    const steps = await db.getAllAsync<any>(
      'SELECT * FROM routine_steps WHERE routine_id = ? AND deleted_at IS NULL ORDER BY step_order ASC;',
      [r.id],
    );
    result.push({
      routine: mapRoutine(r),
      steps: steps.map(mapStep),
    });
  }
  return result;
}

export async function createRoutineWithSteps(input: {
  userId: string;
  title: string;
  kind: RoutineKind;
  scheduledTime?: string | null;
  steps: { title: string; estimatedMinutes: number; habitId?: string | null }[];
}): Promise<RoutineWithSteps> {
  const db = await getDatabase();
  const routineId = generateId('rtn');
  const ts = nowIso();
  const totalMinutes = input.steps.reduce(
    (sum, s) => sum + Math.max(1, s.estimatedMinutes),
    0,
  );

  await db.withTransactionAsync(async () => {
    await db.runAsync(
      `INSERT INTO routines (id, user_id, title, kind, estimated_minutes, scheduled_time, is_active, created_at, updated_at, version)
       VALUES (?, ?, ?, ?, ?, ?, 1, ?, ?, 1);`,
      [
        routineId,
        input.userId,
        input.title.trim(),
        input.kind,
        totalMinutes,
        input.scheduledTime ?? null,
        ts,
        ts,
      ],
    );

    for (let i = 0; i < input.steps.length; i++) {
      const step = input.steps[i];
      await db.runAsync(
        `INSERT INTO routine_steps (id, routine_id, habit_id, title, estimated_minutes, step_order, created_at, updated_at, version)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, 1);`,
        [
          generateId('rst'),
          routineId,
          step.habitId ?? null,
          step.title.trim(),
          Math.max(1, step.estimatedMinutes),
          i,
          ts,
          ts,
        ],
      );
    }
  });

  const all = await listRoutinesWithSteps(input.userId);
  return all.find((x) => x.routine.id === routineId)!;
}

export async function recordRoutineCompletion(params: {
  routineId: string;
  userId: string;
  completedStepIds: string[];
  totalSteps: number;
  eventDate?: string;
}): Promise<RoutineEvent> {
  const db = await getDatabase();
  const eventDate = params.eventDate ?? toLocalDateKey();
  const ts = nowIso();
  const id = generateId('rev');
  const isFull = params.completedStepIds.length >= params.totalSteps && params.totalSteps > 0;
  const idempotencyKey = buildIdempotencyKey(
    'routine_event',
    params.routineId,
    `${eventDate}:${params.completedStepIds.length}`,
  );

  const existing = await db.getFirstAsync<any>(
    'SELECT * FROM routine_events WHERE idempotency_key = ?;',
    [idempotencyKey],
  );
  if (existing) {
    return {
      id: existing.id,
      idempotencyKey: existing.idempotency_key,
      routineId: existing.routine_id,
      userId: existing.user_id,
      eventDate: existing.event_date,
      completedStepIds: JSON.parse(existing.completed_step_ids_json),
      isFullCompletion: Boolean(existing.is_full_completion),
      createdAt: existing.created_at,
    };
  }

  await db.withTransactionAsync(async () => {
    await db.runAsync(
      `INSERT INTO routine_events (id, idempotency_key, routine_id, user_id, event_date, completed_step_ids_json, is_full_completion, created_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?);`,
      [
        id,
        idempotencyKey,
        params.routineId,
        params.userId,
        eventDate,
        JSON.stringify(params.completedStepIds),
        isFull ? 1 : 0,
        ts,
      ],
    );

    if (isFull) {
      const seedKey = buildIdempotencyKey(
        'seed_routine',
        params.routineId,
        eventDate,
      );
      const existingSeed = await db.getFirstAsync<any>(
        'SELECT id FROM bloom_seed_transactions WHERE idempotency_key = ?;',
        [seedKey],
      );
      if (!existingSeed) {
        await db.runAsync(
          `INSERT INTO bloom_seed_transactions (id, idempotency_key, user_id, amount, reason, reference_id, created_at)
           VALUES (?, ?, ?, 15, ?, ?, ?);`,
          [
            generateId('seed'),
            seedKey,
            params.userId,
            `Completed Bloom Loop (${eventDate})`,
            params.routineId,
            ts,
          ],
        );
      }
    }
  });

  return {
    id,
    idempotencyKey,
    routineId: params.routineId,
    userId: params.userId,
    eventDate,
    completedStepIds: params.completedStepIds,
    isFullCompletion: isFull,
    createdAt: ts,
  };
}
