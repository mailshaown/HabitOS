# AI_COST_MANAGEMENT.md — AI Cost Optimization

- **Deterministic First:** Habit stats, progress, rewards, reminders, milestones, and Bloom Pulse rules run 100% deterministically at zero AI token cost.
- **Bounded Execution:** Single orchestrator (`MAX_AGENT_STEPS = 4`), top-K memory retrieval (`limit = 5`), token budgets (`AI_MAX_TOKENS`), and per-user daily usage tracking (`agent_usage_records`).
- **Duplicate Prevention:** Idempotency keys prevent duplicate tool executions and redundant requests.
