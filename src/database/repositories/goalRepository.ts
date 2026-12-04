import { getDatabase } from '@/database/client';
import { Goal, GoalHorizon, GoalMilestone, HabitCategory } from '@/types/domain';
import { nowIso } from '@/utilities/date';
import { generateId } from '@/utilities/id';

function mapGoal(r: any): Goal {
  return {
    id: r.id,
    userId: r.user_id,
    title: r.title,
    description: r.description,
    horizon: r.horizon,
    category: r.category,
    targetValue: r.target_value,
    currentValue: r.current_value,
    unit: r.unit,
    targetDate: r.target_date,
    plantSpecies: r.plant_species,
    isCompleted: Boolean(r.is_completed),
    createdAt: r.created_at,
    updatedAt: r.updated_at,
    deletedAt: r.deleted_at,
    version: r.version,
  };
}

function mapMilestone(r: any): GoalMilestone {
  return {
    id: r.id,
    goalId: r.goal_id,
    userId: r.user_id,
    title: r.title,
    targetValue: r.target_value,
    isCompleted: Boolean(r.is_completed),
    completedAt: r.completed_at,
    createdAt: r.created_at,
    updatedAt: r.updated_at,
    deletedAt: r.deleted_at,
    version: r.version,
  };
}

export async function listGoals(userId: string): Promise<Goal[]> {
  const db = await getDatabase();
  const rows = await db.getAllAsync<any>(
    `SELECT * FROM goals WHERE user_id = ? AND deleted_at IS NULL ORDER BY is_completed ASC, created_at DESC;`,
    [userId],
  );
  return rows.map(mapGoal);
}

export async function createGoal(input: {
  userId: string;
  title: string;
  description?: string | null;
  horizon?: GoalHorizon;
  category?: HabitCategory;
  targetValue?: number;
  unit?: string;
  targetDate?: string | null;
  plantSpecies?: string | null;
}): Promise<Goal> {
  const db = await getDatabase();
  const id = generateId('gol');
  const ts = nowIso();
  const plantSpecies = input.plantSpecies ?? 'lavender';

  await db.withTransactionAsync(async () => {
    await db.runAsync(
      `INSERT INTO goals (id, user_id, title, description, horizon, category, target_value, current_value, unit, target_date, plant_species, is_completed, created_at, updated_at, version)
       VALUES (?, ?, ?, ?, ?, ?, ?, 0, ?, ?, ?, 0, ?, ?, 1);`,
      [
        id,
        input.userId,
        input.title.trim(),
        input.description ?? null,
        input.horizon ?? 'monthly',
        input.category ?? 'personal_development',
        input.targetValue ?? 10,
        input.unit ?? 'sessions',
        input.targetDate ?? null,
        plantSpecies,
        ts,
        ts,
      ],
    );

    await db.runAsync(
      `INSERT INTO plant_progression (id, user_id, goal_id, species, nickname, growth_stage, total_growth_points, created_at, updated_at, version)
       VALUES (?, ?, ?, ?, ?, 1, 0, ?, ?, 1);`,
      [
        generateId('plt'),
        input.userId,
        id,
        plantSpecies,
        input.title.trim(),
        ts,
        ts,
      ],
    );
  });

  const row = await db.getFirstAsync<any>('SELECT * FROM goals WHERE id = ?;', [
    id,
  ]);
  return mapGoal(row);
}

export async function incrementGoalProgress(
  goalId: string,
  delta: number,
): Promise<void> {
  const db = await getDatabase();
  const ts = nowIso();
  const goal = await db.getFirstAsync<any>(
    'SELECT * FROM goals WHERE id = ?;',
    [goalId],
  );
  if (!goal) return;

  const nextValue = Math.max(0, goal.current_value + delta);
  const completed = nextValue >= goal.target_value ? 1 : 0;

  await db.withTransactionAsync(async () => {
    await db.runAsync(
      `UPDATE goals SET current_value = ?, is_completed = ?, updated_at = ?, version = version + 1 WHERE id = ?;`,
      [nextValue, completed, ts, goalId],
    );

    // Non-punitive plant progression: only grows forward!
    if (delta > 0) {
      const plant = await db.getFirstAsync<any>(
        'SELECT * FROM plant_progression WHERE goal_id = ? AND deleted_at IS NULL;',
        [goalId],
      );
      if (plant) {
        const nextPoints = plant.total_growth_points + Math.round(delta * 10);
        const nextStage = Math.min(5, 1 + Math.floor(nextPoints / 30));
        await db.runAsync(
          `UPDATE plant_progression SET total_growth_points = ?, growth_stage = ?, updated_at = ?, version = version + 1 WHERE id = ?;`,
          [nextPoints, Math.max(plant.growth_stage, nextStage), ts, plant.id],
        );
      }
    }
  });
}

export async function listMilestonesForGoal(
  goalId: string,
): Promise<GoalMilestone[]> {
  const db = await getDatabase();
  const rows = await db.getAllAsync<any>(
    'SELECT * FROM goal_milestones WHERE goal_id = ? AND deleted_at IS NULL ORDER BY target_value ASC;',
    [goalId],
  );
  return rows.map(mapMilestone);
}

export async function createMilestone(input: {
  goalId: string;
  userId: string;
  title: string;
  targetValue: number;
}): Promise<GoalMilestone> {
  const db = await getDatabase();
  const id = generateId('mls');
  const ts = nowIso();
  await db.runAsync(
    `INSERT INTO goal_milestones (id, goal_id, user_id, title, target_value, is_completed, created_at, updated_at, version)
     VALUES (?, ?, ?, ?, ?, 0, ?, ?, 1);`,
    [id, input.goalId, input.userId, input.title.trim(), input.targetValue, ts, ts],
  );
  const row = await db.getFirstAsync<any>(
    'SELECT * FROM goal_milestones WHERE id = ?;',
    [id],
  );
  return mapMilestone(row);
}
