# PRODUCT_REQUIREMENTS.md — Bloomie

## 1. Product Vision

Bloomie is an intelligent, emotionally engaging personal growth companion ("A little better, together.") that helps users answer five fundamental questions:
1. Where did I begin?
2. How far have I come?
3. What has worked well for me?
4. What is preventing me from progressing?
5. What small action should I take next?

## 2. Target Audience & Platforms

- **Audience:** Adults and young adults seeking sustainable personal development without toxic streak pressure.
- **Platforms:** iOS, Android (via Expo / React Native), Apple Watch & Wear OS (native companion targets), iOS WidgetKit & Android Glance widgets.

## 3. Primary Navigation (5 Tabs)

1. **Today (`index`)**: Milo hero section, contextual greeting & message, daily progress ring, Daily Blooms list with quick/partial completion, Bloom Loop routines, next recommended action, Focus Bloom shortcut, evening reflection prompt.
2. **Journey (`journey`)**: My Growth chronological timeline, Growth Insights (7/30/90-day consistency, heatmaps, records), Then & Now comparisons, Achievements, Goal progress, Life Balance visualization.
3. **Plan (`plan`)**: Daily Blooms management, Bloom Loop visual habit stack builder, Personal Goals & milestones, Routine templates, Habit creation.
4. **Garden (`garden`)**: Interactive Bloom Garden, Milo living environment, Bloom Seeds balance & unlockables, Bloom Guide chat/coaching, ReBloom recovery flow, Mascot & Garden customization.
5. **Me (`me`)**: User profile, My Memory privacy & memory management dashboard, Bloom Notes private journal, Appearance (Light / Dark / Automatic), Notifications & quiet hours, Accessibility (reduced motion), Data export & account deletion, Cloud sync settings.

## 4. Functional Requirements Summary

- **Interactive Onboarding:** 12-step Milo-guided onboarding (skip-friendly, no mandatory registration, starter plan of 2-3 habits, privacy & Bloom Memory explanation).
- **Daily Blooms:** Daily/weekly/monthly/custom recurrence; time/quantity/duration targets; positive & reduction habits; partial completions, intentional skips, rest days, pause/resume, archive, undo, idempotent completion events.
- **Bloom Loop:** Drag/reorderable habit stacks, estimated duration, morning/evening/work/custom routines, partial routine completion.
- **ReBloom:** Compassionate recovery mode with minimum viable habits (e.g., 30m exercise -> 5m stretch), temporary target reductions, planned rest days, preserving all prior achievements.
- **Bloom Memory:** Profile, Behavioral, Achievement, Reflection, and Adaptive memories with confidence scores, source event references, user confirmation/rejection, and cascading invalidation on deletion.
- **Bloom Guide:** Deterministic rule-based coaching engine (default, offline) + optional AI provider abstraction (Gemini/OpenAI/Anthropic) with schema-validated recommendations requiring user confirmation.
- **Focus Bloom:** Pomodoro & custom timers, break timers, Milo activity state sync (reading/studying/writing/meditating), background timer persistence via timestamps, session notes.
- **Bloom Garden & Bloom Seeds:** Transactional reward ledger, idempotent seed awards, non-punitive plant progression linked to goals, unlockable decorations/outfits/environments.

## 5. Non-Functional Requirements

- **Offline-first:** 100% of core features work without network connectivity via SQLite.
- **Accessibility:** Screen reader labels, dynamic text support, WCAG AA contrast, full `reducedMotion` support.
- **Security & Privacy:** Guest mode by default, SecureStore for sensitive tokens, zero third-party ad tracking, full JSON data export and account/data deletion.
