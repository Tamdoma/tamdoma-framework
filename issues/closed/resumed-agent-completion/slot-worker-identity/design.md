# Design: slot-worker-identity

## Binding decisions, verbatim

### slot-identity (issues/chart/resumed-agent-completion/forks/slot-identity.md), A's autopilot pick 2026-10-21, not an operator answer

Q1 (1a): a slot dispatch's worker identity is its handoff's `skill`, read from the dispatch's handoff wherever identity is resolved (completion, recheck, phase-sequence, handoff-schema, effort-evidence-reconcile); `slot_dispatches` no longer answers identity and keeps only the live-slot count. Reason: one durable source already used by pretool and the log-route hook removes the expiry/resume failure class instead of extending the window. Rejected: 1b keep the slot record until completion is recorded (recheck and replays after prune still miss it).

Excluded here: late-failure-supersede (supersession rule in `advance-phase.ts`), refused-handback-terminal (handback offer signal).

## Standing design

/home/ivan/.claude/skills/chart-issues/assets/standing-design.md

Interpretation: a bug fix, so criterion 1 is shown failing on the base commit and passing after, through the real `completeDispatchResult` path with a temporary hook state and handoff on disk. No model stage, no live run, no new runner: existing hook test fixtures and `bun test` carry the cases.

## Leaf architecture

Owned surfaces: `.claude/hooks/infrastructure/hook-state-tracking.ts` `resolveDispatchIdentity` and its callers `.claude/hooks/posttool/skill-completion.ts` `completeDispatchResult`, `.claude/hooks/infrastructure/enforcement/rules/phase-sequence.ts`, `.claude/hooks/infrastructure/enforcement/rules/handoff-schema.ts`, `.claude/hooks/scripts/effort-evidence-reconcile.ts`, and `.claude/hooks/scripts/recheck-completion.ts` where it builds the completion context; plus their tests.

- Source of truth: `pretool-skill.ts` slot claim copies `invocation.handoff.skill` into `worker`; `log-facts.ts` `logFactsContextForLogPath` builds context from `handoff.skill`. After this leaf identity resolution reads the handoff the caller already holds (`ctx.handoff`, `invocation.handoff`) or parses `dispatch.handoff_path`.
- State altered: `slot_dispatches` loses its identity role. Consumers relying on it: `claimSlotDispatch` live-slot count (kept), `releaseSlotDispatch`/`pruneSlotDispatches` (kept), the tool_use_id cleanup near `hook-state-tracking.ts` slot-claim removal (kept). Open for the plan: whether `slot_dispatches.worker` still has a reader after the change; remove the field only if none.
- A slot handoff without a `skill` keeps today's behaviour of resolving to the slot name (pretool already refuses an unpinned slot worker). Open for the plan: confirm that refusal path.
- Excluded: `advance-phase.ts` (late-failure-supersede).
