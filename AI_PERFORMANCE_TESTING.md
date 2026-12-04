# AI_PERFORMANCE_TESTING.md — On-Device AI & Companion Validation

- **Automated Unit & E2E Tests (`npm test`):** Verified 5-animal companion catalog, offline Name My Companion, Unicode validation, companion switching continuity, 14 Milo/Agent E2E scenarios, and deterministic fallback.
- **Measured Native Latency / Battery / Thermal Benchmarks:** Not yet measured — requires physical iOS/Android devices with Expo Development Builds (`Requires native validation`).
- **LiteRT-LM Published Reference (Gemma 4 E2B):** ~2.58 GB model size, ~0.3s TTFT on mobile GPU (per Google AI Edge docs).
