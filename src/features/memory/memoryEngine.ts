import { getDatabase } from '@/database/client';
import {
  BehavioralInsight,
  MemoryCategory,
  MemoryConfirmationStatus,
  PersonalMemory,
  UserConsents,
} from '@/types/domain';
import { addDays, nowIso, toLocalDateKey } from '@/utilities/date';
import { generateId } from '@/utilities/id';

function mapMemory(r: any): PersonalMemory {
  return {
    id: r.id,
    userId: r.user_id,
    category: r.category,
    title: r.title,
    summary: r.summary,
    structuredContent: JSON.parse(r.structured_content_json || '{}'),
    confidenceScore: r.confidence_score,
    sensitivity: r.sensitivity,
    confirmationStatus: r.confirmation_status,
    retentionPolicy: r.retention_policy,
    createdAt: r.created_at,
    updatedAt: r.updated_at,
    deletedAt: r.deleted_at,
    version: r.version,
  };
}

function mapInsight(r: any): BehavioralInsight {
  return {
    id: r.id,
    userId: r.user_id,
    insightKey: r.insight_key,
    title: r.title,
    explanation: r.explanation,
    evidenceCount: r.evidence_count,
    confidenceScore: r.confidence_score,
    confirmationStatus: r.confirmation_status,
    createdAt: r.created_at,
    updatedAt: r.updated_at,
    deletedAt: r.deleted_at,
    version: r.version,
  };
}

export async function listMemories(userId: string): Promise<PersonalMemory[]> {
  const db = await getDatabase();
  const rows = await db.getAllAsync<any>(
    `SELECT * FROM personal_memories
     WHERE user_id = ? AND deleted_at IS NULL
     ORDER BY updated_at DESC;`,
    [userId],
  );
  return rows.map(mapMemory);
}

export async function listBehavioralInsights(
  userId: string,
): Promise<BehavioralInsight[]> {
  const db = await getDatabase();
  const rows = await db.getAllAsync<any>(
    `SELECT * FROM behavioral_insights
     WHERE user_id = ? AND deleted_at IS NULL AND confirmation_status != 'rejected'
     ORDER BY confidence_score DESC, updated_at DESC;`,
    [userId],
  );
  return rows.map(mapInsight);
}

export async function recordMemory(params: {
  userId: string;
  category: MemoryCategory;
  title: string;
  summary: string;
  structuredContent?: Record<string, unknown>;
  confidenceScore?: number;
  sensitivity?: 'standard' | 'private' | 'sensitive';
  confirmationStatus?: MemoryConfirmationStatus;
  sourceRefs?: { sourceTable: string; sourceRecordId: string }[];
}): Promise<PersonalMemory> {
  const db = await getDatabase();
  const id = generateId('mem');
  const ts = nowIso();

  await db.withTransactionAsync(async () => {
    await db.runAsync(
      `INSERT INTO personal_memories (
        id, user_id, category, title, summary, structured_content_json,
        confidence_score, sensitivity, confirmation_status, retention_policy,
        created_at, updated_at, version
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 'user_controlled', ?, ?, 1);`,
      [
        id,
        params.userId,
        params.category,
        params.title,
        params.summary,
        JSON.stringify(params.structuredContent ?? {}),
        params.confidenceScore ?? 0.8,
        params.sensitivity ?? 'standard',
        params.confirmationStatus ?? 'observed',
        ts,
        ts,
      ],
    );

    for (const ref of params.sourceRefs ?? []) {
      await db.runAsync(
        `INSERT INTO memory_source_references (id, memory_id, source_table, source_record_id, created_at)
         VALUES (?, ?, ?, ?, ?);`,
        [generateId('mref'), id, ref.sourceTable, ref.sourceRecordId, ts],
      );
    }
  });

  const row = await db.getFirstAsync<any>(
    'SELECT * FROM personal_memories WHERE id = ?;',
    [id],
  );
  return mapMemory(row);
}

export async function updateMemoryStatus(
  memoryId: string,
  status: MemoryConfirmationStatus,
  updatedSummary?: string,
): Promise<void> {
  const db = await getDatabase();
  const ts = nowIso();
  if (updatedSummary !== undefined) {
    await db.runAsync(
      `UPDATE personal_memories
       SET confirmation_status = ?, summary = ?, updated_at = ?, version = version + 1
       WHERE id = ?;`,
      [status, updatedSummary, ts, memoryId],
    );
  } else {
    await db.runAsync(
      `UPDATE personal_memories
       SET confirmation_status = ?, updated_at = ?, version = version + 1
       WHERE id = ?;`,
      [status, ts, memoryId],
    );
  }
}

export async function deleteMemory(memoryId: string): Promise<void> {
  const db = await getDatabase();
  const ts = nowIso();
  await db.withTransactionAsync(async () => {
    await db.runAsync(
      'UPDATE personal_memories SET deleted_at = ?, updated_at = ? WHERE id = ?;',
      [ts, ts, memoryId],
    );
    await db.runAsync(
      'DELETE FROM memory_source_references WHERE memory_id = ?;',
      [memoryId],
    );
  });
}

export async function resetLearnedPersonalization(userId: string): Promise<void> {
  const db = await getDatabase();
  const ts = nowIso();
  await db.withTransactionAsync(async () => {
    await db.runAsync(
      `UPDATE personal_memories
       SET deleted_at = ?, updated_at = ?
       WHERE user_id = ? AND category IN ('behavioral', 'adaptive', 'reflection');`,
      [ts, ts, userId],
    );
    await db.runAsync(
      'UPDATE behavioral_insights SET deleted_at = ?, updated_at = ? WHERE user_id = ?;',
      [ts, ts, userId],
    );
    await db.runAsync(
      'UPDATE coaching_recommendations SET deleted_at = ?, updated_at = ? WHERE user_id = ?;',
      [ts, ts, userId],
    );
  });
}

/**
 * Evaluates recorded habit events and derives transparent, evidence-backed
 * behavioral insights. Requires >= 5 events before generating pattern insights.
 */
export async function processBloomMemoryPipeline(
  userId: string,
  consents: UserConsents,
): Promise<BehavioralInsight[]> {
  if (!consents.memoryEnabled || !consents.behavioralMemoryEnabled) {
    return [];
  }

  const db = await getDatabase();
  const today = toLocalDateKey();
  const thirtyDaysAgo = addDays(today, -30);

  const events = await db.getAllAsync<{
    id: string;
    habit_id: string;
    event_date: string;
    event_type: string;
    created_at: string;
  }>(
    `SELECT id, habit_id, event_date, event_type, created_at
     FROM habit_events
     WHERE user_id = ? AND event_date >= ? AND event_type IN ('completed', 'partial')
     ORDER BY created_at DESC;`,
    [userId, thirtyDaysAgo],
  );

  // Cold-start safeguard: require at least 5 real completion events
  if (events.length < 5) {
    return listBehavioralInsights(userId);
  }

  // Analyze time-of-day consistency
  let morningCount = 0;
  let afternoonCount = 0;
  let eveningCount = 0;

  for (const ev of events) {
    const hour = new Date(ev.created_at).getHours();
    if (hour >= 5 && hour < 12) morningCount++;
    else if (hour >= 12 && hour < 17) afternoonCount++;
    else eveningCount++;
  }

  const total = events.length;
  const bestBucket =
    morningCount >= afternoonCount && morningCount >= eveningCount
      ? { label: 'morning', count: morningCount }
      : afternoonCount >= eveningCount
        ? { label: 'afternoon', count: afternoonCount }
        : { label: 'evening', count: eveningCount };

  const ratio = bestBucket.count / total;
  const ts = nowIso();

  if (ratio >= 0.45 && consents.adaptiveMemoryEnabled) {
    const insightKey = `best_time_${bestBucket.label}`;
    const existing = await db.getFirstAsync<any>(
      `SELECT * FROM behavioral_insights WHERE user_id = ? AND insight_key = ? AND deleted_at IS NULL;`,
      [userId, insightKey],
    );

    const explanation = `You completed ${bestBucket.count} of your last ${total} Daily Blooms during the ${bestBucket.label}.`;
    const confidence = Math.min(0.95, Number((0.5 + ratio * 0.45).toFixed(2)));

    if (existing) {
      await db.runAsync(
        `UPDATE behavioral_insights
         SET explanation = ?, evidence_count = ?, confidence_score = ?, updated_at = ?, version = version + 1
         WHERE id = ?;`,
        [explanation, total, confidence, ts, existing.id],
      );
    } else {
      await db.runAsync(
        `INSERT INTO behavioral_insights (
          id, user_id, insight_key, title, explanation, evidence_count,
          confidence_score, confirmation_status, created_at, updated_at, version
        ) VALUES (?, ?, ?, ?, ?, ?, ?, 'inferred', ?, ?, 1);`,
        [
          generateId('ins'),
          userId,
          insightKey,
          `Most consistent in the ${bestBucket.label}`,
          explanation,
          total,
          confidence,
          ts,
          ts,
        ],
      );
    }
  }

  return listBehavioralInsights(userId);
}
