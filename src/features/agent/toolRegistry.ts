import { getDatabase } from '@/database/client';
import { createHabit } from '@/database/repositories/habitRepository';
import { createRoutineWithSteps } from '@/database/repositories/routineRepository';
import { recordMemory } from '@/features/memory/memoryEngine';
import { createBloomPlan } from '@/features/plans/bloomPlansService';
import { createRecoveryPlan } from '@/features/recovery/rebloomService';
import {
  recordRecommendationFeedback,
  upsertLearningPreference,
} from '@/features/agent/bloomLearn';
import {
  AgentActionProposal,
  AgentAuthorizationLevel,
  AgentToolName,
  ProposalPayload,
} from '@/types/ai';
import { nowIso } from '@/utilities/date';
import { generateId } from '@/utilities/id';

export function computeProposalHash(payload: ProposalPayload): string {
  const str = JSON.stringify(payload);
  let hash = 0;
  for (let i = 0; i < str.length; i++) {
    hash = (hash * 31 + str.charCodeAt(i)) | 0;
  }
  return `ph_${Math.abs(hash).toString(16)}`;
}

export function getToolAuthorizationLevel(
  toolName: AgentToolName,
): AgentAuthorizationLevel {
  if (toolName.startsWith('get_')) return 1;
  if (toolName.startsWith('propose_') || toolName.startsWith('generate_')) {
    return 2;
  }
  return 3;
}

export async function logToolCall(params: {
  runId: string;
  actorUserId: string;
  targetUserId: string;
  toolName: AgentToolName;
  status: 'allowed' | 'denied' | 'executed';
}): Promise<void> {
  if (params.actorUserId !== params.targetUserId) {
    throw new Error('Unauthorized: cross-account tool call denied');
  }
  const db = await getDatabase();
  await db.runAsync(
    `INSERT INTO agent_tool_calls (id, run_id, user_id, tool_name, authorization_level, status, created_at)
     VALUES (?, ?, ?, ?, ?, ?, ?);`,
    [
      generateId('atc'),
      params.runId,
      params.actorUserId,
      params.toolName,
      getToolAuthorizationLevel(params.toolName),
      params.status,
      nowIso(),
    ],
  );
}

export async function createActionProposal(params: {
  conversationId: string;
  userId: string;
  toolName: AgentToolName;
  title: string;
  previewText: string;
  payload: ProposalPayload;
  idempotencyKey?: string;
}): Promise<AgentActionProposal> {
  const db = await getDatabase();
  const id = generateId('prp');
  const ts = nowIso();
  const proposalHash = computeProposalHash(params.payload);
  const idempotencyKey =
    params.idempotencyKey ?? `${params.userId}:${params.toolName}:${proposalHash}`;

  const existing = await db.getFirstAsync<any>(
    'SELECT * FROM agent_action_proposals WHERE idempotency_key = ? AND status = ?;',
    [idempotencyKey, 'pending'],
  );
  if (existing) {
    return {
      id: existing.id,
      conversationId: existing.conversation_id,
      userId: existing.user_id,
      toolName: existing.tool_name,
      title: existing.title,
      previewText: existing.preview_text,
      proposalHash: existing.proposal_hash,
      payload: JSON.parse(existing.payload_json),
      status: existing.status,
      idempotencyKey: existing.idempotency_key,
      createdAt: existing.created_at,
      updatedAt: existing.updated_at,
    };
  }

  await db.runAsync(
    `INSERT OR IGNORE INTO agent_action_proposals (
      id, conversation_id, user_id, tool_name, title, preview_text,
      proposal_hash, payload_json, status, idempotency_key, created_at, updated_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, 'pending', ?, ?, ?);`,
    [
      id,
      params.conversationId,
      params.userId,
      params.toolName,
      params.title,
      params.previewText,
      proposalHash,
      JSON.stringify(params.payload),
      idempotencyKey,
      ts,
      ts,
    ],
  );

  return {
    id,
    conversationId: params.conversationId,
    userId: params.userId,
    toolName: params.toolName,
    title: params.title,
    previewText: params.previewText,
    proposalHash,
    payload: params.payload,
    status: 'pending',
    idempotencyKey,
    createdAt: ts,
    updatedAt: ts,
  };
}

export async function approveAndExecuteProposal(params: {
  proposalId: string;
  actorUserId: string;
  expectedHash?: string;
}): Promise<{ ok: boolean; message: string; createdEntityId?: string }> {
  const db = await getDatabase();
  const row = await db.getFirstAsync<any>(
    'SELECT * FROM agent_action_proposals WHERE id = ?;',
    [params.proposalId],
  );

  if (!row) {
    return { ok: false, message: 'Proposal not found.' };
  }
  if (row.user_id !== params.actorUserId) {
    throw new Error('Unauthorized: cannot approve another user’s proposal');
  }
  if (params.expectedHash && row.proposal_hash !== params.expectedHash) {
    return {
      ok: false,
      message: 'Proposal changed since review; approval invalidated.',
    };
  }

  // Idempotent duplicate execution guard
  const existingExec = await db.getFirstAsync<any>(
    'SELECT * FROM agent_execution_results WHERE idempotency_key = ?;',
    [row.idempotency_key],
  );
  if (existingExec) {
    return {
      ok: true,
      message: existingExec.message,
      createdEntityId: existingExec.created_entity_id ?? undefined,
    };
  }

  const payload: ProposalPayload = JSON.parse(row.payload_json);
  const ts = nowIso();
  let createdEntityId: string | undefined;
  let createdTable: string | undefined;
  let resultMessage = 'Action executed.';

  if (payload.kind === 'create_habit') {
    const habit = await createHabit({
      userId: params.actorUserId,
      title: payload.data.title,
      category: payload.data.category,
      targetType: payload.data.targetType,
      targetValue: payload.data.targetValue,
      unit: payload.data.unit,
      scheduledTime: payload.data.scheduledTime,
    });
    createdEntityId = habit.id;
    createdTable = 'habits';
    resultMessage = `Created Daily Bloom "${habit.title}" (${habit.targetValue} ${habit.unit}${habit.scheduledTime ? ` at ${habit.scheduledTime}` : ''}).`;
  } else if (payload.kind === 'create_routine') {
    const routine = await createRoutineWithSteps({
      userId: params.actorUserId,
      title: payload.data.title,
      kind: payload.data.kind,
      steps: payload.data.steps,
    });
    createdEntityId = routine.routine.id;
    createdTable = 'routines';
    resultMessage = `Created Bloom Loop "${routine.routine.title}" with ${routine.steps.length} steps.`;
  } else if (payload.kind === 'create_bloom_plan') {
    const plan = await createBloomPlan({
      userId: params.actorUserId,
      title: payload.data.title,
      objective: payload.data.objective,
      durationDays: payload.data.durationDays,
      estimatedDailyMinutes: payload.data.estimatedDailyMinutes,
      milestones: payload.data.milestones,
    });
    for (const h of payload.data.supportingHabits) {
      await createHabit({
        userId: params.actorUserId,
        title: h.title,
        category: h.category,
        targetType: h.targetType,
        targetValue: h.targetValue,
        unit: h.unit,
        scheduledTime: h.scheduledTime,
      });
    }
    createdEntityId = plan.plan.id;
    createdTable = 'bloom_plans';
    resultMessage = `Created Bloom Plan "${plan.plan.title}" with ${plan.milestones.length} milestones.`;
  } else if (payload.kind === 'apply_recovery_plan') {
    const habitRow = await db.getFirstAsync<any>(
      'SELECT * FROM habits WHERE id = ? AND user_id = ?;',
      [payload.data.habitId, params.actorUserId],
    );
    if (habitRow) {
      const plan = await createRecoveryPlan({
        userId: params.actorUserId,
        habit: {
          id: habitRow.id,
          userId: habitRow.user_id,
          title: habitRow.title,
          description: habitRow.description,
          category: habitRow.category,
          polarity: habitRow.polarity,
          targetType: habitRow.target_type,
          targetValue: habitRow.target_value,
          unit: habitRow.unit,
          recurrenceType: habitRow.recurrence_type,
          recurrenceDays: JSON.parse(habitRow.recurrence_days_json),
          scheduledTime: habitRow.scheduled_time,
          isFlexible: Boolean(habitRow.is_flexible),
          isPaused: Boolean(habitRow.is_paused),
          isArchived: Boolean(habitRow.is_archived),
          goalId: habitRow.goal_id,
          sortOrder: habitRow.sort_order,
          createdAt: habitRow.created_at,
          updatedAt: habitRow.updated_at,
          deletedAt: habitRow.deleted_at,
          version: habitRow.version,
        },
        reason: payload.data.reason,
      });
      createdEntityId = plan.id;
      createdTable = 'recovery_plans';
      resultMessage = `Activated ReBloom step "${plan.minimumViableTitle}". Your previous achievements remain safe.`;
    }
  } else if (payload.kind === 'save_confirmed_memory') {
    const mem = await recordMemory({
      userId: params.actorUserId,
      category: payload.data.category,
      title: payload.data.title,
      summary: payload.data.summary,
      structuredContent: payload.data.structuredContent,
      confidenceScore: 1.0,
      confirmationStatus: 'confirmed',
    });
    createdEntityId = mem.id;
    createdTable = 'personal_memories';
    resultMessage = `Saved to Bloom Memory: "${mem.summary}"`;
  }

  await db.withTransactionAsync(async () => {
    await db.runAsync(
      `INSERT INTO agent_action_approvals (id, proposal_id, user_id, proposal_hash, decision, created_at)
       VALUES (?, ?, ?, ?, 'approved', ?);`,
      [generateId('apr'), row.id, params.actorUserId, row.proposal_hash, ts],
    );
    await db.runAsync(
      `UPDATE agent_action_proposals SET status = 'executed', updated_at = ? WHERE id = ?;`,
      [ts, row.id],
    );
    await db.runAsync(
      `INSERT INTO agent_execution_results (
        id, proposal_id, user_id, idempotency_key, created_entity_table, created_entity_id, status, message, created_at
      ) VALUES (?, ?, ?, ?, ?, ?, 'success', ?, ?);`,
      [
        generateId('exr'),
        row.id,
        params.actorUserId,
        row.idempotency_key,
        createdTable ?? null,
        createdEntityId ?? null,
        resultMessage,
        ts,
      ],
    );
  });

  await recordRecommendationFeedback({
    userId: params.actorUserId,
    recommendationKey: row.tool_name,
    decision: 'accepted',
    context: { title: row.title },
  });

  return { ok: true, message: resultMessage, createdEntityId };
}

export async function rejectProposal(params: {
  proposalId: string;
  actorUserId: string;
  preferredAlternative?: string;
}): Promise<void> {
  const db = await getDatabase();
  const row = await db.getFirstAsync<any>(
    'SELECT * FROM agent_action_proposals WHERE id = ?;',
    [params.proposalId],
  );
  if (!row) return;
  if (row.user_id !== params.actorUserId) {
    throw new Error('Unauthorized: cannot reject another user’s proposal');
  }

  const ts = nowIso();
  await db.withTransactionAsync(async () => {
    await db.runAsync(
      `UPDATE agent_action_proposals SET status = 'rejected', updated_at = ? WHERE id = ?;`,
      [ts, row.id],
    );
    await db.runAsync(
      `INSERT INTO agent_action_approvals (id, proposal_id, user_id, proposal_hash, decision, created_at)
       VALUES (?, ?, ?, ?, 'rejected', ?);`,
      [generateId('apr'), row.id, params.actorUserId, row.proposal_hash, ts],
    );
  });

  await recordRecommendationFeedback({
    userId: params.actorUserId,
    recommendationKey: row.tool_name,
    decision: 'rejected',
    context: { title: row.title },
  });

  if (params.preferredAlternative) {
    await upsertLearningPreference({
      userId: params.actorUserId,
      preferenceKey: 'preferred_schedule_window',
      preferredValue: params.preferredAlternative,
      rejectedValue: row.title,
    });
  }
}
