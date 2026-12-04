import { buildMiloContextMessage } from '@/features/coaching/bloomGuide';
import { suggestMinimumViableHabit } from '@/features/recovery/rebloomService';
import { isWithinQuietHours } from '@/services/notificationEngine';
import { Habit } from '@/types/domain';
import { buildIdempotencyKey } from '@/utilities/id';

const sampleHabit: Habit = {
  id: 'hab_1',
  userId: 'usr_1',
  title: 'Exercise for 30 minutes',
  description: null,
  category: 'health_fitness',
  polarity: 'build',
  targetType: 'duration',
  targetValue: 30,
  unit: 'min',
  recurrenceType: 'daily',
  recurrenceDays: [0, 1, 2, 3, 4, 5, 6],
  scheduledTime: null,
  isFlexible: true,
  isPaused: false,
  isArchived: false,
  goalId: null,
  sortOrder: 0,
  createdAt: '2026-12-01T00:00:00.000Z',
  updatedAt: '2026-12-01T00:00:00.000Z',
  deletedAt: null,
  version: 1,
};

describe('Bloomie Core Logic', () => {
  it('generates deterministic idempotency keys', () => {
    const k1 = buildIdempotencyKey('seed_habit', 'hab_1', '2026-12-03');
    const k2 = buildIdempotencyKey('seed_habit', 'hab_1', '2026-12-03');
    expect(k1).toBe(k2);
    expect(k1).toBe('seed_habit:hab_1:2026-12-03');
  });

  it('suggests compassionate minimum viable habits in ReBloom', () => {
    const mvh = suggestMinimumViableHabit(sampleHabit);
    expect(mvh.target).toBeLessThan(sampleHabit.targetValue);
    expect(mvh.title.toLowerCase()).toContain('stretch');
  });

  it('celebrates returning after inactivity without erasing achievements', () => {
    const msg = buildMiloContextMessage({
      displayName: 'Alex',
      personality: 'gentle_companion',
      habits: [sampleHabit],
      todayEvents: [],
      totalLifetimeCompletions: 42,
      insights: [],
      isReturningAfterBreak: true,
    });
    expect(msg.headline).toContain('Welcome back, Alex');
    expect(msg.subtext).toContain('42 Daily Blooms');
    expect(msg.mascotState).toBe('waving');
  });

  it('never fabricates achievements on cold start', () => {
    const msg = buildMiloContextMessage({
      displayName: 'Alex',
      personality: 'gentle_companion',
      habits: [],
      todayEvents: [],
      totalLifetimeCompletions: 0,
      insights: [],
      isReturningAfterBreak: false,
    });
    expect(msg.mascotState).toBe('greeting');
    expect(msg.subtext).not.toContain('100');
  });

  it('respects overnight quiet hours', () => {
    expect(isWithinQuietHours(23, 30, '22:00', '07:00')).toBe(true);
    expect(isWithinQuietHours(6, 15, '22:00', '07:00')).toBe(true);
    expect(isWithinQuietHours(9, 0, '22:00', '07:00')).toBe(false);
  });
});
