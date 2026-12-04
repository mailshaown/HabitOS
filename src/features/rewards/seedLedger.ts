import { getDatabase } from '@/database/client';
import { BloomSeedTransaction, MascotInventoryItem } from '@/types/domain';
import { nowIso } from '@/utilities/date';
import { buildIdempotencyKey, generateId } from '@/utilities/id';

export interface CatalogItem {
  itemKey: string;
  itemType: 'outfit' | 'accessory' | 'garden_object' | 'environment';
  title: string;
  description: string;
  cost: number;
}

export const BLOOM_CATALOG: CatalogItem[] = [
  {
    itemKey: 'scarf_sage',
    itemType: 'accessory',
    title: 'Cozy Sage Scarf',
    description: 'A soft knitted scarf for crisp morning routines.',
    cost: 30,
  },
  {
    itemKey: 'glasses_round',
    itemType: 'accessory',
    title: 'Reading Glasses',
    description: 'Milo’s favorite pair for Focus Bloom reading sessions.',
    cost: 40,
  },
  {
    itemKey: 'outfit_gardener',
    itemType: 'outfit',
    title: 'Gardener Overalls',
    description: 'Comfy forest-green overalls for tending the garden.',
    cost: 60,
  },
  {
    itemKey: 'garden_lantern',
    itemType: 'garden_object',
    title: 'Warm Paper Lantern',
    description: 'Casts a calm glow during evening reflections.',
    cost: 45,
  },
  {
    itemKey: 'garden_teahouse',
    itemType: 'garden_object',
    title: 'Cozy Reading Bench',
    description: 'A peaceful wooden bench under the trees.',
    cost: 80,
  },
  {
    itemKey: 'env_bamboo_grove',
    itemType: 'environment',
    title: 'Bamboo Grove Theme',
    description: 'Transform Milo’s world into a serene bamboo sanctuary.',
    cost: 120,
  },
];

export async function getSeedBalance(userId: string): Promise<number> {
  const db = await getDatabase();
  const row = await db.getFirstAsync<{ balance: number | null }>(
    'SELECT COALESCE(SUM(amount), 0) AS balance FROM bloom_seed_transactions WHERE user_id = ?;',
    [userId],
  );
  return row?.balance ?? 0;
}

export async function listSeedTransactions(
  userId: string,
): Promise<BloomSeedTransaction[]> {
  const db = await getDatabase();
  const rows = await db.getAllAsync<any>(
    'SELECT * FROM bloom_seed_transactions WHERE user_id = ? ORDER BY created_at DESC LIMIT 50;',
    [userId],
  );
  return rows.map((r) => ({
    id: r.id,
    idempotencyKey: r.idempotency_key,
    userId: r.user_id,
    amount: r.amount,
    reason: r.reason,
    referenceId: r.reference_id,
    createdAt: r.created_at,
  }));
}

export async function awardSeedsIdempotent(params: {
  userId: string;
  namespace: string;
  referenceId: string;
  bucket: string;
  amount: number;
  reason: string;
}): Promise<boolean> {
  if (params.amount <= 0) return false;
  const db = await getDatabase();
  const idempotencyKey = buildIdempotencyKey(
    params.namespace,
    params.referenceId,
    params.bucket,
  );
  const existing = await db.getFirstAsync<any>(
    'SELECT id FROM bloom_seed_transactions WHERE idempotency_key = ?;',
    [idempotencyKey],
  );
  if (existing) return false;

  await db.runAsync(
    `INSERT INTO bloom_seed_transactions (id, idempotency_key, user_id, amount, reason, reference_id, created_at)
     VALUES (?, ?, ?, ?, ?, ?, ?);`,
    [
      generateId('seed'),
      idempotencyKey,
      params.userId,
      params.amount,
      params.reason,
      params.referenceId,
      nowIso(),
    ],
  );
  return true;
}

export async function listUnlockedInventory(
  userId: string,
): Promise<MascotInventoryItem[]> {
  const db = await getDatabase();
  const rows = await db.getAllAsync<any>(
    'SELECT * FROM mascot_inventory WHERE user_id = ? ORDER BY unlocked_at DESC;',
    [userId],
  );
  return rows.map((r) => ({
    id: r.id,
    userId: r.user_id,
    itemKey: r.item_key,
    itemType: r.item_type,
    title: r.title,
    unlockedAt: r.unlocked_at,
  }));
}

export async function purchaseCatalogItem(
  userId: string,
  item: CatalogItem,
): Promise<{ ok: boolean; error?: string }> {
  const db = await getDatabase();
  const existing = await db.getFirstAsync<any>(
    'SELECT id FROM mascot_inventory WHERE user_id = ? AND item_key = ?;',
    [userId, item.itemKey],
  );
  if (existing) {
    return { ok: false, error: 'Already unlocked' };
  }

  const balance = await getSeedBalance(userId);
  if (balance < item.cost) {
    return { ok: false, error: 'Not enough Bloom Seeds yet' };
  }

  const ts = nowIso();
  const idempotencyKey = buildIdempotencyKey('purchase', userId, item.itemKey);

  await db.withTransactionAsync(async () => {
    await db.runAsync(
      `INSERT INTO bloom_seed_transactions (id, idempotency_key, user_id, amount, reason, reference_id, created_at)
       VALUES (?, ?, ?, ?, ?, ?, ?);`,
      [
        generateId('seed'),
        idempotencyKey,
        userId,
        -item.cost,
        `Unlocked ${item.title}`,
        item.itemKey,
        ts,
      ],
    );
    await db.runAsync(
      `INSERT INTO mascot_inventory (id, user_id, item_key, item_type, title, unlocked_at)
       VALUES (?, ?, ?, ?, ?, ?);`,
      [generateId('inv'), userId, item.itemKey, item.itemType, item.title, ts],
    );
  });

  return { ok: true };
}
