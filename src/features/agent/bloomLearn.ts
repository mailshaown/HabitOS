import { getDatabase } from '@/database/client';
import { LearningPreference } from '@/types/ai';
import { nowIso } from '@/utilities/date';
import { generateId } from '@/utilities/id';

export async function recordRecommendationFeedback(params: {
  userId: string;
  recommendationKey: string;
  decision: 'accepted' | 'modified' | 'rejected';
  context?: Record<string, unknown>;
}): Promise<void> {
  const db = await getDatabase();
  await db.runAsync(
    `INSERT INTO recommendation_feedback (id, user_id, recommendation_key, decision, context_json, created_at)
     VALUES (?, ?, ?, ?, ?, ?);`,
    [
      generateId('rfb'),
      params.userId,
      params.recommendationKey,
      params.decision,
      JSON.stringify(params.context ?? {}),
      nowIso(),
    ],
  );
}

export async function upsertLearningPreference(params: {
  userId: string;
  preferenceKey: string;
  preferredValue: string;
  rejectedValue?: string;
  confidence?: number;
}): Promise<LearningPreference> {
  const db = await getDatabase();
  const ts = nowIso();
  const existing = await db.getFirstAsync<any>(
    'SELECT * FROM learning_preferences WHERE user_id = ? AND preference_key = ?;',
    [params.userId, params.preferenceKey],
  );

  if (existing) {
    const rejected: string[] = JSON.parse(existing.rejected_values_json || '[]');
    if (params.rejectedValue && !rejected.includes(params.rejectedValue)) {
      rejected.push(params.rejectedValue);
    }
    const nextConfidence = params.confidence ?? Math.min(0.98, existing.confidence + 0.1);
    await db.runAsync(
      `UPDATE learning_preferences
       SET preferred_value = ?, rejected_values_json = ?, confidence = ?, updated_at = ?
       WHERE id = ?;`,
      [
        params.preferredValue,
        JSON.stringify(rejected),
        nextConfidence,
        ts,
        existing.id,
      ],
    );
    return {
      id: existing.id,
      userId: params.userId,
      preferenceKey: params.preferenceKey,
      preferredValue: params.preferredValue,
      rejectedValues: rejected,
      confidence: nextConfidence,
      updatedAt: ts,
    };
  }

  const id = generateId('lrn');
  const rejected = params.rejectedValue ? [params.rejectedValue] : [];
  const confidence = params.confidence ?? 0.85;

  await db.runAsync(
    `INSERT INTO learning_preferences (id, user_id, preference_key, preferred_value, rejected_values_json, confidence, updated_at)
     VALUES (?, ?, ?, ?, ?, ?, ?);`,
    [
      id,
      params.userId,
      params.preferenceKey,
      params.preferredValue,
      JSON.stringify(rejected),
      confidence,
      ts,
    ],
  );

  return {
    id,
    userId: params.userId,
    preferenceKey: params.preferenceKey,
    preferredValue: params.preferredValue,
    rejectedValues: rejected,
    confidence,
    updatedAt: ts,
  };
}

export async function listLearningPreferences(
  userId: string,
): Promise<LearningPreference[]> {
  const db = await getDatabase();
  const rows = await db.getAllAsync<any>(
    'SELECT * FROM learning_preferences WHERE user_id = ? ORDER BY updated_at DESC;',
    [userId],
  );
  return rows.map((r) => ({
    id: r.id,
    userId: r.user_id,
    preferenceKey: r.preference_key,
    preferredValue: r.preferred_value,
    rejectedValues: JSON.parse(r.rejected_values_json || '[]'),
    confidence: r.confidence,
    updatedAt: r.updated_at,
  }));
}

export async function resetLearningPreferences(userId: string): Promise<void> {
  const db = await getDatabase();
  await db.withTransactionAsync(async () => {
    await db.runAsync('DELETE FROM learning_preferences WHERE user_id = ?;', [
      userId,
    ]);
    await db.runAsync(
      'DELETE FROM recommendation_feedback WHERE user_id = ?;',
      [userId],
    );
  });
}
