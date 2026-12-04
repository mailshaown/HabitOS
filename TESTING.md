# TESTING.md — Bloomie Quality Assurance & Testing Strategy

## Automated Test Layers

1. **TypeScript Static Analysis (`npm run typecheck`)** — Strict mode across all `app/`, `src/`, and `tests/`.
2. **Linting (`npm run lint`)** — ESLint + Expo/React Native rules.
3. **Unit & Integration Tests (`npm test`)** — Jest + React Native Testing Library covering:
   - Habit completion, partial completion, undo, and idempotency
   - Bloom Seeds transactional ledger & duplicate prevention
   - Bloom Memory pattern detection, cold-start behavior, and deletion cascade
   - Bloom Guide deterministic recommendations & adaptive difficulty
   - ReBloom recovery plan generation & achievement preservation
   - Offline SQLite persistence & sync queue enqueuing
   - AI response schema validation
4. **Native Validation:**
   - Native widgets (iOS WidgetKit, Android Glance) and smartwatch apps (Apple Watch, Wear OS) require Xcode / Android Studio on macOS / Android SDK for compilation and device/simulator verification.
