import { getDatabase } from '@/database/client';
import {
  listLearningPreferences,
  upsertLearningPreference,
} from '@/features/agent/bloomLearn';
import {
  createActionProposal,
  logToolCall,
} from '@/features/agent/toolRegistry';
import {
  generateDailyBriefing,
  generateMonthlyGrowthStory,
  generateWeeklyGrowthReview,
} from '@/features/coaching/briefingService';
import { getGrowthInsights } from '@/features/insights/insightsService';
import { recordMemory } from '@/features/memory/memoryEngine';
import {
  containsPromptInjection,
  retrieveRelevantMemories,
  sanitizeUntrustedData,
} from '@/features/memory/memoryRetrieval';
import {
  AIConversation,
  AIMessage,
  MiloIntent,
  MiloStructuredResponse,
} from '@/types/ai';
import { MascotState, UserConsents } from '@/types/domain';
import { nowIso } from '@/utilities/date';
import { generateId } from '@/utilities/id';

const ALLOWED_MASCOT_STATES = new Set<MascotState>([
  'idle',
  'blinking',
  'greeting',
  'waving',
  'walking',
  'running',
  'thinking',
  'listening',
  'reading',
  'writing',
  'studying',
  'exercising',
  'meditating',
  'drinking_water',
  'stretching',
  'sleeping',
  'waking_up',
  'gardening',
  'celebrating',
  'dancing',
  'encouraging',
  'reflecting',
  'focus_mode',
  'calm_recovery',
  'milestone_celebration',
]);

export function validateMiloStructuredResponse(
  res: MiloStructuredResponse,
): boolean {
  if (!res.responseId || !res.conversationId || !res.message) return false;
  if (!ALLOWED_MASCOT_STATES.has(res.animationIntent)) return false;
  return true;
}

export async function getOrCreateConversation(
  userId: string,
  conversationId?: string,
): Promise<AIConversation> {
  const db = await getDatabase();
  if (conversationId) {
    const existing = await db.getFirstAsync<any>(
      'SELECT * FROM ai_conversations WHERE id = ? AND user_id = ? AND deleted_at IS NULL;',
      [conversationId, userId],
    );
    if (existing) {
      return {
        id: existing.id,
        userId: existing.user_id,
        title: existing.title,
        summary: existing.summary,
        createdAt: existing.created_at,
        updatedAt: existing.updated_at,
      };
    }
  }

  const latest = await db.getFirstAsync<any>(
    'SELECT * FROM ai_conversations WHERE user_id = ? AND deleted_at IS NULL ORDER BY updated_at DESC LIMIT 1;',
    [userId],
  );
  if (latest && !conversationId) {
    return {
      id: latest.id,
      userId: latest.user_id,
      title: latest.title,
      summary: latest.summary,
      createdAt: latest.created_at,
      updatedAt: latest.updated_at,
    };
  }

  const id = generateId('cnv');
  const ts = nowIso();
  await db.runAsync(
    `INSERT INTO ai_conversations (id, user_id, title, summary, created_at, updated_at)
     VALUES (?, ?, 'Chat with Milo', NULL, ?, ?);`,
    [id, userId, ts, ts],
  );

  return {
    id,
    userId,
    title: 'Chat with Milo',
    summary: null,
    createdAt: ts,
    updatedAt: ts,
  };
}

export async function listConversationMessages(
  conversationId: string,
  userId: string,
): Promise<AIMessage[]> {
  const db = await getDatabase();
  const rows = await db.getAllAsync<any>(
    `SELECT * FROM ai_messages WHERE conversation_id = ? AND user_id = ? ORDER BY created_at ASC;`,
    [conversationId, userId],
  );
  return rows.map((r) => ({
    id: r.id,
    conversationId: r.conversation_id,
    userId: r.user_id,
    role: r.role,
    content: r.content,
    structuredResponse: r.structured_response_json
      ? JSON.parse(r.structured_response_json)
      : null,
    createdAt: r.created_at,
  }));
}

export async function orchestrateMiloTurn(params: {
  userId: string;
  userMessage: string;
  consents: UserConsents;
  conversationId?: string;
  companionName?: string;
  companionSpecies?: string;
}): Promise<{ conversation: AIConversation; response: MiloStructuredResponse }> {
  const companionName = params.companionName?.trim() || 'Milo';
  const db = await getDatabase();
  const conversation = await getOrCreateConversation(
    params.userId,
    params.conversationId,
  );
  const cleanInput = sanitizeUntrustedData(params.userMessage.trim());
  const runId = generateId('run');
  const ts = nowIso();

  // Save user message
  await db.runAsync(
    `INSERT INTO ai_messages (id, conversation_id, user_id, role, content, structured_response_json, created_at)
     VALUES (?, ?, ?, 'user', ?, NULL, ?);`,
    [generateId('msg'), conversation.id, params.userId, cleanInput, ts],
  );

  // Prompt injection protection
  if (containsPromptInjection(cleanInput)) {
    const safeResp: MiloStructuredResponse = {
      responseId: generateId('rsp'),
      conversationId: conversation.id,
      message:
        'I can help with your habits, routines, goals, and reflections, while keeping your privacy and approval controls protected.',
      intent: 'general_coaching',
      animationIntent: 'listening',
      memoryReferences: [],
      proposedActions: [],
      requiresApproval: false,
      explanation: 'Blocked instruction-override attempt.',
      suggestedFollowUps: ['What should I focus on today?', 'Review my goals'],
      uncertaintyNote: null,
      executionStatus: 'answered',
      navigationDestination: null,
      sourceMode: 'local_deterministic',
    };
    await saveMiloResponse(conversation.id, params.userId, safeResp);
    return { conversation, response: safeResp };
  }

  const lower = cleanInput.toLowerCase();
  const memoryCtx = await retrieveRelevantMemories({
    actorUserId: params.userId,
    targetUserId: params.userId,
    query: cleanInput,
    consents: params.consents,
    limit: 5,
  });

  await logToolCall({
    runId,
    actorUserId: params.userId,
    targetUserId: params.userId,
    toolName: 'get_relevant_memories',
    status: 'executed',
  });

  const learnedPrefs = await listLearningPreferences(params.userId);
  const memRefs = memoryCtx.memories.map((m) => ({
    memoryId: m.id,
    title: m.title,
    summary: m.summary,
  }));

  let intent: MiloIntent = 'general_coaching';
  let animationIntent: MascotState = 'thinking';
  let message = '';
  let explanation = `Generated locally for ${companionName} using Bloom Intelligence Local.`;
  const proposedActions: MiloStructuredResponse['proposedActions'] = [];
  let suggestedFollowUps = [
    'What should I focus on today?',
    'How have I improved?',
    'Create a morning routine',
  ];
  let uncertaintyNote: string | null = null;
  let navigationDestination: MiloStructuredResponse['navigationDestination'] = null;

  // 1. Memory save: "remember that I prefer..."
  if (lower.includes('remember that') || lower.includes('i prefer ')) {
    intent = 'memory_save';
    animationIntent = 'writing';
    const prefSummary = cleanInput.replace(/^milo,?\s*/i, '');
    if (params.consents.memoryEnabled && params.consents.profileMemoryEnabled) {
      await recordMemory({
        userId: params.userId,
        category: 'profile',
        title: 'Confirmed Personal Preference',
        summary: prefSummary,
        structuredContent: { rawPreference: prefSummary },
        confidenceScore: 1.0,
        confirmationStatus: 'confirmed',
      });
      if (lower.includes('evening')) {
        await upsertLearningPreference({
          userId: params.userId,
          preferenceKey: 'preferred_time_of_day',
          preferredValue: 'evening',
        });
      }
      message = `Got it! I’ll remember: "${prefSummary}". You can review or remove this anytime in Me → My Memory.`;
    } else {
      message =
        'Memory saving is currently turned off in your privacy settings. You can enable it in Me → My Memory.';
    }
  }
  // 2. Memory recall: "what do you remember about me"
  else if (
    lower.includes('what do you remember') ||
    lower.includes('my memory')
  ) {
    intent = 'memory_recall';
    animationIntent = 'reflecting';
    if (memoryCtx.memories.length === 0) {
      message =
        "I don't have any saved personal memories yet. As we talk or as you complete Daily Blooms, confirmed details will appear here.";
      uncertaintyNote = 'No stored memories found.';
    } else {
      const bullets = memoryCtx.memories
        .map((m) => `• ${m.title}: ${m.summary}`)
        .join('\n');
      message = `Here is what I remember from your Bloom Memory:\n${bullets}`;
    }
  }
  // 3. Habit creation: "read for 15 minutes every evening at 8 pm" or "habit"
  else if (
    (lower.includes('want to read') ||
      lower.includes('create a habit') ||
      lower.includes('build a habit') ||
      lower.includes('reading habit') ||
      lower.includes('every evening') ||
      lower.includes('every morning')) &&
    !lower.includes('routine')
  ) {
    intent = 'habit_creation';
    animationIntent = 'writing';
    const minMatch = cleanInput.match(/(\d+)\s*(min|minute|minutes|pages)/i);
    const targetValue = minMatch ? Number(minMatch[1]) : 15;
    const unit = minMatch && minMatch[2].toLowerCase().startsWith('page') ? 'pages' : 'min';
    const isEvening = lower.includes('evening') || lower.includes('8 pm') || lower.includes('20:00');
    const scheduledTime = isEvening ? '20:00' : lower.includes('morning') ? '08:00' : null;
    const title = lower.includes('read')
      ? `Read for ${targetValue} ${unit}`
      : cleanInput.replace(/^milo,?\s*/i, '').slice(0, 48);

    const proposal = await createActionProposal({
      conversationId: conversation.id,
      userId: params.userId,
      toolName: 'create_habit',
      title: `Create Daily Bloom: ${title}`,
      previewText: `${targetValue} ${unit} · ${scheduledTime ? `Scheduled at ${scheduledTime}` : 'Flexible daily'}`,
      payload: {
        kind: 'create_habit',
        data: {
          title,
          category: lower.includes('read') ? 'education' : 'personal_development',
          targetType: 'duration',
          targetValue,
          unit,
          scheduledTime,
          reminderEnabled: Boolean(scheduledTime),
        },
      },
    });
    proposedActions.push(proposal);
    message = `I’ve prepared a Daily Bloom proposal for "${title}"${scheduledTime ? ` at ${scheduledTime}` : ''}. Approve below to add it to your Today dashboard.`;
    explanation = 'Level 2 proposal created; awaiting Level 3 user approval.';
  }
  // 4. 30-day / 90-day Bloom Plan
  else if (
    lower.includes('plan') ||
    lower.includes('90-day') ||
    lower.includes('ninety-day') ||
    lower.includes('30-day') ||
    lower.includes('thirty-day') ||
    lower.includes('certified') ||
    lower.includes('examination')
  ) {
    intent = 'bloom_plan_creation';
    animationIntent = 'studying';
    const is90 = lower.includes('90') || lower.includes('ninety') || lower.includes('three months');
    const durationDays = is90 ? 90 : 30;
    const planTitle = is90 ? '90-Day Personal Growth Plan' : '30-Day Growth Plan';
    const proposal = await createActionProposal({
      conversationId: conversation.id,
      userId: params.userId,
      toolName: 'create_bloom_plan',
      title: `Create ${planTitle}`,
      previewText: `${durationDays} days · 3 weekly milestones · 15 min/day`,
      payload: {
        kind: 'create_bloom_plan',
        data: {
          title: planTitle,
          objective: cleanInput,
          durationDays,
          estimatedDailyMinutes: 15,
          milestones: [
            { title: 'Week 1: Establish a gentle 15-minute daily rhythm', targetWeek: 1 },
            { title: 'Week 4: Review progress & refine schedule', targetWeek: 4 },
            {
              title: is90 ? 'Week 12: Complete final milestone & reflection' : 'Week 4+: Celebrate 30-day consistency',
              targetWeek: is90 ? 12 : 4,
            },
          ],
          supportingHabits: [
            {
              title: 'Daily 15-minute focused practice',
              category: 'education',
              targetType: 'duration',
              targetValue: 15,
              unit: 'min',
              scheduledTime: learnedPrefs.some((p) => p.preferredValue === 'evening')
                ? '19:30'
                : '08:30',
              reminderEnabled: true,
            },
          ],
        },
      },
    });
    proposedActions.push(proposal);
    message = `I’ve drafted a ${durationDays}-day Bloom Plan with milestones and a 15-minute daily habit. Review and approve below to start!`;
  }
  // 5. Routine planning
  else if (lower.includes('routine')) {
    intent = 'routine_planning';
    animationIntent = 'writing';
    const isEvening =
      lower.includes('evening') ||
      learnedPrefs.some((p) => p.preferredValue === 'evening');
    const kind = isEvening ? 'evening' : 'morning';
    const proposal = await createActionProposal({
      conversationId: conversation.id,
      userId: params.userId,
      toolName: 'create_routine',
      title: `Create ${kind === 'evening' ? 'Evening' : 'Morning'} Bloom Loop`,
      previewText: `3 gentle steps (~12 min)`,
      payload: {
        kind: 'create_routine',
        data: {
          title: kind === 'evening' ? 'Calm Evening Bloom Loop' : 'Gentle Morning Bloom Loop',
          kind,
          steps: [
            { title: 'Drink a glass of water', estimatedMinutes: 2 },
            { title: '5 minutes of stretching or reading', estimatedMinutes: 5 },
            { title: '1-minute calm breath & reflection', estimatedMinutes: 5 },
          ],
        },
      },
    });
    proposedActions.push(proposal);
    message = `I’ve prepared a calm ${kind} Bloom Loop (~12 minutes). Approve below to save it to your Plan tab.`;
  }
  // 6. Recovery / struggling
  else if (
    lower.includes('back on track') ||
    lower.includes('struggling') ||
    lower.includes('missed') ||
    lower.includes('rebloom')
  ) {
    intent = 'recovery_support';
    animationIntent = 'calm_recovery';
    const firstHabit = await db.getFirstAsync<{ id: string; title: string }>(
      'SELECT id, title FROM habits WHERE user_id = ? AND deleted_at IS NULL AND is_archived = 0 LIMIT 1;',
      [params.userId],
    );
    if (firstHabit) {
      const proposal = await createActionProposal({
        conversationId: conversation.id,
        userId: params.userId,
        toolName: 'apply_recovery_plan',
        title: `Activate ReBloom for "${firstHabit.title}"`,
        previewText: 'Scale down to a tiny 2-minute step; all past achievements stay safe.',
        payload: {
          kind: 'apply_recovery_plan',
          data: {
            habitId: firstHabit.id,
            habitTitle: firstHabit.title,
            minimumViableTitle: `Tiny step: ${firstHabit.title}`,
            minimumViableTarget: 1,
            reason: 'Gentle restart requested in conversation',
          },
        },
      });
      proposedActions.push(proposal);
      message = `Yesterday doesn’t erase any of your progress. Let’s scale "${firstHabit.title}" down to a tiny step today—approve below if that feels good.`;
    } else {
      message =
        'Every fresh start counts. When you’re ready, we can plant one tiny 2-minute Daily Bloom together.';
    }
  }
  // 7. Historical progress summary
  else if (
    lower.includes('improved') ||
    lower.includes('progress') ||
    lower.includes('how am i doing')
  ) {
    intent = 'progress_summary';
    animationIntent = 'explaining' as MascotState;
    if (!ALLOWED_MASCOT_STATES.has(animationIntent)) {
      animationIntent = 'reflecting';
    }
    const insights = await getGrowthInsights(params.userId);
    if (insights.lifetimeCompletions === 0 && insights.totalFocusMinutes === 0) {
      message =
        "You're just getting started! Once you complete your first Daily Bloom or Focus session, I'll share your real progress metrics here.";
      uncertaintyNote = 'Insufficient historical activity to compare yet.';
    } else {
      message = `So far, you’ve completed ${insights.lifetimeCompletions} Daily Blooms (${insights.sevenDayRate}% 7-day consistency) and ${insights.totalFocusMinutes} minutes in Focus Bloom. ${insights.thenAndNow.message}`;
    }
    navigationDestination = '/(tabs)/journey';
  }
  // 8. Weekly review
  else if (lower.includes('weekly')) {
    intent = 'weekly_review';
    animationIntent = 'reflecting';
    const review = await generateWeeklyGrowthReview(params.userId);
    message = review.summary;
  }
  // 9. Monthly story
  else if (lower.includes('monthly')) {
    intent = 'monthly_story';
    animationIntent = 'reflecting';
    const story = await generateMonthlyGrowthStory(params.userId);
    message = story.summary;
  }
  // 10. Today focus / daily briefing
  else {
    intent = 'daily_briefing';
    animationIntent = 'encouraging';
    const briefing = await generateDailyBriefing(params.userId, 'morning_bloom');
    const prefHint =
      learnedPrefs.length > 0
        ? ` (Noting your preference for ${learnedPrefs[0].preferredValue}.)`
        : '';
    message = `${briefing.summary}${prefHint}`;
    suggestedFollowUps = [
      'Create a reading habit',
      'How have I improved?',
      'Help me get back on track',
    ];
  }

  // Ensure allowlisted mascot state
  if (!ALLOWED_MASCOT_STATES.has(animationIntent)) {
    animationIntent = 'idle';
  }

  const response: MiloStructuredResponse = {
    responseId: generateId('rsp'),
    conversationId: conversation.id,
    message,
    intent,
    animationIntent,
    memoryReferences: memRefs,
    proposedActions,
    requiresApproval: proposedActions.length > 0,
    explanation,
    suggestedFollowUps,
    uncertaintyNote,
    executionStatus:
      proposedActions.length > 0 ? 'awaiting_approval' : 'answered',
    navigationDestination,
    sourceMode: 'local_deterministic',
  };

  if (!validateMiloStructuredResponse(response)) {
    throw new Error('Invalid MiloStructuredResponse');
  }

  await saveMiloResponse(conversation.id, params.userId, response);
  return { conversation, response };
}

async function saveMiloResponse(
  conversationId: string,
  userId: string,
  response: MiloStructuredResponse,
): Promise<void> {
  const db = await getDatabase();
  const msgId = generateId('msg');
  const ts = nowIso();

  await db.withTransactionAsync(async () => {
    await db.runAsync(
      `INSERT INTO ai_messages (id, conversation_id, user_id, role, content, structured_response_json, created_at)
       VALUES (?, ?, ?, 'milo', ?, ?, ?);`,
      [msgId, conversationId, userId, response.message, JSON.stringify(response), ts],
    );
    await db.runAsync(
      `UPDATE ai_conversations SET updated_at = ? WHERE id = ?;`,
      [ts, conversationId],
    );
    for (const ref of response.memoryReferences) {
      await db.runAsync(
        `INSERT INTO agent_memory_references (id, message_id, memory_id, relevance_score, created_at)
         VALUES (?, ?, ?, 1.0, ?);`,
        [generateId('amr'), msgId, ref.memoryId, ts],
      );
    }
  });
}
