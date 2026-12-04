import { ThemeMode } from '@/theme/tokens';

export type SyncStatus = 'pending' | 'synced' | 'conflict';

export interface AuditFields {
  createdAt: string;
  updatedAt: string;
  deletedAt: string | null;
  version: number;
}

export interface User extends AuditFields {
  id: string;
  authProvider: 'guest' | 'supabase';
  email: string | null;
  isGuest: boolean;
}

export interface UserProfile extends AuditFields {
  id: string;
  userId: string;
  displayName: string;
  priorities: string[];
  challenges: string[];
  dailyAvailableMinutes: number;
  preferredRoutines: string[];
  onboardingCompleted: boolean;
}

export type MascotPersonality =
  | 'gentle_companion'
  | 'energetic_motivator'
  | 'calm_mindfulness'
  | 'productivity_mentor'
  | 'balanced_companion'
  | 'minimal_interaction';

export interface UserPreferences extends AuditFields {
  id: string;
  userId: string;
  themeMode: ThemeMode;
  reducedMotion: boolean;
  soundEnabled: boolean;
  hapticsEnabled: boolean;
  mascotPersonality: MascotPersonality;
  communicationFrequency: 'low' | 'balanced' | 'frequent';
  animationFrequency: 'minimal' | 'balanced' | 'lively';
  proactiveCoachingEnabled: boolean;
  biometricLockEnabled: boolean;
}

export interface UserConsents extends AuditFields {
  id: string;
  userId: string;
  memoryEnabled: boolean;
  profileMemoryEnabled: boolean;
  behavioralMemoryEnabled: boolean;
  achievementMemoryEnabled: boolean;
  reflectionMemoryEnabled: boolean;
  adaptiveMemoryEnabled: boolean;
  journalPersonalizationEnabled: boolean;
  externalAiEnabled: boolean;
  cloudSyncEnabled: boolean;
}

export type HabitCategory =
  | 'health_fitness'
  | 'mindfulness'
  | 'productivity'
  | 'education'
  | 'career'
  | 'relationships'
  | 'spirituality'
  | 'personal_finance'
  | 'creativity'
  | 'self_care'
  | 'personal_development';

export type HabitTargetType = 'boolean' | 'quantity' | 'duration' | 'time';
export type HabitPolarity = 'build' | 'reduce';
export type RecurrenceType = 'daily' | 'weekly' | 'monthly' | 'custom';

export interface Habit extends AuditFields {
  id: string;
  userId: string;
  title: string;
  description: string | null;
  category: HabitCategory;
  polarity: HabitPolarity;
  targetType: HabitTargetType;
  targetValue: number;
  unit: string;
  recurrenceType: RecurrenceType;
  recurrenceDays: number[]; // 0=Sun .. 6=Sat
  scheduledTime: string | null; // HH:mm
  isFlexible: boolean;
  isPaused: boolean;
  isArchived: boolean;
  goalId: string | null;
  sortOrder: number;
}

export interface HabitSchedule extends AuditFields {
  id: string;
  habitId: string;
  userId: string;
  reminderTime: string | null;
  reminderEnabled: boolean;
  daysOfWeek: number[];
}

export type HabitEventType =
  | 'completed'
  | 'partial'
  | 'skipped'
  | 'rest_day'
  | 'undone';

export interface HabitEvent {
  id: string;
  idempotencyKey: string;
  habitId: string;
  userId: string;
  eventDate: string; // YYYY-MM-DD
  eventType: HabitEventType;
  value: number;
  note: string | null;
  deviceId: string;
  createdAt: string;
}

export type RoutineKind =
  | 'morning'
  | 'evening'
  | 'work'
  | 'study'
  | 'fitness'
  | 'weekend'
  | 'custom';

export interface Routine extends AuditFields {
  id: string;
  userId: string;
  title: string;
  kind: RoutineKind;
  estimatedMinutes: number;
  scheduledTime: string | null;
  isActive: boolean;
}

export interface RoutineStep extends AuditFields {
  id: string;
  routineId: string;
  habitId: string | null;
  title: string;
  estimatedMinutes: number;
  stepOrder: number;
}

export interface RoutineEvent {
  id: string;
  idempotencyKey: string;
  routineId: string;
  userId: string;
  eventDate: string;
  completedStepIds: string[];
  isFullCompletion: boolean;
  createdAt: string;
}

export type GoalHorizon =
  | 'daily'
  | 'weekly'
  | 'monthly'
  | 'annual'
  | 'long_term';

export interface Goal extends AuditFields {
  id: string;
  userId: string;
  title: string;
  description: string | null;
  horizon: GoalHorizon;
  category: HabitCategory;
  targetValue: number;
  currentValue: number;
  unit: string;
  targetDate: string | null;
  plantSpecies: string | null;
  isCompleted: boolean;
}

export interface GoalMilestone extends AuditFields {
  id: string;
  goalId: string;
  userId: string;
  title: string;
  targetValue: number;
  isCompleted: boolean;
  completedAt: string | null;
}

export interface DailyCheckIn extends AuditFields {
  id: string;
  userId: string;
  checkInDate: string;
  moodScore: number; // 1..5
  energyScore: number; // 1..5
  sleepHours: number | null;
  note: string | null;
}

export interface JournalEntry extends AuditFields {
  id: string;
  userId: string;
  entryDate: string;
  entryType:
    | 'daily_reflection'
    | 'gratitude'
    | 'accomplishment'
    | 'challenge'
    | 'free_form'
    | 'weekly_reflection'
    | 'monthly_review';
  prompt: string | null;
  content: string;
  moodScore: number | null;
  energyScore: number | null;
  tags: string[];
}

export type FocusActivity =
  | 'reading'
  | 'studying'
  | 'working'
  | 'writing'
  | 'meditating';

export interface FocusSession extends AuditFields {
  id: string;
  userId: string;
  habitId: string | null;
  activity: FocusActivity;
  plannedMinutes: number;
  actualMinutes: number;
  startedAt: string;
  endedAt: string | null;
  status: 'running' | 'paused' | 'completed' | 'interrupted';
  distractionsCount: number;
  note: string | null;
}

export interface WaterLog {
  id: string;
  idempotencyKey: string;
  userId: string;
  logDate: string;
  amountMl: number;
  createdAt: string;
}

export type MemoryCategory =
  | 'profile'
  | 'behavioral'
  | 'achievement'
  | 'reflection'
  | 'adaptive';

export type MemoryConfirmationStatus =
  | 'observed'
  | 'inferred'
  | 'confirmed'
  | 'rejected';

export interface PersonalMemory extends AuditFields {
  id: string;
  userId: string;
  category: MemoryCategory;
  title: string;
  summary: string;
  structuredContent: Record<string, unknown>;
  confidenceScore: number; // 0..1
  sensitivity: 'standard' | 'private' | 'sensitive';
  confirmationStatus: MemoryConfirmationStatus;
  retentionPolicy: 'permanent' | 'rolling_90d' | 'user_controlled';
}

export interface MemorySourceReference {
  id: string;
  memoryId: string;
  sourceTable: string;
  sourceRecordId: string;
  createdAt: string;
}

export interface BehavioralInsight extends AuditFields {
  id: string;
  userId: string;
  insightKey: string;
  title: string;
  explanation: string;
  evidenceCount: number;
  confidenceScore: number;
  confirmationStatus: MemoryConfirmationStatus;
}

export interface CoachingInteraction {
  id: string;
  userId: string;
  provider: 'deterministic' | 'gemini' | 'openai' | 'anthropic' | 'local';
  promptSummary: string;
  responseText: string;
  createdAt: string;
}

export interface CoachingRecommendation extends AuditFields {
  id: string;
  userId: string;
  recommendationType:
    | 'increase_target'
    | 'reduce_target'
    | 'schedule_adjustment'
    | 'habit_stack'
    | 'recovery_plan'
    | 'starter_habit'
    | 'encouragement';
  habitId: string | null;
  title: string;
  suggestedAction: string;
  reason: string;
  evidenceRefs: string[];
  confidence: number;
  status: 'pending' | 'accepted' | 'modified' | 'rejected';
}

export interface ProgressSnapshot {
  id: string;
  userId: string;
  snapshotDate: string;
  periodType: 'daily' | 'weekly' | 'monthly';
  scheduledCount: number;
  completedCount: number;
  partialCount: number;
  restCount: number;
  focusMinutes: number;
  completionRate: number;
  createdAt: string;
}

export interface Achievement {
  id: string;
  key: string;
  title: string;
  description: string;
  seedReward: number;
  icon: string;
}

export interface AchievementEvent {
  id: string;
  idempotencyKey: string;
  userId: string;
  achievementKey: string;
  title: string;
  description: string;
  unlockedAt: string;
}

export type MascotState =
  | 'idle'
  | 'blinking'
  | 'greeting'
  | 'waving'
  | 'walking'
  | 'running'
  | 'thinking'
  | 'listening'
  | 'reading'
  | 'writing'
  | 'studying'
  | 'exercising'
  | 'meditating'
  | 'drinking_water'
  | 'stretching'
  | 'sleeping'
  | 'waking_up'
  | 'gardening'
  | 'celebrating'
  | 'dancing'
  | 'encouraging'
  | 'reflecting'
  | 'focus_mode'
  | 'calm_recovery'
  | 'milestone_celebration';

export type CompanionSpecies =
  | 'milo_red_panda'
  | 'capybara'
  | 'fox'
  | 'owl'
  | 'rabbit'
  | 'penguin'
  | 'koala'
  | 'otter'
  | 'cat';

export interface MascotProfile extends AuditFields {
  id: string;
  userId: string;
  species: CompanionSpecies;
  name: string;
  equippedOutfit: string | null;
  equippedAccessory: string | null;
}

export interface MascotInventoryItem {
  id: string;
  userId: string;
  itemKey: string;
  itemType: 'outfit' | 'accessory' | 'garden_object' | 'environment';
  title: string;
  unlockedAt: string;
}

export interface GardenEnvironment extends AuditFields {
  id: string;
  userId: string;
  themeKey: 'cozy_meadow' | 'bamboo_grove' | 'autumn_clearing' | 'starlight_glade';
  seasonalMode: 'auto' | 'spring' | 'summer' | 'autumn' | 'winter';
}

export interface GardenObject extends AuditFields {
  id: string;
  userId: string;
  objectKey: string;
  title: string;
  category: 'flower' | 'tree' | 'path' | 'furniture' | 'cabin' | 'water';
  positionX: number;
  positionY: number;
  isPlaced: boolean;
}

export interface PlantProgression extends AuditFields {
  id: string;
  userId: string;
  goalId: string | null;
  species: 'lavender' | 'oak' | 'lotus' | 'bamboo' | 'sunflower';
  nickname: string;
  growthStage: number; // 1..5, never decreases
  totalGrowthPoints: number;
}

export interface BloomSeedTransaction {
  id: string;
  idempotencyKey: string;
  userId: string;
  amount: number; // positive earn, negative spend
  reason: string;
  referenceId: string | null;
  createdAt: string;
}

export interface RecoveryPlan extends AuditFields {
  id: string;
  userId: string;
  habitId: string;
  originalTarget: number;
  minimumViableTitle: string;
  minimumViableTarget: number;
  reason: string;
  isActive: boolean;
}

export interface NotificationPreferences extends AuditFields {
  id: string;
  userId: string;
  enabled: boolean;
  morningGreetingTime: string;
  eveningReflectionTime: string;
  quietHoursStart: string; // HH:mm
  quietHoursEnd: string; // HH:mm
  maxDailyNotifications: number;
  showSensitiveDetailsOnLockScreen: boolean;
}

export interface SyncQueueItem {
  id: string;
  tableName: string;
  recordId: string;
  operation: 'upsert' | 'delete';
  payload: string;
  version: number;
  retryCount: number;
  createdAt: string;
}
