# AI_PROVIDER_CONFIGURATION.md — Provider-Independent AI Gateway

- **Default (Offline & Free):** `DeterministicCoachProvider` — zero API keys or network required.
- **Cloud Provider (Opt-in):** `RemoteAIProxyProvider` -> Supabase Edge Function (`supabase/functions/bloom-guide-ai/index.ts`) configured for **Google Gemini** (`GEMINI_API_KEY`, `AI_PRIMARY_MODEL`, `AI_FALLBACK_MODEL`, `AI_REQUEST_TIMEOUT_MS`, `AI_MAX_TOKENS`), with adapter support for OpenAI and Anthropic.
- **Security:** No API keys are ever stored in the mobile app bundle. Live Gemini calls require server-side `GEMINI_API_KEY` secret configuration; when unconfigured or offline, the gateway degrades gracefully to `DeterministicCoachProvider`.
