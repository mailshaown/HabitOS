import {
  DeterministicCoachProvider,
  RemoteAIProxyProvider,
  validateAIProposalResponse,
} from '@/services/aiProvider';
import { UserConsents } from '@/types/domain';

const baseConsents: UserConsents = {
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
  createdAt: '2026-12-01T00:00:00.000Z',
  updatedAt: '2026-12-01T00:00:00.000Z',
  deletedAt: null,
  version: 1,
};

describe('AI Provider Abstraction & Safeguards', () => {
  it('validates structured AI proposals and rejects malformed ones', () => {
    expect(
      validateAIProposalResponse({
        recommendationType: 'recovery_plan',
        suggestedAction: 'Scale down to 5 minutes',
        reason: 'Recent consistency dipped',
        evidenceRefs: ['14d:30%'],
        confidence: 0.85,
        requiresConfirmation: true,
      }),
    ).toBe(true);

    expect(
      validateAIProposalResponse({
        recommendationType: 'recovery_plan',
        suggestedAction: 'Scale down',
        requiresConfirmation: false, // Must require confirmation
      }),
    ).toBe(false);
  });

  it('uses deterministic local coaching when external AI is disabled', async () => {
    const proxy = new RemoteAIProxyProvider('https://example.invalid/ai');
    const res = await proxy.generateCoachingProposal({
      objective: 'Build reading habit',
      recentCompletionRate: 30,
      confirmedPreferences: [],
      personality: 'gentle_companion',
      consents: baseConsents,
    });
    expect(res.recommendationType).toBe('recovery_plan');
    expect(res.requiresConfirmation).toBe(true);
  });

  it('suggests habit stacking when consistency is high', async () => {
    const coach = new DeterministicCoachProvider();
    const res = await coach.generateCoachingProposal({
      objective: 'Morning routine',
      recentCompletionRate: 90,
      confirmedPreferences: ['morning'],
      personality: 'productivity_mentor',
      consents: baseConsents,
    });
    expect(res.recommendationType).toBe('habit_stack');
  });
});
