# CHANGELOG.md

## [1.2.0-alpha.1] - 2026-12-03 — Personalized Animal Companions & On-Device AI
### Added
- **5 Selectable Animal Companions:** Added `red_panda` (Milo), `capybara` (Mochi), `fox` (Finn), `penguin` (Pip), and `rabbit` (Luna) in [`companionCatalog.ts`](src/features/companion/companionCatalog.ts) and [`CompanionMascot.tsx`](src/components/CompanionMascot.tsx), all free with species-specific animations.
- **Name My Companion & Dynamic Identity:** Added offline style-based name generator, Unicode-safe validation, 6-step companion onboarding (`app/(onboarding)/index.tsx`), and **My Companion** switcher/renamer in `app/(tabs)/me.tsx` preserving all user history.
- **On-Device Local AI Architecture:** Replaced cloud Gemini as primary inference with [`localAiProvider.ts`](src/services/localAiProvider.ts), [`modelManager.ts`](src/services/modelManager.ts), SQLite V3 migration (`MIGRATION_V3_SQL`), and native Kotlin/Swift bridges (`native/local-ai/`) for Android Gemini Nano (`com.google.mlkit:genai-prompt`) and iOS/Android Gemma (`LiteRT-LM`).
- **Tests & Docs:** Added `tests/companionAndLocalAI.test.ts` and 14 companion/local-AI architecture documents.

## [1.1.0-alpha.1] - 2026-12-03 — Milo AI Agent Enhancement
### Added
- Implemented Bloom Intelligence, Agent Engine, 6-layer memory retrieval, Talk to Milo UI, Bloom Plans, Briefings, and 14-scenario E2E tests.
