# BLOOM_MEMORY.md — Lifelong Personal Memory Engine

## Purpose

Bloom Memory transforms raw activity events into structured, transparent, user-controlled personal memory so Bloomie remembers where the user began, what works for them, and how to guide their next step.

## Memory Categories

1. **Profile Memory:** User-approved goals, interests, available daily time, preferred routines, coaching personality.
2. **Behavioral Memory:** Observed completion times, consistency rates, partial completions, intentional skips, focus durations, energy/sleep check-ins.
3. **Achievement Memory:** First completed habits, personal records, lifetime totals, completed milestones, successful ReBloom recoveries.
4. **Reflection Memory:** Opt-in lessons, challenges, and weekly reflections (strictly gated by user consent).
5. **Adaptive Memory:** Derived patterns (best time of day, sustainable difficulty, effective routine pairings) with confidence scores.

## Continuous Processing Pipeline

```text
User Activity -> Event Storage (habit_events / focus_sessions)
  -> Daily/Weekly Aggregates (progress_snapshots)
  -> Deterministic Pattern Rules (minimum evidence threshold: e.g., >= 5 events)
  -> Personal Memory & Behavioral Insights (confidence 0.0 - 1.0)
  -> Bloom Guide Recommendation (with evidence references)
  -> User Feedback (confirm / modify / reject)
  -> Updated Memory Confidence & Future Recommendations
```

## Safeguards & User Control

- **Fact vs. Inference:** `confirmation_status` (`observed` | `inferred` | `confirmed` | `rejected`) prevents treating unconfirmed guesses as facts.
- **Cold Start:** Uses only explicitly selected onboarding goals and starter habits; never fabricates history.
- **My Memory Dashboard:** Users can inspect, confirm, edit, or delete any memory, disable categories, and cascade-invalidate dependent insights when source events are deleted.
