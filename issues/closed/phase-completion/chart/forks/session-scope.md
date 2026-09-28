# Session scope

## Question

### Q26 · Should a checkout allow one live orchestrating session at a time, enforced by a lease in hook state, instead of session-scoping every hook record?

### Carries
- Hook state, dispatch records, the checkpoint gate and state.md resolve per checkout (hooks/infrastructure/hook-state-core.ts:188,193, hooks/infrastructure/paths.ts:159-167).
- A second bind on the same handoff path overwrites the first session's dispatch (hooks/infrastructure/hook-state-tracking.ts:187-201), and the first session's stop is then held (hooks/posttool/subagentstop-skill.ts:91-104).
- Operator 2026-09-23: "Simplicity, clarity, elegance, not just bashing through every bug. Systemic fixes that make the framework work more elegant, cheaper, faster and overall with less bugs."

## Findings
- (F) A lease removes the class and matches how the framework is used. Session-scoping every record only guards it.
- (B) Two-session cases must still be tested: separate runs stay separate, and a simultaneous close advances exactly once.
- Round 1 (A, B, F, B rebuttal D1-D6): slots/round1-merged.md.

## Taken
Operator 2026-09-26: "26a". One live orchestrating session per checkout. The lease is taken at a session's first workflow Skill dispatch, not at session start, refreshed by every hook event from that session, and taken over when idle for 30 minutes or at once by an explicit takeover command. Forks and slots share their parent's session and are unaffected. Worktrees are separate checkouts with their own lease.
Reason: a checkout already has one active workspace (hooks/infrastructure/paths.ts:159-167), so a second orchestrating session already conflicts. The lease removes the class instead of guarding every record (F). The Q24 phase-entry check still applies (B D1).

Extended 2026-09-26 by Q27 and Q29 "All a" (leaf-shape.md): the lease is a root file with its own lock, takeover is a release command, and admin-activate-workspace is lease-scoped.
