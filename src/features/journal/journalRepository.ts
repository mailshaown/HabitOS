import { getDatabase } from '@/database/client';
import { DailyCheckIn, JournalEntry } from '@/types/domain';
import { nowIso, toLocalDateKey } from '@/utilities/date';
import { generateId } from '@/utilities/id';

export const MILO_JOURNAL_PROMPTS = [
  "What is one thing you're proud of today?",
  "What made today's routine easier?",
  "Is there something you'd like to approach differently tomorrow?",
  'What small moment brought you calm today?',
  'Who or what are you grateful for right now?',
];

function mapJournalEntry(r: any): JournalEntry {
  return {
    id: r.id,
    userId: r.user_id,
    entryDate: r.entry_date,
    entryType: r.entry_type,
    prompt: r.prompt,
    content: r.content,
    moodScore: r.mood_score,
    energyScore: r.energy_score,
    tags: JSON.parse(r.tags_json || '[]'),
    createdAt: r.created_at,
    updatedAt: r.updated_at,
    deletedAt: r.deleted_at,
    version: r.version,
  };
}

export async function listJournalEntries(
  userId: string,
  searchQuery?: string,
): Promise<JournalEntry[]> {
  const db = await getDatabase();
  if (searchQuery && searchQuery.trim().length > 0) {
    const q = `%${searchQuery.trim()}%`;
    const rows = await db.getAllAsync<any>(
      `SELECT * FROM journal_entries
       WHERE user_id = ? AND deleted_at IS NULL AND (content LIKE ? OR prompt LIKE ?)
       ORDER BY entry_date DESC, created_at DESC;`,
      [userId, q, q],
    );
    return rows.map(mapJournalEntry);
  }

  const rows = await db.getAllAsync<any>(
    `SELECT * FROM journal_entries
     WHERE user_id = ? AND deleted_at IS NULL
     ORDER BY entry_date DESC, created_at DESC;`,
    [userId],
  );
  return rows.map(mapJournalEntry);
}

export async function createJournalEntry(params: {
  userId: string;
  entryType?: JournalEntry['entryType'];
  prompt?: string | null;
  content: string;
  moodScore?: number | null;
  energyScore?: number | null;
  tags?: string[];
}): Promise<JournalEntry> {
  const db = await getDatabase();
  const id = generateId('jrn');
  const ts = nowIso();
  const entryDate = toLocalDateKey();

  await db.runAsync(
    `INSERT INTO journal_entries (
      id, user_id, entry_date, entry_type, prompt, content, mood_score, energy_score, tags_json, created_at, updated_at, version
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 1);`,
    [
      id,
      params.userId,
      entryDate,
      params.entryType ?? 'daily_reflection',
      params.prompt ?? null,
      params.content.trim(),
      params.moodScore ?? null,
      params.energyScore ?? null,
      JSON.stringify(params.tags ?? []),
      ts,
      ts,
    ],
  );

  const row = await db.getFirstAsync<any>(
    'SELECT * FROM journal_entries WHERE id = ?;',
    [id],
  );
  return mapJournalEntry(row);
}

export async function deleteJournalEntry(entryId: string): Promise<void> {
  const db = await getDatabase();
  await db.runAsync(
    'UPDATE journal_entries SET deleted_at = ?, updated_at = ? WHERE id = ?;',
    [nowIso(), nowIso(), entryId],
  );
}

export async function recordDailyCheckIn(params: {
  userId: string;
  moodScore: number;
  energyScore: number;
  sleepHours?: number | null;
  note?: string | null;
}): Promise<DailyCheckIn> {
  const db = await getDatabase();
  const id = generateId('chk');
  const ts = nowIso();
  const checkInDate = toLocalDateKey();

  await db.runAsync(
    `INSERT INTO daily_check_ins (id, user_id, check_in_date, mood_score, energy_score, sleep_hours, note, created_at, updated_at, version)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 1);`,
    [
      id,
      params.userId,
      checkInDate,
      params.moodScore,
      params.energyScore,
      params.sleepHours ?? null,
      params.note ?? null,
      ts,
      ts,
    ],
  );

  return {
    id,
    userId: params.userId,
    checkInDate,
    moodScore: params.moodScore,
    energyScore: params.energyScore,
    sleepHours: params.sleepHours ?? null,
    note: params.note ?? null,
    createdAt: ts,
    updatedAt: ts,
    deletedAt: null,
    version: 1,
  };
}
