# AI_PRIVACY.md — Milo AI Privacy & Consent

- **Explicit Opt-In:** External AI processing (`externalAiEnabled`) and journal personalization (`journalPersonalizationEnabled`) are off by default and independently controlled.
- **Minimal Context:** Only top-K relevant authorized memories and recent aggregate stats are included in AI context—never the entire database.
- **Voice Privacy:** Native speech capabilities are preferred; microphone access requires explicit permission and raw audio is never persisted by default.
- **Deletion & Invalidation:** Deleting a memory excludes it immediately from retrieval and invalidates dependent summaries.
