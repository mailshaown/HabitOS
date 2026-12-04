# CHANGELOG.md

## [1.0.0-alpha.1] - 2026-12-03
### Added
- **Foundation & Branding:** Initialized Expo 58 + TypeScript (strict) + Expo Router app for **Bloomie** (`bloomie.`) with Light (`#FAF7F2`), Dark (`#151C19`), and Automatic themes, Nunito/Inter typography, original SVG logo/wordmark, and PNG icon/splash assets.
- **SQLite Offline-First Database:** Created normalized schema (`src/database/schema.ts`) and migration runner (`src/database/client.ts`) with idempotency keys and transactional writes.
- **Milo Companion:** Built layered vector red panda (`src/components/MiloMascot.tsx`) with 25 animation states, Reanimated breathing/sway loops, tap/pet gestures, outfits/accessories, and `reducedMotion` support.
- **Core Features:** Implemented Interactive Onboarding, Today Dashboard, Daily Blooms (complete, partial, undo, pause, archive), Bloom Loop routines, Personal Goals with non-punitive plant progression, Bloom Memory engine & My Memory dashboard, deterministic Bloom Guide, ReBloom recovery, Bloom Garden & Bloom Seeds ledger, Bloom Notes private journal, Focus Bloom timer, Growth Insights & Then & Now, and JSON Export / Data Deletion.
- **Cloud & Native Templates:** Added Supabase PostgreSQL + RLS migration, Edge Function AI proxy template, and native widget/watch templates (`native/`) marked `Requires native validation`.
- **QA & CI:** Added Jest + RNTL tests (`tests/`) and GitHub Actions CI workflow (`.github/workflows/ci.yml`).
