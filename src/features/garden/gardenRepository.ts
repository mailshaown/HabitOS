import { getDatabase } from '@/database/client';
import {
  GardenEnvironment,
  GardenObject,
  PlantProgression,
} from '@/types/domain';
import { nowIso } from '@/utilities/date';

export async function getGardenState(userId: string): Promise<{
  environment: GardenEnvironment | null;
  plants: PlantProgression[];
  objects: GardenObject[];
}> {
  const db = await getDatabase();

  const envRow = await db.getFirstAsync<any>(
    'SELECT * FROM garden_environments WHERE user_id = ? AND deleted_at IS NULL;',
    [userId],
  );
  const plantRows = await db.getAllAsync<any>(
    'SELECT * FROM plant_progression WHERE user_id = ? AND deleted_at IS NULL ORDER BY created_at ASC;',
    [userId],
  );
  const objRows = await db.getAllAsync<any>(
    'SELECT * FROM garden_objects WHERE user_id = ? AND deleted_at IS NULL ORDER BY created_at ASC;',
    [userId],
  );

  return {
    environment: envRow
      ? {
          id: envRow.id,
          userId: envRow.user_id,
          themeKey: envRow.theme_key,
          seasonalMode: envRow.seasonal_mode,
          createdAt: envRow.created_at,
          updatedAt: envRow.updated_at,
          deletedAt: envRow.deleted_at,
          version: envRow.version,
        }
      : null,
    plants: plantRows.map((p) => ({
      id: p.id,
      userId: p.user_id,
      goalId: p.goal_id,
      species: p.species,
      nickname: p.nickname,
      growthStage: p.growth_stage,
      totalGrowthPoints: p.total_growth_points,
      createdAt: p.created_at,
      updatedAt: p.updated_at,
      deletedAt: p.deleted_at,
      version: p.version,
    })),
    objects: objRows.map((o) => ({
      id: o.id,
      userId: o.user_id,
      objectKey: o.object_key,
      title: o.title,
      category: o.category,
      positionX: o.position_x,
      positionY: o.position_y,
      isPlaced: Boolean(o.is_placed),
      createdAt: o.created_at,
      updatedAt: o.updated_at,
      deletedAt: o.deleted_at,
      version: o.version,
    })),
  };
}

export async function updateGardenTheme(
  userId: string,
  themeKey: GardenEnvironment['themeKey'],
): Promise<void> {
  const db = await getDatabase();
  await db.runAsync(
    'UPDATE garden_environments SET theme_key = ?, updated_at = ?, version = version + 1 WHERE user_id = ?;',
    [themeKey, nowIso(), userId],
  );
}
