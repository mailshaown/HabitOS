# AGENT_TOOL_REGISTRY.md — Bloom Actions Registry

All tools in `src/features/agent/toolRegistry.ts` enforce user ownership validation, input validation, audit logging (`agent_tool_calls`), and idempotency.

## Read-Only Tools (Level 1)
- `get_user_profile`, `get_user_preferences`, `get_today_habits`, `get_habit_history`, `get_habit_statistics`, `get_routines`, `get_routine_performance`, `get_goals`, `get_goal_progress`, `get_focus_history`, `get_achievements`, `get_relevant_memories`, `get_growth_insights`, `get_recovery_history`, `get_authorized_calendar_availability`, `get_authorized_journal_summary` (strictly gated by `journalPersonalizationEnabled`).

## Planning Tools (Level 2 — Propose Only)
- `propose_habit`, `propose_routine`, `propose_goal`, `propose_milestones`, `propose_habit_stack`, `propose_schedule`, `propose_difficulty_adjustment`, `propose_recovery_plan`, `propose_focus_session`, `generate_personal_growth_plan`, `generate_weekly_review`, `generate_monthly_review`.

## Authorized Action Tools (Level 3 — Requires Explicit Approval)
- `create_habit`, `update_habit`, `pause_habit`, `archive_habit`, `create_routine`, `update_routine`, `create_goal`, `update_goal`, `create_milestone`, `create_reminder`, `update_reminder`, `start_focus_session`, `apply_recovery_plan`, `save_confirmed_memory`, `update_user_preference`.
