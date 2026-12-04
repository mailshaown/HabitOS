# AI_AUTHORIZATION.md — 4-Level AI Authorization Framework

| Level | Scope | Rule |
|---|---|---|
| **Level 1 — Read & Understand** | Read-only tools & memory retrieval | Automatic within user's own `userId` and active consents. |
| **Level 2 — Prepare & Recommend** | `agent_action_proposals` | Milo prepares proposals without mutating user tables. |
| **Level 3 — Execute Approved Changes** | `create_habit`, `create_goal`, `apply_recovery_plan`, etc. | Requires explicit `agent_action_approvals` bound to the exact `proposalHash`. Invalidated if modified. |
| **Level 4 — Restricted Operations** | Account deletion, permanent data deletion, consent changes, data export, subscriptions | Strictly blocked from Milo; user-only in `Me` settings. |
