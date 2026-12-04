# CHANGELOG.md

## [1.1.0-alpha.1] - 2026-12-03 — Milo AI Agent Enhancement
### Added
- **Bloom Intelligence & Agent Engine:** Implemented single-orchestrator [`bloomAgentEngine.ts`](src/features/agent/bloomAgentEngine.ts), [`toolRegistry.ts`](src/features/agent/toolRegistry.ts) (4-level authorization & hash-bound Level 3 execution), [`bloomLearn.ts`](src/features/agent/bloomLearn.ts), and [`bloomPulse.ts`](src/features/agent/bloomPulse.ts).
- **6-Layer Memory & Retrieval:** Added SQLite V2 migration (`MIGRATION_V2_SQL` in `src/database/schema.ts`, 26 AI tables) and [`memoryRetrieval.ts`](src/features/memory/memoryRetrieval.ts) with prompt-injection guards and cross-account isolation.
- **Talk to Milo UI:** Added [`app/milo.tsx`](app/milo.tsx) conversational experience with interactive proposal approval cards, suggested prompts, animated Milo states, and voice playback toggle, linked from Today and Garden.
- **Bloom Plans & Briefings:** Added [`bloomPlansService.ts`](src/features/plans/bloomPlansService.ts) (30/90-day plans + milestones) and [`briefingService.ts`](src/features/coaching/briefingService.ts) (Morning/Evening Bloom, Weekly Growth Review, Monthly Growth Story).
- **Cloud AI Gateway & Docs:** Upgraded `supabase/functions/bloom-guide-ai/index.ts` for Google Gemini + deterministic fallback, added `supabase/migrations/0002_milo_ai_agent.sql`, created 15 AI architecture/security/testing docs, and added 14-scenario E2E test suite (`tests/miloAgentE2E.test.ts`).

## [1.0.0-alpha.1] - 2026-12-03
### Added
- Initialized Bloomie offline-first mobile app, Milo animated red panda, Daily Blooms, Bloom Loop, ReBloom, Bloom Garden, Bloom Seeds, Bloom Notes, Focus Bloom, Growth Insights, and native widget/watch templates.
