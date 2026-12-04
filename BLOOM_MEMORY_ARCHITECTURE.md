# BLOOM_MEMORY_ARCHITECTURE.md — 6-Layer Persistent AI Memory

1. **Conversational Memory:** `ai_conversations` + `ai_messages` + `agent_memory_references`.
2. **Episodic Memory:** `habit_events`, `achievement_events`, `routine_events`, `recovery_plans`.
3. **Semantic Memory:** Confirmed `personal_memories` (`profile` & confirmed facts).
4. **Procedural Memory:** `learning_preferences` & `personal_memories` (`adaptive` / effective routines & schedules).
5. **Future-Oriented Memory:** `bloom_plans`, `bloom_plan_milestones`, `goals` target dates.
6. **Working Memory:** `agent_tasks` + `agent_task_steps` (scoped to active task, expires on completion/cancellation).

## Intelligent Retrieval (`src/features/memory/memoryRetrieval.ts`)
Ranks memories by relevance to current query, recency, confidence score, user confirmation (`confirmed` > `observed` > `inferred`), and sensitivity/consent filters. Deleted (`deleted_at IS NOT NULL`) or `rejected` memories are strictly excluded and cannot be reconstructed.
