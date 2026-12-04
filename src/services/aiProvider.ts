import { MascotPersonality, UserConsents } from '@/types/domain';

export interface AIProposalResponse {
  recommendationType:
    | 'increase_target'
    | 'reduce_target'
    | 'schedule_adjustment'
    | 'habit_stack'
    | 'recovery_plan'
    | 'starter_habit'
    | 'encouragement';
  suggestedAction: string;
  reason: string;
  evidenceRefs: string[];
  confidence: number;
  requiresConfirmation: true;
}

export interface AICoachContext {
  objective: string;
  recentCompletionRate: number;
  confirmedPreferences: string[];
  personality: MascotPersonality;
  consents: UserConsents;
}

export interface AIProvider {
  readonly id: 'deterministic' | 'remote_proxy';
  generateCoachingProposal(
    ctx: AICoachContext,
  ): Promise<AIProposalResponse>;
}

export function validateAIProposalResponse(
  raw: unknown,
): raw is AIProposalResponse {
  if (!raw || typeof raw !== 'object') return false;
  const obj = raw as Record<string, unknown>;
  return (
    typeof obj.recommendationType === 'string' &&
    typeof obj.suggestedAction === 'string' &&
    obj.suggestedAction.length > 0 &&
    typeof obj.reason === 'string' &&
    Array.isArray(obj.evidenceRefs) &&
    typeof obj.confidence === 'number' &&
    obj.confidence >= 0 &&
    obj.confidence <= 1 &&
    obj.requiresConfirmation === true
  );
}

export class DeterministicCoachProvider implements AIProvider {
  readonly id = 'deterministic' as const;

  async generateCoachingProposal(
    ctx: AICoachContext,
  ): Promise<AIProposalResponse> {
    if (ctx.recentCompletionRate < 40) {
      return {
        recommendationType: 'recovery_plan',
        suggestedAction:
          'Switch one challenging habit to a 2-minute minimum viable version for 3 days.',
        reason: `Your recent completion rate is ${ctx.recentCompletionRate}%. Scaling down temporarily protects momentum without pressure.`,
        evidenceRefs: [`recent_completion_rate:${ctx.recentCompletionRate}%`],
        confidence: 0.85,
        requiresConfirmation: true,
      };
    }

    if (ctx.recentCompletionRate >= 80) {
      return {
        recommendationType: 'habit_stack',
        suggestedAction:
          'Pair a new 2-minute reflection with your most consistent existing habit.',
        reason: `You've maintained ${ctx.recentCompletionRate}% consistency recently—an ideal foundation for a gentle Bloom Loop.`,
        evidenceRefs: [`recent_completion_rate:${ctx.recentCompletionRate}%`],
        confidence: 0.88,
        requiresConfirmation: true,
      };
    }

    return {
      recommendationType: 'encouragement',
      suggestedAction:
        'Keep your current targets steady this week and celebrate each completed Daily Bloom.',
      reason: `You are progressing at ${ctx.recentCompletionRate}%. Consistency over intensity builds lasting habits.`,
      evidenceRefs: [`recent_completion_rate:${ctx.recentCompletionRate}%`],
      confidence: 0.8,
      requiresConfirmation: true,
    };
  }
}

export class RemoteAIProxyProvider implements AIProvider {
  readonly id = 'remote_proxy' as const;
  private readonly fallback = new DeterministicCoachProvider();

  constructor(private readonly edgeFunctionUrl: string | undefined) {}

  async generateCoachingProposal(
    ctx: AICoachContext,
  ): Promise<AIProposalResponse> {
    if (!ctx.consents.externalAiEnabled || !this.edgeFunctionUrl) {
      return this.fallback.generateCoachingProposal(ctx);
    }

    try {
      const response = await fetch(this.edgeFunctionUrl, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          objective: ctx.objective,
          recentCompletionRate: ctx.recentCompletionRate,
          confirmedPreferences: ctx.confirmedPreferences,
          personality: ctx.personality,
          // Never send journal entries unless explicitly authorized
          journalPersonalizationEnabled:
            ctx.consents.journalPersonalizationEnabled,
        }),
      });

      if (!response.ok) {
        return this.fallback.generateCoachingProposal(ctx);
      }

      const data: unknown = await response.json();
      if (validateAIProposalResponse(data)) {
        return data;
      }
      return this.fallback.generateCoachingProposal(ctx);
    } catch {
      return this.fallback.generateCoachingProposal(ctx);
    }
  }
}
