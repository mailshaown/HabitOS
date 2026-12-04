import { getDatabase } from '@/database/client';
import { nowIso } from '@/utilities/date';

export interface BloomieExportArchive {
  exportedAt: string;
  schemaVersion: number;
  user: unknown;
  profile: unknown;
  preferences: unknown;
  consents: unknown;
  habits: unknown[];
  habitEvents: unknown[];
  goals: unknown[];
  routines: unknown[];
  journalEntries: unknown[];
  focusSessions: unknown[];
  personalMemories: unknown[];
  behavioralInsights: unknown[];
  achievements: unknown[];
  bloomSeedTransactions: unknown[];
}

export async function exportAllUserData(
  userId: string,
): Promise<BloomieExportArchive> {
  const db = await getDatabase();

  const [
    user,
    profile,
    preferences,
    consents,
    habits,
    habitEvents,
    goals,
    routines,
    journalEntries,
    focusSessions,
    personalMemories,
    behavioralInsights,
    achievements,
    bloomSeedTransactions,
  ] = await Promise.all([
    db.getFirstAsync('SELECT * FROM users WHERE id = ?;', [userId]),
    db.getFirstAsync('SELECT * FROM user_profiles WHERE user_id = ?;', [userId]),
    db.getFirstAsync('SELECT * FROM user_preferences WHERE user_id = ?;', [
      userId,
    ]),
    db.getFirstAsync('SELECT * FROM user_consents WHERE user_id = ?;', [userId]),
    db.getAllAsync('SELECT * FROM habits WHERE user_id = ? AND deleted_at IS NULL;', [
      userId,
    ]),
    db.getAllAsync('SELECT * FROM habit_events WHERE user_id = ?;', [userId]),
    db.getAllAsync('SELECT * FROM goals WHERE user_id = ? AND deleted_at IS NULL;', [
      userId,
    ]),
    db.getAllAsync('SELECT * FROM routines WHERE user_id = ? AND deleted_at IS NULL;', [
      userId,
    ]),
    db.getAllAsync(
      'SELECT * FROM journal_entries WHERE user_id = ? AND deleted_at IS NULL;',
      [userId],
    ),
    db.getAllAsync(
      'SELECT * FROM focus_sessions WHERE user_id = ? AND deleted_at IS NULL;',
      [userId],
    ),
    db.getAllAsync(
      'SELECT * FROM personal_memories WHERE user_id = ? AND deleted_at IS NULL;',
      [userId],
    ),
    db.getAllAsync(
      'SELECT * FROM behavioral_insights WHERE user_id = ? AND deleted_at IS NULL;',
      [userId],
    ),
    db.getAllAsync('SELECT * FROM achievement_events WHERE user_id = ?;', [
      userId,
    ]),
    db.getAllAsync(
      'SELECT * FROM bloom_seed_transactions WHERE user_id = ?;',
      [userId],
    ),
  ]);

  return {
    exportedAt: nowIso(),
    schemaVersion: 1,
    user,
    profile,
    preferences,
    consents,
    habits,
    habitEvents,
    goals,
    routines,
    journalEntries,
    focusSessions,
    personalMemories,
    behavioralInsights,
    achievements,
    bloomSeedTransactions,
  };
}

export async function deleteAllUserData(userId: string): Promise<void> {
  const db = await getDatabase();
  await db.withTransactionAsync(async () => {
    await db.runAsync('DELETE FROM users WHERE id = ?;', [userId]);
  });
}
