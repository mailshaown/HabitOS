# BLOOM_PULSE.md — Proactive Personal Growth Intelligence

`src/features/agent/bloomPulse.ts` evaluates deterministic event rules (`proactive_agent_rules`) without running an LLM continuously in the background:

- **Triggers:** Consistent 14-day streak (suggest gentle step-up), repeated missed habits (suggest ReBloom), extended inactivity (warm welcome back), approaching goal target date, monthly/weekly reflection window.
- **Controls:** Respects `proactiveCoachingEnabled`, quiet hours, daily frequency cap, and user snooze/disable controls.
