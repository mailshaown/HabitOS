# AI_TESTING.md — Milo AI End-to-End Test Plan

All 14 mandatory end-to-end scenarios from Section 28 are covered in automated Jest tests (`tests/miloAgentE2E.test.ts`, `tests/bloomieCore.test.ts`, `tests/aiAndSecurity.test.ts`):
1. Persistent memory across restarts
2. Evidence-grounded historical progress (no fabrication)
3. Authorized action (proposal -> approval -> execution)
4. Rejected proposal (no mutation + feedback logged)
5. Adaptive learning (morning rejected -> evening preferred)
6. Recovery assistance (ReBloom without guilt or erased achievements)
7. Long-term 90-day improvement plan (Bloom Plan + milestones)
8. Memory deletion (cannot retrieve deleted memory)
9. Offline functionality
10. AI provider failure graceful fallback
11. Unauthorized cross-user data access denial
12. Duplicate action prevention (idempotency)
13. Proactive coaching control (Bloom Pulse disable)
14. Mascot animation state integration
