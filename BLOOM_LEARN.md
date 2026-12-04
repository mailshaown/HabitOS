# BLOOM_LEARN.md — Continuous Feedback-Driven Personalization

`src/features/agent/bloomLearn.ts` records every user decision (`accepted`, `modified`, `rejected`) in `recommendation_feedback` and updates structured `learning_preferences` (e.g., preferred time-of-day: `evening` vs `morning` for exercise).

- No shared AI model is ever fine-tuned on user data.
- Users can inspect, edit, or reset all learned preferences in **Me → My Memory & AI Control Center**.
