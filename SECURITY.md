# SECURITY.md — Bloomie Security Architecture

## Security Controls

1. **Local-First Storage & Credential Protection:**
   - Sensitive tokens and optional biometric lock preferences are stored in `expo-secure-store` (iOS Keychain / Android Keystore).
   - No API keys or secrets are ever bundled in the mobile client.
2. **Backend Isolation (Supabase):**
   - Row Level Security (RLS) enforced on every user table (`auth.uid() = user_id`).
   - External AI calls are proxied through Supabase Edge Functions with rate limiting and schema validation.
3. **AI Safety & Deterministic Boundaries:**
   - AI outputs are schema-validated JSON proposals; AI cannot directly write to SQLite or PostgreSQL.
   - User confirmation is required before applying any recommended habit or target change.
4. **Input Validation & Idempotency:**
   - All repository writes validate inputs and enforce `idempotency_key` uniqueness on event and reward tables.
5. **Privacy-Preserving Notifications:**
   - Lock-screen notifications use generic encouraging copy unless the user explicitly enables detailed previews.
