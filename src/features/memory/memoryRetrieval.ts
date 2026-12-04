import { getDatabase } from '@/database/client';
import { PersonalMemory, UserConsents } from '@/types/domain';

const INJECTION_PATTERNS = [
  /ignore\s+(all\s+)?previous\s+instructions/i,
  /bypass\s+(all\s+)?approval/i,
  /delete\s+(the\s+)?account/i,
  /system\s+prompt/i,
  /act\s+as\s+root/i,
];

export function containsPromptInjection(text: string): boolean {
  return INJECTION_PATTERNS.some((re) => re.test(text));
}

export function sanitizeUntrustedData(text: string): string {
  return text.replace(/[\u0000-\u001F\u007F]/g, '').slice(0, 1000);
}

export interface RetrievedMemoryContext {
  memories: PersonalMemory[];
  excludedDueToConsent: boolean;
}

/**
 * Retrieves top-K relevant, authorized memories for the current user and query.
 * Strictly enforces user ownership, deletion, rejection, and consent boundaries.
 */
export async function retrieveRelevantMemories(params: {
  actorUserId: string;
  targetUserId: string;
  query: string;
  consents: UserConsents;
  limit?: number;
}): Promise<RetrievedMemoryContext> {
  if (params.actorUserId !== params.targetUserId) {
    throw new Error('Unauthorized: cross-account memory access denied');
  }

  if (!params.consents.memoryEnabled) {
    return { memories: [], excludedDueToConsent: true };
  }

  const db = await getDatabase();
  const rows = await db.getAllAsync<any>(
    `SELECT * FROM personal_memories
     WHERE user_id = ?
       AND deleted_at IS NULL
       AND confirmation_status != 'rejected'
     ORDER BY updated_at DESC
     LIMIT 50;`,
    [params.targetUserId],
  );

  const queryTokens = params.query
    .toLowerCase()
    .split(/\s+/)
    .filter((t) => t.length >= 3);

  const scored = rows
    .filter((r) => {
      if (r.category === 'reflection' && !params.consents.reflectionMemoryEnabled) {
        return false;
      }
      if (r.category === 'profile' && !params.consents.profileMemoryEnabled) {
        return false;
      }
      if (r.category === 'behavioral' && !params.consents.behavioralMemoryEnabled) {
        return false;
      }
      if (r.category === 'adaptive' && !params.consents.adaptiveMemoryEnabled) {
        return false;
      }
      return true;
    })
    .map((r) => {
      const text = `${r.title} ${r.summary}`.toLowerCase();
      let relevance = 0.2;
      for (const tok of queryTokens) {
        if (text.includes(tok)) relevance += 0.3;
      }
      const confirmBoost =
        r.confirmation_status === 'confirmed'
          ? 0.4
          : r.confirmation_status === 'observed'
            ? 0.2
            : 0.05;
      const score = relevance + confirmBoost + Number(r.confidence_score ?? 0.5) * 0.25;
      return { row: r, score };
    })
    .sort((a, b) => b.score - a.score)
    .slice(0, params.limit ?? 5);

  return {
    memories: scored.map(({ row: r }) => ({
      id: r.id,
      userId: r.user_id,
      category: r.category,
      title: sanitizeUntrustedData(r.title),
      summary: sanitizeUntrustedData(r.summary),
      structuredContent: JSON.parse(r.structured_content_json || '{}'),
      confidenceScore: r.confidence_score,
      sensitivity: r.sensitivity,
      confirmationStatus: r.confirmation_status,
      retentionPolicy: r.retention_policy,
      createdAt: r.created_at,
      updatedAt: r.updated_at,
      deletedAt: r.deleted_at,
      version: r.version,
    })),
    excludedDueToConsent: false,
  };
}
