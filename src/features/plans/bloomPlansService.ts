import { getDatabase } from '@/database/client';
import { BloomPlan, BloomPlanMilestone } from '@/types/ai';
import { addDays, nowIso, toLocalDateKey } from '@/utilities/date';
import { generateId } from '@/utilities/id';

export interface BloomPlanWithMilestones {
  plan: BloomPlan;
  milestones: BloomPlanMilestone[];
}

function mapPlan(r: any): BloomPlan {
  return {
    id: r.id,
    userId: r.user_id,
    title: r.title,
    objective: r.objective,
    startDate: r.start_date,
    targetDate: r.target_date,
    estimatedDailyMinutes: r.estimated_daily_minutes,
    status: r.status,
    reviewFrequency: r.review_frequency,
    createdAt: r.created_at,
    updatedAt: r.updated_at,
  };
}

export async function listBloomPlans(
  userId: string,
): Promise<BloomPlanWithMilestones[]> {
  const db = await getDatabase();
  const plans = await db.getAllAsync<any>(
    'SELECT * FROM bloom_plans WHERE user_id = ? ORDER BY created_at DESC;',
    [userId],
  );
  const result: BloomPlanWithMilestones[] = [];
  for (const p of plans) {
    const milestones = await db.getAllAsync<any>(
      'SELECT * FROM bloom_plan_milestones WHERE plan_id = ? ORDER BY target_week ASC;',
      [p.id],
    );
    result.push({
      plan: mapPlan(p),
      milestones: milestones.map((m) => ({
        id: m.id,
        planId: m.plan_id,
        userId: m.user_id,
        title: m.title,
        targetWeek: m.target_week,
        isCompleted: Boolean(m.is_completed),
        completedAt: m.completed_at,
      })),
    });
  }
  return result;
}

export async function createBloomPlan(params: {
  userId: string;
  title: string;
  objective: string;
  durationDays: number;
  estimatedDailyMinutes: number;
  milestones: { title: string; targetWeek: number }[];
}): Promise<BloomPlanWithMilestones> {
  const db = await getDatabase();
  const planId = generateId('bpl');
  const startDate = toLocalDateKey();
  const targetDate = addDays(startDate, Math.max(7, params.durationDays));
  const ts = nowIso();

  await db.withTransactionAsync(async () => {
    await db.runAsync(
      `INSERT INTO bloom_plans (
        id, user_id, title, objective, start_date, target_date,
        estimated_daily_minutes, status, review_frequency, created_at, updated_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, 'active', 'weekly', ?, ?);`,
      [
        planId,
        params.userId,
        params.title.trim(),
        params.objective.trim(),
        startDate,
        targetDate,
        params.estimatedDailyMinutes,
        ts,
        ts,
      ],
    );

    for (const m of params.milestones) {
      await db.runAsync(
        `INSERT INTO bloom_plan_milestones (id, plan_id, user_id, title, target_week, is_completed, completed_at)
         VALUES (?, ?, ?, ?, ?, 0, NULL);`,
        [generateId('bpm'), planId, params.userId, m.title.trim(), m.targetWeek],
      );
    }
  });

  const all = await listBloomPlans(params.userId);
  return all.find((x) => x.plan.id === planId)!;
}

export async function updateBloomPlanStatus(
  planId: string,
  status: BloomPlan['status'],
): Promise<void> {
  const db = await getDatabase();
  await db.runAsync(
    'UPDATE bloom_plans SET status = ?, updated_at = ? WHERE id = ?;',
    [status, nowIso(), planId],
  );
}

export async function toggleBloomPlanMilestone(
  milestoneId: string,
  isCompleted: boolean,
): Promise<void> {
  const db = await getDatabase();
  await db.runAsync(
    'UPDATE bloom_plan_milestones SET is_completed = ?, completed_at = ? WHERE id = ?;',
    [isCompleted ? 1 : 0, isCompleted ? nowIso() : null, milestoneId],
  );
}
