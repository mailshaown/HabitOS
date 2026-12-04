import { getDatabase } from '@/database/client';
import { FocusActivity, FocusSession } from '@/types/domain';
import { nowIso, toLocalDateKey } from '@/utilities/date';
import { buildIdempotencyKey, generateId } from '@/utilities/id';

function mapFocusSession(r: any): FocusSession {
  return {
    id: r.id,
    userId: r.user_id,
    habitId: r.habit_id,
    activity: r.activity,
    plannedMinutes: r.planned_minutes,
    actualMinutes: r.actual_minutes,
    startedAt: r.started_at,
    endedAt: r.ended_at,
    status: r.status,
    distractionsCount: r.distractions_count,
    note: r.note,
    createdAt: r.created_at,
    updatedAt: r.updated_at,
    deletedAt: r.deleted_at,
    version: r.version,
  };
}

export async function listFocusSessions(
  userId: string,
): Promise<FocusSession[]> {
  const db = await getDatabase();
  const rows = await db.getAllAsync<any>(
    'SELECT * FROM focus_sessions WHERE user_id = ? AND deleted_at IS NULL ORDER BY started_at DESC LIMIT 50;',
    [userId],
  );
  return rows.map(mapFocusSession);
}

export async function startFocusSessionRecord(params: {
  userId: string;
  activity: FocusActivity;
  plannedMinutes: number;
  habitId?: string | null;
}): Promise<FocusSession> {
  const db = await getDatabase();
  const id = generateId('fcs');
  const ts = nowIso();

  await db.runAsync(
    `INSERT INTO focus_sessions (
      id, user_id, habit_id, activity, planned_minutes, actual_minutes,
      started_at, ended_at, status, distractions_count, note, created_at, updated_at, version
    ) VALUES (?, ?, ?, ?, ?, 0, ?, NULL, 'running', 0, NULL, ?, ?, 1);`,
    [
      id,
      params.userId,
      params.habitId ?? null,
      params.activity,
      params.plannedMinutes,
      ts,
      ts,
      ts,
    ],
  );

  const row = await db.getFirstAsync<any>(
    'SELECT * FROM focus_sessions WHERE id = ?;',
    [id],
  );
  return mapFocusSession(row);
}

export async function completeFocusSessionRecord(params: {
  sessionId: string;
  userId: string;
  actualMinutes: number;
  status: 'completed' | 'interrupted';
  distractionsCount?: number;
  note?: string | null;
}): Promise<void> {
  const db = await getDatabase();
  const ts = nowIso();

  await db.withTransactionAsync(async () => {
    await db.runAsync(
      `UPDATE focus_sessions
       SET actual_minutes = ?, ended_at = ?, status = ?, distractions_count = ?, note = ?, updated_at = ?, version = version + 1
       WHERE id = ?;`,
      [
        params.actualMinutes,
        ts,
        params.status,
        params.distractionsCount ?? 0,
        params.note ?? null,
        ts,
        params.sessionId,
      ],
    );

    if (params.status === 'completed' && params.actualMinutes >= 5) {
      const seedKey = buildIdempotencyKey(
        'seed_focus',
        params.sessionId,
        toLocalDateKey(),
      );
      const existing = await db.getFirstAsync<any>(
        'SELECT id FROM bloom_seed_transactions WHERE idempotency_key = ?;',
        [seedKey],
      );
      if (!existing) {
        await db.runAsync(
          `INSERT INTO bloom_seed_transactions (id, idempotency_key, user_id, amount, reason, reference_id, created_at)
           VALUES (?, ?, ?, 15, ?, ?, ?);`,
          [
            generateId('seed'),
            seedKey,
            params.userId,
            `Focus Bloom (${params.actualMinutes}m)`,
            params.sessionId,
            ts,
          ],
        );
      }
    }
  });
}

export async function logWaterIntake(
  userId: string,
  amountMl: number = 250,
): Promise<number> {
  const db = await getDatabase();
  const today = toLocalDateKey();
  const ts = nowIso();
  const id = generateId('wat');
  await db.runAsync(
    `INSERT INTO water_logs (id, idempotency_key, user_id, log_date, amount_ml, created_at)
     VALUES (?, ?, ?, ?, ?, ?);`,
    [id, `${id}:${today}`, userId, today, amountMl, ts],
  );
  return getTodayWaterMl(userId);
}

export async function getTodayWaterMl(userId: string): Promise<number> {
  const db = await getDatabase();
  const row = await db.getFirstAsync<{ total: number | null }>(
    'SELECT COALESCE(SUM(amount_ml), 0) AS total FROM water_logs WHERE user_id = ? AND log_date = ?;',
    [userId, toLocalDateKey()],
  );
  return row?.total ?? 0;
}
