# LOCAL_AI_ARCHITECTURE.md — Bloom Intelligence Local

```text
User Interaction -> CompanionMascot -> Local Agent Orchestrator (bloomAgentEngine.ts)
  -> Bloom Memory Retrieval (memoryRetrieval.ts)
  -> OnDeviceLocalAIProvider (Gemini Nano AICore / Gemma LiteRT-LM / Deterministic Fallback)
  -> Structured Response Validation -> Bloom Actions (toolRegistry.ts) -> SQLite
```

Cloud LLM APIs (Gemini Developer API, OpenAI, Anthropic) are NOT required and NOT used for personal coaching.
