# ARCHITECTURE.md — Bloomie System Architecture

## 1. Architectural Principles

- **Offline-First Local Truth:** Expo SQLite is the primary source of truth on-device. UI reads from local repositories via TanStack Query / Zustand and writes transactionally to SQLite.
- **Event-Sourced Activity Tracking:** Habit completions, focus sessions, routine completions, and Bloom Seed awards are recorded as immutable events with `idempotency_key`s to prevent duplicates across retries or multi-device sync.
- **Separation of Concerns:**
  - `app/`: Expo Router file-based navigation and screen composition.
  - `src/components/`: Pure presentational and interactive UI components (including `MiloMascot`).
  - `src/features/*`: Domain services, business rules, and feature-specific hooks.
  - `src/database/`: SQLite connection, schema migrations, and typed data-access repositories.
  - `src/services/`: Cross-cutting infrastructure (AI provider abstraction, cloud sync engine, notification scheduler).
  - `src/stores/`: Lightweight client state (theme, onboarding draft, active focus timer, active user session).

## 2. Data Flow

```text
User Action (UI)
  -> Feature Service (validation, idempotency key generation)
  -> SQLite Transaction (event + aggregate/ledger update + sync_queue entry)
  -> Bloom Memory Pipeline (pattern evaluation & insight generation)
  -> Zustand / Query Cache Invalidation
  -> Milo Context Engine (updates mascot state & speech)
```

## 3. Optional Cloud Sync & AI Architecture

- **Supabase Backend:** PostgreSQL with Row Level Security (`auth.uid() = user_id`), Supabase Auth (optional upgrade from Guest Mode), and Edge Functions for server-side AI proxy.
- **Sync Strategy:** Outbox pattern (`sync_queue` table). Mutations enqueue `{ table_name, record_id, operation, payload, version }`. On connectivity, pending items are pushed idempotently; server changes are pulled using `updated_at` / `version` watermarks with deterministic last-write-wins or event-append resolution.
- **AI Abstraction:** `AIProvider` interface with `DeterministicCoachProvider` (always available, zero network) and `RemoteAIProxyProvider` (calls Supabase Edge Function; never embeds API keys in the mobile bundle).
