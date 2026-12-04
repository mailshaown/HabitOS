# MODEL_MANAGEMENT.md — Intelligent Model Manager

Managed via `src/services/modelManager.ts` and **Me → AI Intelligence (On-Device)**:
- Displays active engine, compatibility status, download size, minimum RAM, and license.
- Wi-Fi-only download preference enabled by default (`wifi_only_downloads = 1`).
- Never downloads multi-gigabyte models silently or blocks core Bloomie usage.
- System-managed Gemini Nano cannot be deleted by the app; downloadable Gemma models support explicit user deletion.
