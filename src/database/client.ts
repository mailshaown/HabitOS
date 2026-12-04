import * as SQLite from 'expo-sqlite';
import {
  MIGRATION_V1_SQL,
  MIGRATION_V2_SQL,
  MIGRATION_V3_SQL,
  SCHEMA_VERSION,
} from './schema';

const DB_NAME = 'bloomie.db';

let dbInstance: SQLite.SQLiteDatabase | null = null;
let initPromise: Promise<SQLite.SQLiteDatabase> | null = null;

export async function getDatabase(): Promise<SQLite.SQLiteDatabase> {
  if (dbInstance) {
    return dbInstance;
  }
  if (!initPromise) {
    initPromise = (async () => {
      const db = await SQLite.openDatabaseAsync(DB_NAME);
      await runMigrations(db);
      dbInstance = db;
      return db;
    })();
  }
  return initPromise;
}

export async function runMigrations(
  db: SQLite.SQLiteDatabase,
): Promise<void> {
  await db.execAsync('PRAGMA foreign_keys = ON;');
  const row = await db
    .getFirstAsync<{ user_version: number }>('PRAGMA user_version;')
    .catch(() => null);
  const currentVersion = row?.user_version ?? 0;

  if (currentVersion < 1) {
    await db.execAsync(MIGRATION_V1_SQL);
    await db.runAsync(
      'INSERT OR IGNORE INTO schema_migrations (version, applied_at) VALUES (?, ?);',
      [1, new Date().toISOString()],
    );
  }

  if (currentVersion < 2) {
    await db.execAsync(MIGRATION_V2_SQL);
    await db.runAsync(
      'INSERT OR IGNORE INTO schema_migrations (version, applied_at) VALUES (?, ?);',
      [2, new Date().toISOString()],
    );
  }

  if (currentVersion < 3) {
    await db.execAsync(MIGRATION_V3_SQL);
    await db.runAsync(
      'INSERT OR IGNORE INTO schema_migrations (version, applied_at) VALUES (?, ?);',
      [3, new Date().toISOString()],
    );
    await db.execAsync(`PRAGMA user_version = ${SCHEMA_VERSION};`);
  }
}

export function resetDatabaseInstanceForTesting(): void {
  dbInstance = null;
  initPromise = null;
}
