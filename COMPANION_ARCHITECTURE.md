# COMPANION_ARCHITECTURE.md — Universal 5-Animal Companion Framework

Bloomie decouples personal growth data from the visual companion:
- **5 Selectable Species** (`src/features/companion/companionCatalog.ts`): `red_panda` (Milo), `capybara` (Mochi), `fox` (Finn), `penguin` (Pip), `rabbit` (Luna). All 5 are free.
- **Continuity:** `personal_memories`, `habits`, `goals`, `bloom_seed_transactions`, `achievement_events`, and `ai_conversations` are keyed by `user_id`, not `species`. Switching or renaming a companion logs to `companion_change_history` and preserves 100% of user progress.
- **Name My Companion:** Offline curated & style-based name generator (`cute_playful`, `short_modern`, `nature_inspired`, `cozy_comforting`, `elegant`, `funny`, `unique`, `random_surprise`) with Unicode-safe `validateCompanionName`.
