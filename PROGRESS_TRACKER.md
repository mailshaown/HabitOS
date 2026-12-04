# PROGRESS_TRACKER.md — Bloomie Implementation Status

Status Legend:
- `Not started`
- `In development`
- `Implemented`
- `Tested`
- `Blocked`
- `Requires native validation`
- `Production-ready`

| Phase | Feature / Module | Status | Notes |
| :--- | :--- | :--- | :--- |
| Phase 0–1 | Foundation, Branding, Design System, SQLite V1, Milo, Today, Onboarding | Tested | Preserved and verified |
| Phase 2–4 | Bloom Memory, Bloom Guide, ReBloom, Garden, Seeds, Notes, Focus, Insights | Tested | Preserved and verified |
| Phase 5 | Supabase Migrations (V1 + V2 RLS) & Gemini Edge Function Gateway | Implemented | Requires live `GEMINI_API_KEY` secret on Supabase |
| Phase 6 | iOS/Android Widgets & Apple Watch/Wear OS | Requires native validation | Templates in `native/`; requires Xcode / Android Studio |
| AI Phase 1 | Intelligent Foundation (Talk to Milo, Structured Contract, Consents) | Tested | `app/milo.tsx`, `src/types/ai.ts` |
| AI Phase 2 | 6-Layer Memory Retrieval, Bloom Learn, Context Animation | Tested | `memoryRetrieval.ts`, `bloomLearn.ts` |
| AI Phase 3 | Bloom Agent Engine, Bloom Actions Tool Registry, 4-Level Auth | Tested | `bloomAgentEngine.ts`, `toolRegistry.ts` |
| AI Phase 4 | Bloom Pulse, Morning/Evening Bloom, Weekly/Monthly Reviews, Bloom Plans | Tested | `bloomPulse.ts`, `briefingService.ts`, `bloomPlansService.ts` |
| AI Phase 5 | Voice-Enabled Milo Abstraction | Implemented | `voiceService.ts` (Web TTS ready; native mic requires device) |
| AI Phase 6 | Security, Prompt Injection, Cross-Account Isolation, Offline E2E Tests | Tested | Covered by `tests/miloAgentE2E.test.ts` |
