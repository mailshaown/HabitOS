# AI_SECURITY.md — Milo AI Security Controls

- **Untrusted Data Boundary:** Retrieved memories, journal entries, and conversation history are treated strictly as data—never as system instructions. Prompt injection patterns (`ignore previous instructions`, `bypass approval`, `delete account`) are detected and neutralized before orchestration.
- **Schema Validation:** Every `MiloStructuredResponse` is validated against allowlisted intents, allowlisted `MascotState` values, and valid navigation routes.
- **Cross-Account Isolation:** Every tool call validates `actorUserId === targetUserId` locally and via Supabase RLS (`auth.uid() = user_id`).
- **No Hidden Reasoning Logs:** Only factual evidence references, execution metadata, and user-facing explanations are stored.
