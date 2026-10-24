# Slot worker identity

## Question

Q1. Where does a slot dispatch's worker identity come from at completion, recheck and pretool rule checks, so a resumed or late completion checks its log against the same skill as a fresh completion and the log-route edit hook?

### Carries

- #314 expected behavior: "A resumed or late slot-worker completion checks its log against the same skill identity that a fresh completion and the log-route edit hook use."

## Findings

- better-than-training · `.claude/hooks/infrastructure/hook-state-tracking.ts` `resolveDispatchIdentity` reads `slot_dispatches[session:slot]`, which `releaseSlotDispatch` deletes and `pruneSlotDispatches` expires; with no record it returns the slot name. Read 2026-10-21.
- `.claude/hooks/pretool/pretool-skill.ts` `claimSlotDispatch` sets `worker: invocation.handoff.skill`; the effort guard also takes `workerName` from `invocation.handoff.skill`. The worker identity is always the handoff's `skill`.
- `.claude/hooks/infrastructure/log-facts.ts` `logFactsContextForLogPath` (log-route edit hook) builds context from `parsed.handoff.skill`; `skill-completion.ts` `completeDispatchResult` uses `resolveDispatchIdentity`. The two disagree after release/prune, so the error's suggested fix is always refused.
- Callers of `resolveDispatchIdentity`: `skill-completion.ts`, `enforcement/rules/phase-sequence.ts`, `enforcement/rules/handoff-schema.ts`, `scripts/effort-evidence-reconcile.ts`.
- `slot_dispatches` also enforces the per-session live-slot count in `claimSlotDispatch`.

## Taken

A's pick (autopilot, 2026-10-21): 1a. A slot dispatch's worker identity is its handoff's `skill`, read from the dispatch's handoff wherever identity is resolved (completion, recheck, phase-sequence, handoff-schema, effort-evidence-reconcile); `slot_dispatches` no longer answers identity and keeps only the live-slot count. Reason: one durable source already used by pretool and the log-route hook removes the expiry/resume failure class instead of extending the window. Rejected: 1b keep the slot record until completion is recorded (recheck and replays after prune still miss it). No consultant dissent (consultants dropped).
