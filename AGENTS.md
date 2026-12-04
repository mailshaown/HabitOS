# AGENTS.md — Engineering Guidelines for Bloomie

This document provides instructions for autonomous agents and developers working on **Bloomie**.

## Core Rules

1. **Offline-First Always:** Every core feature (Daily Blooms, Bloom Memory, Bloom Guide, Bloom Garden, Bloom Notes, Focus Bloom, ReBloom) must function completely offline using Expo SQLite.
2. **Deterministic Core Logic:** Habit completion, progress calculations, Bloom Seeds rewards, achievements, recurrence, and memory retention must be deterministic and idempotent. Never let an LLM directly mutate user state.
3. **Non-Punitive Design:** Milo must never be sick, hungry, or angry. Plants must never wither. Missing habits never erases historical achievements.
4. **Evidence-Grounded Memory:** Bloom Memory must distinguish observed facts, user-confirmed facts, and inferred patterns. Never fabricate achievements or memories.
5. **Privacy & Consent:** External AI processing and cloud sync are strictly opt-in. Journal content (`bloom_notes`) must never be sent to an external AI provider without explicit separate consent.
6. **TypeScript Strictness:** `strict: true` is enforced. No `any` unless explicitly justified.
7. **Quality Checks:** After every phase or significant change, run `npm run typecheck`, `npm run lint`, and `npm test`, and update `PROGRESS_TRACKER.md` and `CHANGELOG.md`.
8. **Honesty in Status:** Never mark native widgets or smartwatch apps as `Production-ready` unless compiled and tested on native toolchains (Xcode / Android Studio). Document `Requires native validation` or `Blocked` accurately.
