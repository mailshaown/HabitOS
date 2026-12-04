# DATABASE_SCHEMA.md — Bloomie Local & Cloud Schema

## Design Principles

- **Normalized Relational Schema** shared conceptually between Expo SQLite (local) and Supabase PostgreSQL (cloud).
- **UUID Primary Keys** generated on-device so offline-created records never collide on sync.
- **Idempotency Keys** on event tables (`habit_events`, `routine_events`, `bloom_seed_transactions`, `achievement_events`) to prevent duplicate completions or rewards.
- **Audit & Sync Columns:** `created_at`, `updated_at`, `deleted_at` (soft delete for sync propagation), `version`.

## Core Tables

1. `users` & `user_profiles` — Identity (`guest` or `authenticated`), display name, onboarding status, daily available minutes, priorities.
2. `user_preferences` & `user_consents` — Theme (`light` | `dark` | `system`), reduced motion, sound, AI consent, journal-AI consent, cloud sync consent, memory category toggles.
3. `habits` & `habit_schedules` — Daily Blooms definitions, category, target type (`boolean` | `quantity` | `duration` | `time`), target value, unit, recurrence rule, positive/reduction flag, paused/archived state.
4. `habit_events` — Immutable completion/partial/skip/rest/undo events with `idempotency_key`, `event_date`, `value`, `note`, `device_id`.
5. `routines` & `routine_steps` & `routine_events` — Bloom Loop habit stacks, ordered steps, estimated duration, completion events.
6. `goals` & `goal_milestones` — Daily/weekly/monthly/annual/long-term goals, target dates, linked habits, milestones.
7. `daily_check_ins`, `journal_entries` (Bloom Notes), `focus_sessions`, `water_logs`.
8. `personal_memories`, `memory_source_references`, `behavioral_insights` — Bloom Memory engine storage with confidence score, sensitivity, user confirmation status, retention policy.
9. `coaching_interactions`, `coaching_recommendations` — Bloom Guide history, evidence refs, accept/reject status.
10. `progress_snapshots`, `weekly_reflections` — Aggregated daily/weekly metrics for fast Journey & Then & Now queries.
11. `achievements`, `achievement_events` — Permanent milestones (never deleted on missed days).
12. `mascot_profiles`, `mascot_inventory` — Milo (and future companions), personality, name, unlocked outfits/accessories.
13. `garden_environments`, `garden_objects`, `plant_progression` — Bloom Garden state and goal-linked non-punitive plants.
14. `bloom_seed_transactions` — Transactional ledger (`amount`, `reason`, `reference_id`, `idempotency_key`).
15. `recovery_plans` — ReBloom plans and minimum viable habit overrides.
16. `notification_preferences`, `device_registrations`, `sync_queue`, `sync_metadata`.
