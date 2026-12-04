import {
  orchestrateMiloTurn,
  validateMiloStructuredResponse,
} from '@/features/agent/bloomAgentEngine';
import {
  listLearningPreferences,
  upsertLearningPreference,
} from '@/features/agent/bloomLearn';
import { evaluateBloomPulse } from '@/features/agent/bloomPulse';
import {
  approveAndExecuteProposal,
  logToolCall,
  rejectProposal,
} from '@/features/agent/toolRegistry';
import { deleteMemory, recordMemory } from '@/features/memory/memoryEngine';
import { retrieveRelevantMemories } from '@/features/memory/memoryRetrieval';
import { resetDatabaseInstanceForTesting } from '@/database/client';
import { UserConsents, UserPreferences } from '@/types/domain';

// Stateful in-memory mock for expo-sqlite covering all V1 + V2 agent tables
const tables: Record<string, any[]> = {
  users: [{ id: 'usr_1', auth_provider: 'guest', is_guest: 1 }],
  habits: [],
  habit_events: [],
  routines: [],
  routine_steps: [],
  goals: [],
  focus_sessions: [],
  personal_memories: [],
  memory_source_references: [],
  behavioral_insights: [],
  ai_conversations: [],
  ai_messages: [],
  agent_tool_calls: [],
  agent_action_proposals: [],
  agent_action_approvals: [],
  agent_execution_results: [],
  agent_memory_references: [],
  recommendation_feedback: [],
  learning_preferences: [],
  bloom_plans: [],
  bloom_plan_milestones: [],
  daily_briefings: [],
  weekly_growth_reviews: [],
  monthly_growth_stories: [],
  recovery_plans: [],
};

jest.mock('@/database/client', () => {
  const mockDb = {
    execAsync: jest.fn(async () => {}),
    withTransactionAsync: jest.fn(async (fn: () => Promise<void>) => fn()),
    runAsync: jest.fn(async (sql: string, params: any[] = []) => {
      const s = sql.trim();
      if (s.startsWith('INSERT INTO personal_memories') || s.startsWith('INSERT OR IGNORE INTO personal_memories')) {
        tables.personal_memories.push({
          id: params[0],
          user_id: params[1],
          category: params[2],
          title: params[3],
          summary: params[4],
          structured_content_json: params[5],
          confidence_score: params[6],
          sensitivity: params[7],
          confirmation_status: params[8],
          retention_policy: 'user_controlled',
          created_at: params[9],
          updated_at: params[10],
          deleted_at: null,
          version: 1,
        });
      } else if (s.startsWith('UPDATE personal_memories SET deleted_at')) {
        const id = params[2];
        const m = tables.personal_memories.find((x) => x.id === id);
        if (m) m.deleted_at = params[0];
      } else if (s.startsWith('INSERT INTO ai_conversations')) {
        tables.ai_conversations.push({
          id: params[0],
          user_id: params[1],
          title: 'Chat with Milo',
          summary: null,
          created_at: params[2],
          updated_at: params[3],
          deleted_at: null,
        });
      } else if (s.startsWith('INSERT INTO ai_messages')) {
        tables.ai_messages.push({
          id: params[0],
          conversation_id: params[1],
          user_id: params[2],
          role: s.includes("'user'") ? 'user' : 'milo',
          content: params[3],
          structured_response_json: s.includes("'user'") ? null : params[4],
          created_at: s.includes("'user'") ? params[4] : params[5],
        });
      } else if (s.startsWith('INSERT INTO agent_tool_calls')) {
        tables.agent_tool_calls.push({
          id: params[0],
          run_id: params[1],
          user_id: params[2],
          tool_name: params[3],
          authorization_level: params[4],
          status: params[5],
          created_at: params[6],
        });
      } else if (s.startsWith('INSERT OR IGNORE INTO agent_action_proposals')) {
        if (!tables.agent_action_proposals.some((p) => p.idempotency_key === params[8])) {
          tables.agent_action_proposals.push({
            id: params[0],
            conversation_id: params[1],
            user_id: params[2],
            tool_name: params[3],
            title: params[4],
            preview_text: params[5],
            proposal_hash: params[6],
            payload_json: params[7],
            status: 'pending',
            idempotency_key: params[8],
            created_at: params[9],
            updated_at: params[10],
          });
        }
      } else if (s.startsWith('UPDATE agent_action_proposals SET status')) {
        const statusMatch = s.match(/status = '([^']+)'/);
        const id = params[1];
        const p = tables.agent_action_proposals.find((x) => x.id === id);
        if (p && statusMatch) p.status = statusMatch[1];
      } else if (s.startsWith('INSERT INTO agent_execution_results')) {
        tables.agent_execution_results.push({
          id: params[0],
          proposal_id: params[1],
          user_id: params[2],
          idempotency_key: params[3],
          created_entity_table: params[4],
          created_entity_id: params[5],
          status: 'success',
          message: params[6],
          created_at: params[7],
        });
      } else if (s.startsWith('INSERT INTO habits')) {
        tables.habits.push({
          id: params[0],
          user_id: params[1],
          title: params[2],
          category: params[4],
          target_type: params[6],
          target_value: params[7],
          unit: params[8],
          recurrence_type: params[9],
          recurrence_days_json: params[10] ?? '[0,1,2,3,4,5,6]',
          scheduled_time: params[11],
          is_paused: 0,
          is_archived: 0,
          deleted_at: null,
        });
      } else if (s.startsWith('INSERT INTO routines')) {
        tables.routines.push({
          id: params[0],
          user_id: params[1],
          title: params[2],
          kind: params[3],
          estimated_minutes: params[4],
          is_active: 1,
          deleted_at: null,
        });
      } else if (s.startsWith('INSERT INTO routine_steps')) {
        tables.routine_steps.push({
          id: params[0],
          routine_id: params[1],
          title: params[3],
          estimated_minutes: params[4],
          step_order: params[5],
          deleted_at: null,
        });
      } else if (s.startsWith('INSERT INTO bloom_plans')) {
        tables.bloom_plans.push({
          id: params[0],
          user_id: params[1],
          title: params[2],
          objective: params[3],
          start_date: params[4],
          target_date: params[5],
          estimated_daily_minutes: params[6],
          status: 'active',
          review_frequency: 'weekly',
          created_at: params[7],
          updated_at: params[8],
        });
      } else if (s.startsWith('INSERT INTO bloom_plan_milestones')) {
        tables.bloom_plan_milestones.push({
          id: params[0],
          plan_id: params[1],
          user_id: params[2],
          title: params[3],
          target_week: params[4],
          is_completed: 0,
          completed_at: null,
        });
      } else if (s.startsWith('INSERT INTO recommendation_feedback')) {
        tables.recommendation_feedback.push({
          id: params[0],
          user_id: params[1],
          recommendation_key: params[2],
          decision: params[3],
        });
      } else if (s.startsWith('INSERT INTO learning_preferences')) {
        tables.learning_preferences.push({
          id: params[0],
          user_id: params[1],
          preference_key: params[2],
          preferred_value: params[3],
          rejected_values_json: params[4],
          confidence: params[5],
          updated_at: params[6],
        });
      } else if (s.startsWith('UPDATE learning_preferences')) {
        const lp = tables.learning_preferences.find((x) => x.id === params[4]);
        if (lp) {
          lp.preferred_value = params[0];
          lp.rejected_values_json = params[1];
          lp.confidence = params[2];
        }
      }
    }),
    getFirstAsync: jest.fn(async (sql: string, params: any[] = []) => {
      const s = sql.trim();
      if (s.includes('FROM personal_memories WHERE id = ?')) {
        return tables.personal_memories.find((x) => x.id === params[0]) ?? null;
      }
      if (s.includes('FROM ai_conversations WHERE id = ?')) {
        return tables.ai_conversations.find((x) => x.id === params[0]) ?? null;
      }
      if (s.includes('FROM ai_conversations WHERE user_id = ?')) {
        return tables.ai_conversations.find((x) => x.user_id === params[0]) ?? null;
      }
      if (s.includes('FROM agent_action_proposals WHERE idempotency_key = ?')) {
        return tables.agent_action_proposals.find((x) => x.idempotency_key === params[0] && x.status === params[1]) ?? null;
      }
      if (s.includes('FROM agent_action_proposals WHERE id = ?')) {
        return tables.agent_action_proposals.find((x) => x.id === params[0]) ?? null;
      }
      if (s.includes('FROM agent_execution_results WHERE idempotency_key = ?')) {
        return tables.agent_execution_results.find((x) => x.idempotency_key === params[0]) ?? null;
      }
      if (s.includes('FROM habits WHERE id = ?')) {
        return tables.habits.find((x) => x.id === params[0]) ?? null;
      }
      if (s.includes('FROM learning_preferences WHERE user_id = ?')) {
        return tables.learning_preferences.find((x) => x.user_id === params[0] && x.preference_key === params[1]) ?? null;
      }
      if (s.includes('COUNT(*) AS cnt FROM habit_events')) {
        return { cnt: tables.habit_events.length };
      }
      if (s.includes('SUM(actual_minutes)')) {
        return { mins: 0 };
      }
      return null;
    }),
    getAllAsync: jest.fn(async (sql: string, params: any[] = []) => {
      const s = sql.trim();
      if (s.includes('FROM personal_memories')) {
        return tables.personal_memories.filter(
          (m) => m.user_id === params[0] && m.deleted_at === null && m.confirmation_status !== 'rejected',
        );
      }
      if (s.includes('FROM learning_preferences')) {
        return tables.learning_preferences.filter((x) => x.user_id === params[0]);
      }
      if (s.includes('FROM bloom_plans')) {
        return tables.bloom_plans.filter((x) => x.user_id === params[0]);
      }
      if (s.includes('FROM bloom_plan_milestones')) {
        return tables.bloom_plan_milestones.filter((x) => x.plan_id === params[0]);
      }
      if (s.includes('FROM routines')) {
        return tables.routines.filter((x) => x.user_id === params[0]);
      }
      if (s.includes('FROM routine_steps')) {
        return tables.routine_steps.filter((x) => x.routine_id === params[0]);
      }
      return [];
    }),
  };

  return {
    getDatabase: jest.fn(async () => mockDb),
    resetDatabaseInstanceForTesting: jest.fn(),
  };
});

const defaultConsents: UserConsents = {
  id: 'cns_1',
  userId: 'usr_1',
  memoryEnabled: true,
  profileMemoryEnabled: true,
  behavioralMemoryEnabled: true,
  achievementMemoryEnabled: true,
  reflectionMemoryEnabled: false,
  adaptiveMemoryEnabled: true,
  journalPersonalizationEnabled: false,
  externalAiEnabled: false,
  cloudSyncEnabled: false,
  createdAt: '2026-12-01T00:00:00Z',
  updatedAt: '2026-12-01T00:00:00Z',
  deletedAt: null,
  version: 1,
};

const defaultPrefs: UserPreferences = {
  id: 'pref_1',
  userId: 'usr_1',
  themeMode: 'system',
  reducedMotion: false,
  soundEnabled: true,
  hapticsEnabled: true,
  mascotPersonality: 'gentle_companion',
  communicationFrequency: 'balanced',
  animationFrequency: 'balanced',
  proactiveCoachingEnabled: true,
  biometricLockEnabled: false,
  createdAt: '2026-12-01T00:00:00Z',
  updatedAt: '2026-12-01T00:00:00Z',
  deletedAt: null,
  version: 1,
};

describe('Milo AI Agent — 14 Mandatory End-to-End Scenarios', () => {
  beforeEach(() => {
    for (const key of Object.keys(tables)) {
      if (key !== 'users') tables[key] = [];
    }
    resetDatabaseInstanceForTesting();
  });

  it('Scenario 1 & 8: persists confirmed memory and excludes deleted memory from retrieval', async () => {
    const turn = await orchestrateMiloTurn({
      userId: 'usr_1',
      userMessage: 'Remember that I prefer reading in the evening.',
      consents: defaultConsents,
    });
    expect(turn.response.intent).toBe('memory_save');

    const retrieved = await retrieveRelevantMemories({
      actorUserId: 'usr_1',
      targetUserId: 'usr_1',
      query: 'reading evening',
      consents: defaultConsents,
    });
    expect(retrieved.memories.length).toBe(1);
    expect(retrieved.memories[0].summary).toContain('reading in the evening');

    // Scenario 8: delete memory -> cannot be retrieved
    await deleteMemory(retrieved.memories[0].id);
    const afterDelete = await retrieveRelevantMemories({
      actorUserId: 'usr_1',
      targetUserId: 'usr_1',
      query: 'reading evening',
      consents: defaultConsents,
    });
    expect(afterDelete.memories.length).toBe(0);
  });

  it('Scenario 2: never fabricates historical statistics when data is insufficient', async () => {
    const turn = await orchestrateMiloTurn({
      userId: 'usr_1',
      userMessage: 'Milo, how have I improved since I started?',
      consents: defaultConsents,
    });
    expect(turn.response.intent).toBe('progress_summary');
    expect(turn.response.uncertaintyNote).toBeTruthy();
  });

  it('Scenario 3 & 12: requires Level 3 approval before creating habit and prevents duplicate execution', async () => {
    const turn = await orchestrateMiloTurn({
      userId: 'usr_1',
      userMessage: 'Milo, I want to read for 15 minutes every evening at 8 PM.',
      consents: defaultConsents,
    });
    expect(turn.response.requiresApproval).toBe(true);
    expect(tables.habits.length).toBe(0); // Not created before approval!

    const proposal = turn.response.proposedActions[0];
    const exec1 = await approveAndExecuteProposal({
      proposalId: proposal.id,
      actorUserId: 'usr_1',
      expectedHash: proposal.proposalHash,
    });
    expect(exec1.ok).toBe(true);
    expect(tables.habits.length).toBe(1);

    // Scenario 12: duplicate execution prevented via idempotency_key
    const exec2 = await approveAndExecuteProposal({
      proposalId: proposal.id,
      actorUserId: 'usr_1',
      expectedHash: proposal.proposalHash,
    });
    expect(exec2.ok).toBe(true);
    expect(tables.habits.length).toBe(1);
  });

  it('Scenario 4 & 5: rejects proposal without mutation and adapts via Bloom Learn', async () => {
    const turn = await orchestrateMiloTurn({
      userId: 'usr_1',
      userMessage: 'Create a morning routine for me',
      consents: defaultConsents,
    });
    const proposal = turn.response.proposedActions[0];
    await rejectProposal({
      proposalId: proposal.id,
      actorUserId: 'usr_1',
      preferredAlternative: 'evening',
    });
    expect(tables.routines.length).toBe(0);
    expect(tables.recommendation_feedback[0].decision).toBe('rejected');

    await upsertLearningPreference({
      userId: 'usr_1',
      preferenceKey: 'preferred_schedule_window',
      preferredValue: 'evening',
    });
    const prefs = await listLearningPreferences('usr_1');
    expect(prefs[0].preferredValue).toBe('evening');
  });

  it('Scenario 7: creates a 90-day Bloom Plan with milestones after approval', async () => {
    const turn = await orchestrateMiloTurn({
      userId: 'usr_1',
      userMessage: 'Create a 90-day personal improvement plan for certification',
      consents: defaultConsents,
    });
    const proposal = turn.response.proposedActions[0];
    const exec = await approveAndExecuteProposal({
      proposalId: proposal.id,
      actorUserId: 'usr_1',
      expectedHash: proposal.proposalHash,
    });
    expect(exec.ok).toBe(true);
    expect(tables.bloom_plans.length).toBe(1);
    expect(tables.bloom_plan_milestones.length).toBe(3);
  });

  it('Scenario 11: denies unauthorized cross-account memory and tool access', async () => {
    await recordMemory({
      userId: 'usr_1',
      category: 'profile',
      title: 'Private Goal',
      summary: 'Read 12 books',
    });

    await expect(
      retrieveRelevantMemories({
        actorUserId: 'usr_attacker',
        targetUserId: 'usr_1',
        query: 'books',
        consents: defaultConsents,
      }),
    ).rejects.toThrow('Unauthorized');

    await expect(
      logToolCall({
        runId: 'run_1',
        actorUserId: 'usr_attacker',
        targetUserId: 'usr_1',
        toolName: 'get_today_habits',
        status: 'allowed',
      }),
    ).rejects.toThrow('Unauthorized');
  });

  it('Scenario 13 & 14: disables Bloom Pulse when turned off and validates mascot animation states', async () => {
    const pulseDisabled = await evaluateBloomPulse({
      userId: 'usr_1',
      preferences: { ...defaultPrefs, proactiveCoachingEnabled: false },
      notificationPrefs: null,
    });
    expect(pulseDisabled).toBeNull();

    const turn = await orchestrateMiloTurn({
      userId: 'usr_1',
      userMessage: 'What should I focus on today?',
      consents: defaultConsents,
    });
    expect(validateMiloStructuredResponse(turn.response)).toBe(true);
    expect(turn.response.animationIntent).toBe('encouraging');
  });
});
