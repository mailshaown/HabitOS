import { create } from 'zustand';
import {
  getOrCreateGuestUser,
  updateMascotProfile,
  updateUserConsents,
  updateUserPreferences,
  updateUserProfile,
} from '@/database/repositories/userRepository';
import {
  createHabit,
  CreateHabitInput,
  listActiveHabits,
  listHabitEventsForDate,
  recordHabitEvent,
  undoHabitEventsForDate,
  updateHabit,
} from '@/database/repositories/habitRepository';
import {
  createGoal,
  incrementGoalProgress,
  listGoals,
} from '@/database/repositories/goalRepository';
import {
  createRoutineWithSteps,
  listRoutinesWithSteps,
  recordRoutineCompletion,
  RoutineWithSteps,
} from '@/database/repositories/routineRepository';
import {
  listBehavioralInsights,
  processBloomMemoryPipeline,
  recordMemory,
} from '@/features/memory/memoryEngine';
import {
  buildMiloContextMessage,
  generateDeterministicRecommendations,
  MiloContextMessage,
  resolveRecommendation,
} from '@/features/coaching/bloomGuide';
import {
  evaluateAndUnlockAchievements,
  listAchievements,
} from '@/features/insights/insightsService';
import { getSeedBalance } from '@/features/rewards/seedLedger';
import { getTodayWaterMl, logWaterIntake } from '@/features/focus/focusRepository';
import {
  AchievementEvent,
  BehavioralInsight,
  CoachingRecommendation,
  GardenEnvironment,
  Goal,
  Habit,
  HabitEvent,
  MascotProfile,
  MascotState,
  NotificationPreferences,
  User,
  UserConsents,
  UserPreferences,
  UserProfile,
} from '@/types/domain';
import { toLocalDateKey } from '@/utilities/date';
import { getDatabase } from '@/database/client';

interface BloomieState {
  isInitialized: boolean;
  isLoading: boolean;
  user: User | null;
  profile: UserProfile | null;
  preferences: UserPreferences | null;
  consents: UserConsents | null;
  mascot: MascotProfile | null;
  garden: GardenEnvironment | null;
  notificationPrefs: NotificationPreferences | null;

  habits: Habit[];
  todayEvents: HabitEvent[];
  routines: RoutineWithSteps[];
  goals: Goal[];
  insights: BehavioralInsight[];
  recommendations: CoachingRecommendation[];
  achievements: AchievementEvent[];
  seedBalance: number;
  todayWaterMl: number;
  lifetimeCompletions: number;

  miloStateOverride: MascotState | null;
  miloMessage: MiloContextMessage | null;

  initialize: () => Promise<void>;
  refreshAll: () => Promise<void>;
  completeOnboarding: (params: {
    displayName: string;
    priorities: string[];
    challenges: string[];
    dailyAvailableMinutes: number;
    preferredRoutines: string[];
    personality: UserPreferences['mascotPersonality'];
    starterHabits: Omit<CreateHabitInput, 'userId'>[];
    mascotName: string;
    mascotSpecies?: MascotProfile['species'];
  }) => Promise<void>;

  addHabit: (input: Omit<CreateHabitInput, 'userId'>) => Promise<void>;
  toggleHabitPause: (habitId: string, isPaused: boolean) => Promise<void>;
  archiveHabit: (habitId: string) => Promise<void>;
  completeHabit: (habit: Habit, partialValue?: number) => Promise<void>;
  undoHabitToday: (habitId: string) => Promise<void>;

  addGoal: (params: Parameters<typeof createGoal>[0]) => Promise<void>;
  addRoutine: (
    params: Omit<Parameters<typeof createRoutineWithSteps>[0], 'userId'>,
  ) => Promise<void>;
  completeRoutine: (
    routineId: string,
    completedStepIds: string[],
    totalSteps: number,
  ) => Promise<void>;

  logWater: (amountMl?: number) => Promise<void>;
  handleRecommendation: (
    rec: CoachingRecommendation,
    decision: 'accepted' | 'rejected',
  ) => Promise<void>;

  setPreferences: (
    patch: Parameters<typeof updateUserPreferences>[1],
  ) => Promise<void>;
  setConsents: (
    patch: Parameters<typeof updateUserConsents>[1],
  ) => Promise<void>;
  setMascot: (
    patch: Parameters<typeof updateMascotProfile>[1],
  ) => Promise<void>;
  triggerMiloState: (state: MascotState, durationMs?: number) => void;
}

export const useBloomieStore = create<BloomieState>((set, get) => ({
  isInitialized: false,
  isLoading: true,
  user: null,
  profile: null,
  preferences: null,
  consents: null,
  mascot: null,
  garden: null,
  notificationPrefs: null,
  habits: [],
  todayEvents: [],
  routines: [],
  goals: [],
  insights: [],
  recommendations: [],
  achievements: [],
  seedBalance: 0,
  todayWaterMl: 0,
  lifetimeCompletions: 0,
  miloStateOverride: null,
  miloMessage: null,

  initialize: async () => {
    set({ isLoading: true });
    try {
      const bundle = await getOrCreateGuestUser();
      set({
        user: bundle.user,
        profile: bundle.profile,
        preferences: bundle.preferences,
        consents: bundle.consents,
        mascot: bundle.mascot,
        garden: bundle.garden,
        notificationPrefs: bundle.notificationPrefs,
      });
      await get().refreshAll();
      set({ isInitialized: true, isLoading: false });
    } catch (error) {
      console.error('Failed to initialize Bloomie:', error);
      set({ isLoading: false });
    }
  },

  refreshAll: async () => {
    const { user, profile, preferences, consents } = get();
    if (!user || !profile || !preferences || !consents) return;

    const db = await getDatabase();
    const today = toLocalDateKey();

    const [
      habits,
      todayEvents,
      routines,
      goals,
      insights,
      recommendations,
      achievements,
      seedBalance,
      todayWaterMl,
      lifetimeRow,
    ] = await Promise.all([
      listActiveHabits(user.id),
      listHabitEventsForDate(user.id, today),
      listRoutinesWithSteps(user.id),
      listGoals(user.id),
      listBehavioralInsights(user.id),
      generateDeterministicRecommendations(user.id),
      listAchievements(user.id),
      getSeedBalance(user.id),
      getTodayWaterMl(user.id),
      db.getFirstAsync<{ cnt: number }>(
        `SELECT COUNT(*) AS cnt FROM habit_events WHERE user_id = ? AND event_type = 'completed';`,
        [user.id],
      ),
    ]);

    const lifetimeCompletions = lifetimeRow?.cnt ?? 0;

    // Check if returning after >= 3 days of inactivity
    const lastEventRow = await db.getFirstAsync<{ event_date: string }>(
      `SELECT event_date FROM habit_events WHERE user_id = ? AND event_date < ? ORDER BY event_date DESC LIMIT 1;`,
      [user.id, today],
    );
    let isReturningAfterBreak = false;
    if (lastEventRow) {
      const diffMs =
        new Date(today).getTime() - new Date(lastEventRow.event_date).getTime();
      const diffDays = diffMs / (1000 * 60 * 60 * 24);
      if (diffDays >= 3 && todayEvents.length === 0) {
        isReturningAfterBreak = true;
      }
    }

    const miloMessage = buildMiloContextMessage({
      displayName: profile.displayName,
      personality: preferences.mascotPersonality,
      habits,
      todayEvents,
      totalLifetimeCompletions: lifetimeCompletions,
      insights,
      isReturningAfterBreak,
    });

    set({
      habits,
      todayEvents,
      routines,
      goals,
      insights,
      recommendations,
      achievements,
      seedBalance,
      todayWaterMl,
      lifetimeCompletions,
      miloMessage,
    });
  },

  completeOnboarding: async (params) => {
    const { user, consents } = get();
    if (!user) return;

    await updateUserProfile(user.id, {
      displayName: params.displayName || 'Friend',
      priorities: params.priorities,
      challenges: params.challenges,
      dailyAvailableMinutes: params.dailyAvailableMinutes,
      preferredRoutines: params.preferredRoutines,
      onboardingCompleted: true,
    });

    await updateUserPreferences(user.id, {
      mascotPersonality: params.personality,
    });

    if (params.mascotName.trim() || params.mascotSpecies) {
      await updateMascotProfile(user.id, {
        ...(params.mascotName.trim() ? { name: params.mascotName.trim() } : {}),
        ...(params.mascotSpecies ? { species: params.mascotSpecies } : {}),
      });
    }

    for (const h of params.starterHabits) {
      await createHabit({ ...h, userId: user.id });
    }

    if (consents?.memoryEnabled && consents.profileMemoryEnabled) {
      await recordMemory({
        userId: user.id,
        category: 'profile',
        title: 'Personal Growth Priorities',
        summary: `Focused on ${params.priorities.join(', ') || 'steady daily growth'} with ~${params.dailyAvailableMinutes} min/day.`,
        structuredContent: {
          priorities: params.priorities,
          dailyAvailableMinutes: params.dailyAvailableMinutes,
        },
        confidenceScore: 1,
        confirmationStatus: 'confirmed',
      });
    }

    const bundle = await getOrCreateGuestUser();
    set({
      profile: bundle.profile,
      preferences: bundle.preferences,
      mascot: bundle.mascot,
    });
    await get().refreshAll();
  },

  addHabit: async (input) => {
    const { user } = get();
    if (!user) return;
    await createHabit({ ...input, userId: user.id });
    await get().refreshAll();
  },

  toggleHabitPause: async (habitId, isPaused) => {
    await updateHabit(habitId, { isPaused });
    await get().refreshAll();
  },

  archiveHabit: async (habitId) => {
    await updateHabit(habitId, { isArchived: true });
    await get().refreshAll();
  },

  completeHabit: async (habit, partialValue) => {
    const { user, consents } = get();
    if (!user || !consents) return;

    const isPartial =
      partialValue !== undefined && partialValue < habit.targetValue;
    const value = partialValue ?? habit.targetValue;

    await recordHabitEvent({
      habitId: habit.id,
      userId: user.id,
      eventType: isPartial ? 'partial' : 'completed',
      value,
    });

    if (!isPartial && habit.goalId) {
      await incrementGoalProgress(habit.goalId, 1);
    }

    await evaluateAndUnlockAchievements(user.id);
    await processBloomMemoryPipeline(user.id, consents);
    get().triggerMiloState(isPartial ? 'encouraging' : 'celebrating', 2400);
    await get().refreshAll();
  },

  undoHabitToday: async (habitId) => {
    const { user } = get();
    if (!user) return;
    await undoHabitEventsForDate(habitId, user.id);
    await get().refreshAll();
  },

  addGoal: async (params) => {
    await createGoal(params);
    await get().refreshAll();
  },

  addRoutine: async (params) => {
    const { user } = get();
    if (!user) return;
    await createRoutineWithSteps({ ...params, userId: user.id });
    await get().refreshAll();
  },

  completeRoutine: async (routineId, completedStepIds, totalSteps) => {
    const { user } = get();
    if (!user) return;
    await recordRoutineCompletion({
      routineId,
      userId: user.id,
      completedStepIds,
      totalSteps,
    });
    get().triggerMiloState('celebrating', 2400);
    await get().refreshAll();
  },

  logWater: async (amountMl = 250) => {
    const { user } = get();
    if (!user) return;
    await logWaterIntake(user.id, amountMl);
    get().triggerMiloState('drinking_water', 2000);
    await get().refreshAll();
  },

  handleRecommendation: async (rec, decision) => {
    await resolveRecommendation(rec.id, decision);
    if (
      decision === 'accepted' &&
      rec.habitId &&
      rec.recommendationType === 'increase_target'
    ) {
      const habit = get().habits.find((h) => h.id === rec.habitId);
      if (habit) {
        const nextTarget = Math.max(
          habit.targetValue + 1,
          Math.round(habit.targetValue * 1.25),
        );
        await updateHabit(habit.id, { targetValue: nextTarget });
      }
    }
    await get().refreshAll();
  },

  setPreferences: async (patch) => {
    const { user } = get();
    if (!user) return;
    await updateUserPreferences(user.id, patch);
    const bundle = await getOrCreateGuestUser();
    set({ preferences: bundle.preferences });
    await get().refreshAll();
  },

  setConsents: async (patch) => {
    const { user } = get();
    if (!user) return;
    await updateUserConsents(user.id, patch);
    const bundle = await getOrCreateGuestUser();
    set({ consents: bundle.consents });
    await get().refreshAll();
  },

  setMascot: async (patch) => {
    const { user } = get();
    if (!user) return;
    await updateMascotProfile(user.id, patch);
    const bundle = await getOrCreateGuestUser();
    set({ mascot: bundle.mascot });
  },

  triggerMiloState: (state, durationMs = 2200) => {
    set({ miloStateOverride: state });
    setTimeout(() => {
      set((curr) =>
        curr.miloStateOverride === state ? { miloStateOverride: null } : curr,
      );
    }, durationMs);
  },
}));
