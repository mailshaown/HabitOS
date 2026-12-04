# LOCAL_AGENT_ORCHESTRATION.md — On-Device Agent Orchestration

`src/features/agent/bloomAgentEngine.ts` coordinates:
1. Dynamic companion identity (`companionName`, `companionSpecies`, `personality`).
2. Prompt-injection boundary (`containsPromptInjection`).
3. 6-layer local SQLite memory retrieval (`retrieveRelevantMemories`).
4. On-device LLM generation (when available) or deterministic Bloom Guide fallback.
5. Level 2 proposal creation & Level 3 user-approved idempotent execution (`toolRegistry.ts`).
