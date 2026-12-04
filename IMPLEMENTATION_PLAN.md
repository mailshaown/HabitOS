# IMPLEMENTATION_PLAN.md — Phased Roadmap

## Phase 1 — Bloomie Foundation
- Initialize Expo + TypeScript (strict) + Expo Router project
- Design system tokens (Light, Dark, Automatic) & typography (Nunito, Inter)
- Original Bloomie SVG logo, wordmark, app icon assets, splash config
- SQLite database schema, migration runner, and core repositories
- Animated Milo component (SVG + Reanimated state machine with reduced-motion)
- Interactive 12-step Onboarding (skip-friendly, guest mode, starter habits)
- 5-Tab Navigation (`Today`, `Journey`, `Plan`, `Garden`, `Me`)
- Daily Blooms CRUD, completion, partial completion, undo, idempotency
- Basic Bloom Loop & Personal Goals
- Today Dashboard

## Phase 2 — Memory & Intelligent Improvement
- Bloom Memory engine (Profile, Behavioral, Achievement, Reflection, Adaptive)
- Event -> Aggregate -> Pattern -> Insight -> Recommendation pipeline
- My Memory privacy & memory management dashboard (view, confirm, reject, delete, toggle categories)
- Deterministic Bloom Guide coaching engine & adaptive difficulty suggestions
- ReBloom recovery mode (minimum viable habits, planned rest days)
- My Growth timeline & Then & Now historical comparisons

## Phase 3 — Companion & Garden Experience
- Extended Milo animation states & interactive gestures (tap, pet)
- Mascot personalities & customization (rename, outfits, accessories)
- Interactive Bloom Garden (time-of-day lighting, non-punitive plant progression linked to goals)
- Bloom Seeds transactional reward ledger & unlockable catalog
- Achievements system

## Phase 4 — Personal Development Ecosystem
- Bloom Notes private journal (mood, energy, prompts, search/filter, independent AI toggle)
- Focus Bloom (Pomodoro/custom timer, background persistence, Milo focus states)
- Growth Insights analytics (7/30/90-day consistency, heatmaps, life balance)
- Vision Board & Weekly/Monthly summaries
- Contextual Notification Engine (quiet hours, local timezone, opt-in)

## Phase 5 — Cloud Synchronization & AI
- Supabase PostgreSQL migrations + RLS policies
- Guest-to-Authenticated migration flow
- Offline-first sync queue & conflict resolution
- AI Provider abstraction + Supabase Edge Function template
- Full JSON Data Export & Account/Data Deletion

## Phase 6 — Native Ecosystem
- iOS WidgetKit (SwiftUI) & Android Glance (Kotlin) widget implementations & bridge docs
- Apple Watch (WatchConnectivity) & Wear OS companion app implementations & docs

## Phase 7 — Production Readiness
- Comprehensive Jest + RNTL test suite
- TypeScript, ESLint, security & privacy audit
- Accessibility & reduced-motion verification
- EAS Build configuration & GitHub Actions CI
