# BLOOM_INTELLIGENCE.md — Bloom Intelligence Ecosystem

Bloom Intelligence is the cohesive AI & deterministic personal growth platform powering **Milo**:

| Component | Responsibility | Implementation |
|---|---|---|
| **Milo AI** | User-facing conversational & animated companion | `app/milo.tsx`, `src/components/MiloMascot.tsx` |
| **Bloom Intelligence** | Overall AI platform & structured response contract | `src/types/ai.ts` |
| **Bloom Agent Engine** | Single primary orchestrator with specialized capabilities | `src/features/agent/bloomAgentEngine.ts` |
| **Bloom Memory** | 6-layer persistent memory & intelligent retrieval | `src/features/memory/memoryEngine.ts`, `memoryRetrieval.ts` |
| **Bloom Guide** | Personalized coaching, Morning/Evening Bloom, Weekly/Monthly reviews | `src/features/coaching/bloomGuide.ts`, `briefingService.ts` |
| **Bloom Actions** | Validated, authorized tool registry (Read / Plan / Execute) | `src/features/agent/toolRegistry.ts` |
| **Bloom Learn** | Continuous feedback-driven preference adaptation | `src/features/agent/bloomLearn.ts` |
| **Bloom Pulse** | Deterministic proactive assistance respecting quiet hours & consent | `src/features/agent/bloomPulse.ts` |
| **Bloom Plans** | Persistent multi-week/90-day personal improvement plans | `src/features/plans/bloomPlansService.ts` |
