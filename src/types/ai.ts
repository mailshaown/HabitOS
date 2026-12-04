import { HabitCategory, MascotState } from './domain';

export type AgentAuthorizationLevel = 1 | 2 | 3 | 4;

export type MiloIntent =
  | 'greeting'
  | 'daily_briefing'
  | 'progress_summary'
  | 'habit_creation'
  | 'routine_planning'
  | 'goal_planning'
  | 'bloom_plan_creation'
  | 'recovery_support'
  | 'focus_coaching'
  | 'memory_recall'
  | 'memory_save'
  | 'weekly_review'
  | 'monthly_story'
  | 'general_coaching';

export type AgentToolName =
  // Level 1: Read-only
  | 'get_user_profile'
  | 'get_user_preferences'
  | 'get_today_habits'
  | 'get_habit_history'
  | 'get_habit_statistics'
  | 'get_routines'
  | 'get_routine_performance'
  | 'get_goals'
  | 'get_goal_progress'
  | 'get_focus_history'
  | 'get_achievements'
  | 'get_relevant_memories'
  | 'get_growth_insights'
  | 'get_recovery_history'
  | 'get_authorized_calendar_availability'
  | 'get_authorized_journal_summary'
  // Level 2: Planning (propose only)
  | 'propose_habit'
  | 'propose_routine'
  | 'propose_goal'
  | 'propose_milestones'
  | 'propose_habit_stack'
  | 'propose_schedule'
  | 'propose_difficulty_adjustment'
  | 'propose_recovery_plan'
  | 'propose_focus_session'
  | 'generate_personal_growth_plan'
  | 'generate_weekly_review'
  | 'generate_monthly_review'
  // Level 3: Authorized Actions (require explicit approval)
  | 'create_habit'
  | 'update_habit'
  | 'pause_habit'
  | 'archive_habit'
  | 'create_routine'
  | 'update_routine'
  | 'create_goal'
  | 'update_goal'
  | 'create_milestone'
  | 'create_reminder'
  | 'update_reminder'
  | 'start_focus_session'
  | 'apply_recovery_plan'
  | 'save_confirmed_memory'
  | 'update_user_preference'
  | 'create_bloom_plan';

export interface ProposedHabitPayload {
  title: string;
  category: HabitCategory;
  targetType: 'boolean' | 'quantity' | 'duration' | 'time';
  targetValue: number;
  unit: string;
  scheduledTime: string | null;
  reminderEnabled: boolean;
}

export interface ProposedRoutinePayload {
  title: string;
  kind: 'morning' | 'evening' | 'work' | 'study' | 'fitness' | 'weekend' | 'custom';
  steps: { title: string; estimatedMinutes: number }[];
}

export interface ProposedBloomPlanPayload {
  title: string;
  objective: string;
  durationDays: number;
  estimatedDailyMinutes: number;
  milestones: { title: string; targetWeek: number }[];
  supportingHabits: ProposedHabitPayload[];
}

export interface ProposedRecoveryPayload {
  habitId: string;
  habitTitle: string;
  minimumViableTitle: string;
  minimumViableTarget: number;
  reason: string;
}

export interface ProposedMemoryPayload {
  category: 'profile' | 'behavioral' | 'achievement' | 'reflection' | 'adaptive';
  title: string;
  summary: string;
  structuredContent: Record<string, unknown>;
}

export type ProposalPayload =
  | { kind: 'create_habit'; data: ProposedHabitPayload }
  | { kind: 'create_routine'; data: ProposedRoutinePayload }
  | { kind: 'create_bloom_plan'; data: ProposedBloomPlanPayload }
  | { kind: 'apply_recovery_plan'; data: ProposedRecoveryPayload }
  | { kind: 'save_confirmed_memory'; data: ProposedMemoryPayload };

export interface AgentActionProposal {
  id: string;
  conversationId: string;
  userId: string;
  toolName: AgentToolName;
  title: string;
  previewText: string;
  proposalHash: string;
  payload: ProposalPayload;
  status: 'pending' | 'approved' | 'rejected' | 'modified' | 'executed' | 'expired';
  idempotencyKey: string;
  createdAt: string;
  updatedAt: string;
}

export interface MiloStructuredResponse {
  responseId: string;
  conversationId: string;
  message: string;
  intent: MiloIntent;
  animationIntent: MascotState;
  memoryReferences: { memoryId: string; title: string; summary: string }[];
  proposedActions: AgentActionProposal[];
  requiresApproval: boolean;
  explanation: string;
  suggestedFollowUps: string[];
  uncertaintyNote: string | null;
  executionStatus: 'answered' | 'awaiting_approval' | 'executed' | 'insufficient_data';
  navigationDestination: '/(tabs)' | '/(tabs)/journey' | '/(tabs)/plan' | '/(tabs)/garden' | '/(tabs)/me' | '/focus' | null;
  sourceMode: 'local_deterministic' | 'cloud_gemini';
}

export interface AIConversation {
  id: string;
  userId: string;
  title: string;
  summary: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface AIMessage {
  id: string;
  conversationId: string;
  userId: string;
  role: 'user' | 'milo';
  content: string;
  structuredResponse: MiloStructuredResponse | null;
  createdAt: string;
}

export interface BloomPlan {
  id: string;
  userId: string;
  title: string;
  objective: string;
  startDate: string;
  targetDate: string;
  estimatedDailyMinutes: number;
  status: 'active' | 'paused' | 'completed' | 'cancelled';
  reviewFrequency: 'weekly' | 'biweekly' | 'monthly';
  createdAt: string;
  updatedAt: string;
}

export interface BloomPlanMilestone {
  id: string;
  planId: string;
  userId: string;
  title: string;
  targetWeek: number;
  isCompleted: boolean;
  completedAt: string | null;
}

export interface DailyBriefing {
  id: string;
  userId: string;
  briefingDate: string;
  kind: 'morning_bloom' | 'evening_bloom';
  headline: string;
  summary: string;
  recommendedPriority: string;
  estimatedMinutes: number;
  createdAt: string;
}

export interface LearningPreference {
  id: string;
  userId: string;
  preferenceKey: string;
  preferredValue: string;
  rejectedValues: string[];
  confidence: number;
  updatedAt: string;
}
