# MILO_AI_ARCHITECTURE.md — Milo AI Agent Architecture

## Pipeline

```text
User Interaction (Talk to Milo / Voice / Dashboard)
  -> Milo AI UI (app/milo.tsx)
  -> Secure AI Gateway (src/services/aiProvider.ts -> Gemini / Deterministic fallback)
  -> Bloom Agent Engine (src/features/agent/bloomAgentEngine.ts)
  -> Intelligent Memory Retrieval (6-layer SQLite / PostgreSQL queries)
  -> Bloom Actions Tool Registry (Read-only / Planning / Authorized Action tools)
  -> 4-Level Authorization Check (Level 1-4)
  -> Execution & Audit Logging (agent_execution_results, idempotency_key)
  -> Bloom Learn Feedback Loop & Bloom Memory Persistence
```

## Core Guarantees
- Users interact exclusively with **Milo**.
- No external AI provider is required; `DeterministicCoachProvider` runs 100% offline.
- Every AI response is schema-validated (`MiloStructuredResponse`) before rendering or proposing actions.
- No action mutates user data without explicit Level 3 user approval.
