# AGENT_ORCHESTRATION.md — Bloom Agent Engine

Bloom Agent Engine uses a **single primary orchestrator** (`orchestrateMiloTurn`) with specialized capability modules to minimize latency and token cost:

- **Memory Capability:** Retrieves relevant authorized memories across conversational, episodic, semantic, procedural, future-oriented, and working memory layers.
- **Personal Growth Capability:** Analyzes habit consistency, lifetime completions, and historical vs. recent comparisons.
- **Planning Capability:** Converts goals (e.g., 30-day or 90-day plans) into structured `bloom_plans` with weekly milestones and supporting habits.
- **Habit Optimization Capability:** Detects consistent habits and recommends gentle step-ups or evening/morning schedule shifts based on Bloom Learn.
- **Recovery Capability:** Detects missed habits and proposes non-punitive ReBloom minimum viable steps.
- **Reflection Capability:** Generates evidence-grounded Morning/Evening Bloom briefings, Weekly Growth Reviews, and Monthly Growth Stories.
- **Productivity Capability:** Suggests Focus Bloom sessions and breaks down complex tasks.
- **Action Execution Capability:** Validates and executes Level 3 user-approved proposals idempotently.

## Execution Bounds
Every agent run enforces bounded steps (`MAX_AGENT_STEPS = 4`), request timeouts, and cancellation/idempotency keys.
