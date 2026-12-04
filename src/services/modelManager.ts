import { getDatabase } from '@/database/client';
import { nowIso } from '@/utilities/date';
import { generateId } from '@/utilities/id';

export interface LocalModelCatalogEntry {
  modelId: string;
  family: 'gemini_nano' | 'gemma' | 'deterministic';
  displayName: string;
  platform: 'android' | 'cross_platform' | 'all';
  sizeMb: number;
  minRamGb: number;
  licenseName: string;
  version: string;
}

export interface LocalAIPreferences {
  preferredEngine: 'auto' | 'gemini_nano' | 'gemma' | 'deterministic';
  localAiEnabled: boolean;
  wifiOnlyDownloads: boolean;
  maxContextTokens: number;
}

export async function listLocalModels(): Promise<LocalModelCatalogEntry[]> {
  const db = await getDatabase();
  const rows = await db.getAllAsync<any>(
    'SELECT * FROM local_model_metadata ORDER BY size_mb ASC;',
  );
  return rows.map((r) => ({
    modelId: r.model_id,
    family: r.family,
    displayName: r.display_name,
    platform: r.platform,
    sizeMb: r.size_mb,
    minRamGb: r.min_ram_gb,
    licenseName: r.license_name,
    version: r.version,
  }));
}

export async function getLocalAIPreferences(
  userId: string,
): Promise<LocalAIPreferences> {
  const db = await getDatabase();
  const row = await db.getFirstAsync<any>(
    'SELECT * FROM local_ai_preferences WHERE user_id = ?;',
    [userId],
  );
  if (!row) {
    const ts = nowIso();
    await db.runAsync(
      `INSERT OR IGNORE INTO local_ai_preferences (id, user_id, preferred_engine, local_ai_enabled, wifi_only_downloads, max_context_tokens, updated_at)
       VALUES (?, ?, 'auto', 1, 1, 1024, ?);`,
      [generateId('laip'), userId, ts],
    );
    return {
      preferredEngine: 'auto',
      localAiEnabled: true,
      wifiOnlyDownloads: true,
      maxContextTokens: 1024,
    };
  }
  return {
    preferredEngine: row.preferred_engine,
    localAiEnabled: Boolean(row.local_ai_enabled),
    wifiOnlyDownloads: Boolean(row.wifi_only_downloads),
    maxContextTokens: row.max_context_tokens,
  };
}

export async function updateLocalAIPreferences(
  userId: string,
  patch: Partial<LocalAIPreferences>,
): Promise<void> {
  const db = await getDatabase();
  const curr = await getLocalAIPreferences(userId);
  const next = { ...curr, ...patch };
  await db.runAsync(
    `UPDATE local_ai_preferences
     SET preferred_engine = ?, local_ai_enabled = ?, wifi_only_downloads = ?, max_context_tokens = ?, updated_at = ?
     WHERE user_id = ?;`,
    [
      next.preferredEngine,
      next.localAiEnabled ? 1 : 0,
      next.wifiOnlyDownloads ? 1 : 0,
      next.maxContextTokens,
      nowIso(),
      userId,
    ],
  );
}
