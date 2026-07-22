# Planning Brief

Imported seed: `issues/open/spawn-admission-atomicity.md`

## User Intent Snapshot

- Requested change: Make the spawn-admission lifecycle honest end to end — a typed `PROCEED` must always reach the gate the spawn rule is blocking on, and the admission ledger must never record a spawn that the harness subsequently denied.
- Outcome sought: The operator types `PROCEED` as rarely as possible and, when they do, exactly one thing happens: the pending gate confirms, the next spawn attempt is admitted, and if anything outside the framework stops the spawn, a retry works without manual `.hook-state.json` surgery.
- Why this matters now: Both failure modes reproduced live, twice, in one dispatch; each recovery required hand-editing hook state. The operator additionally wants the PROCEED cadence reduced to big blueprint phase changes only — not subphases — which makes every single stranded PROCEED proportionally more damaging.
- Constraints and exclusions: The typed-PROCEED mechanism, the hard-gate tier, and the utility allowlist stay. The harness-side auto-mode classifier is upstream and untouched. The park-shape contract gap is seeded separately (`resume-dispatch-semantics`). The PROCEED-cadence reduction (checkpoints only at big blueprint phase changes, never subphases) is operator-settled as a separate seeded issue (`reduce-proceed-cadence`) and excluded here.
- Decision trigger: Planning is approved when the confirmability fix shape is settled; the atomicity shape, retry-confirmation carryover, and reclaim trigger are already operator-locked (grill, 2026-07-22).

## Scope

- `.claude/hooks/infrastructure/hook-state-gates.ts` — `confirmIntentGate` implicit lookup; `pending_spawn_gate_id` lifecycle (creation-only write, deletion in cleanup, absence after unrelated state cycles); `consumeIntentGateAndAuthorize` committing authorization irreversibly at PreToolUse.
- `.claude/hooks/infrastructure/enforcement/rules/spawn-gate.ts` — `blockPendingGate` not re-arming the pointer; `classifySpawnAuthorization` treating `currentHandoffAuthorized` as an unconditional hard gate with no stranded-authorization discrimination.
- `.claude/hooks/userprompt/userprompt-controls.ts` — `proceed-no-gate` branch reachable while a blocking gate exists.
- PostToolUse/session accounting — nothing reconciles `authorized_handoffs` entries whose spawn never produced a worker.

## Non-Goals

- No change to the hard-gate tier model, the typed-PROCEED requirement, or the utility allowlist semantics.
- No fix to the harness auto-mode classifier; the framework becomes resilient to any post-hook denial regardless of source.
- No park/resume shape work beyond the gate-pointer durability interaction (`resume-dispatch-semantics` owns the rest).
- No gating-cadence policy change: where checkpoints fire (big phases vs subphases, unresolved-phase and default-tier PROCEED demand) is the separately seeded `reduce-proceed-cadence` issue. This issue must not add any new PROCEED prompt to any existing flow.

## Deliverables

- Confirmability repair: `confirmIntentGate` fallback and/or `blockPendingGate` pointer re-arm so every blockable gate is confirmable.
- Atomicity repair (operator-locked shape): two-phase provisional admission — PreToolUse writes a provisional authorization, the PostToolUse pass for the same spawn finalizes it; denied tool calls leave a reclaimable provisional entry.
- Preserved anti-replay: a handoff whose spawn demonstrably ran still hard-gates on re-dispatch.
- Regression coverage in the hook test suite for all four scenarios in the acceptance criteria.

## Inputs Reviewed

- Seed report `issues/open/spawn-admission-atomicity.md` (imported; also the lifecycle `seed_path`).
- Live surfaces re-resolved during import: `hook-state-gates.ts`, `spawn-gate.ts`, `userprompt-controls.ts`, `hook-state.ts` header.
- Operator note at import time: minimize typed PROCEEDs — only big phase changes during blueprint executions, not subphases.

## Findings

- `confirmIntentGate` (hook-state-gates.ts) resolves implicit PROCEED only through `pending_spawn_gate_id`; it never falls back to the scan `getDefaultPendingIntentGate` already implements, so a lost pointer makes a live gate unconfirmable. Confirmed live.
- `blockPendingGate` (spawn-gate.ts) re-blocks on a gate found by scope key without restoring `pending_spawn_gate_id`, so the deadlock is self-sustaining. Confirmed live.
- `consumeIntentGateAndAuthorize` consumes the gate and writes `authorized_handoffs` before tool execution; a post-hook denial leaves `currentHandoffAuthorized` true, which `classifySpawnAuthorization` maps to unconditional `hard-gate / duplicate-handoff-id`. Confirmed live.
- Gating cadence context: `classifySpawnAuthorization` already spawns checkpoint-free resolved blueprint phases without PROCEED (`blueprint-continuation` tier); PROCEED demand comes from checkpoint-flagged phases, unresolved phase targets, and the `default` tier.

## Decision Framing

1. Confirmability shape — fallback scan in `confirmIntentGate`, pointer re-arm in `blockPendingGate`, or both (seed recommends both); open for consultant positions.
2. Atomicity shape — settled (grill, 2026-07-22): two-phase provisional admission finalized at PostToolUse. Not re-opened.
3. Reclaim semantics — settled (grill, 2026-07-22): a retry of a stranded authorization rides the original PROCEED (no re-confirmation), reclaim triggers on both supersede-by-new-PreToolUse-pass for the same handoff and a short TTL for abandoned strands. Accepted tradeoff: within the reclaim window an unintended re-dispatch of the same handoff also rides the old confirmation. TTL length and provisional-entry field shape are consultant-level detail.
4. PROCEED-cadence goal — settled (grill, 2026-07-22): separate seeded issue `reduce-proceed-cadence`; this issue only guarantees no new PROCEED prompts.

## Detailed Checklist

- Workstream A — confirmability
  - [ ] `confirmIntentGate` implicit path falls back beyond `pending_spawn_gate_id` when the pointer is absent or dangling.
  - [ ] Genuine ambiguity (multiple pending aliased batches) errors instead of guessing.
  - [ ] `blockPendingGate` re-arms `pending_spawn_gate_id` for alias-less gates on every block.
  - [ ] `proceed-no-gate` unreachable while any spawn block is outstanding.
- Workstream B — admission/execution atomicity
  - [ ] PreToolUse admission writes a provisional authorization; PostToolUse for the same spawn finalizes it.
  - [ ] A stranded provisional entry is reclaimed by a new PreToolUse pass for the same handoff, and garbage-collected by a short TTL when abandoned.
  - [ ] Denied-after-admission retry succeeds without manual state edits and without a second typed PROCEED.
  - [ ] Exactly one ledger entry per handoff once a spawn actually runs.
  - [ ] Executed-handoff re-dispatch still hard-gates as `duplicate-handoff-id`.
- Workstream C — regression coverage
  - [ ] Orphaned-pointer confirmation test.
  - [ ] Block-time pointer re-arm test.
  - [ ] Denied-after-admission retry test.
  - [ ] Executed-handoff replay rejection test.

## Acceptance Criteria

- With a gate present in `intent_gates` and `pending_spawn_gate_id` absent, a blocked spawn followed by a typed `PROCEED` confirms that exact gate (hook emits `intent-gate-confirmed` with the blocking `gateId`); `proceed-no-gate` is unreachable while any spawn block is outstanding.
- A park/resume cycle (or `cleanupPendingIntentGates` run) between gate creation and confirmation no longer produces an unconfirmable gate.
- After a PreToolUse-admitted spawn whose tool call is denied by the harness, re-attempting the same handoff succeeds without manual edits to `.hook-state.json` and without a second typed PROCEED, and the authorization ledger ends with exactly one finalized entry for the handoff once a spawn actually runs.
- A handoff whose spawn completed (posttool observed) still blocks re-dispatch as `duplicate-handoff-id`.
- Regression coverage in the hook test suite for: orphaned-pointer confirmation, block-time pointer re-arm, denied-after-admission retry, and executed-handoff replay rejection.

## Done Means

A hard-gated spawn confirmed by one typed `PROCEED` is admitted exactly once, survives any post-hook denial with a working retry, and never requires hand-editing `.hook-state.json`.

## Grounding Anchors

- `.claude/docs/reference-index.md` - configured grounding index; keyword-scanned for gate/spawn/hook-state rows (none exist for the gate ledger).
- `.claude/hooks/infrastructure/hook-state-gates.ts` - intent-gate ledger: issue/confirm/consume lifecycle and `pending_spawn_gate_id` handling.
- `.claude/hooks/infrastructure/enforcement/rules/spawn-gate.ts` - spawn admission tiers, block paths, and PreToolUse admission commit.
- `.claude/hooks/userprompt/userprompt-controls.ts` - typed-PROCEED handling and the `proceed-no-gate` branch.
- `.claude/hooks/infrastructure/hook-state.ts` - facade whose header documents the state-file path.
- `issues/.scripts/lifecycle.ts` - issue state creation (`createIssueState`) used at import.

## Doc/Code Tensions

- `hook-state.ts:7` documents the state file as `/.spec/orchestrator/.hook-state.json`, but the live file is workspace-scoped under `.spec/workspaces/<workspace>/orchestrator/`. Re-confirmed at import: the header still carries the root path only.
- `hook-state-gates.ts` exports `getDefaultPendingIntentGate` as a fallback scan, implying implicit confirmation degrades gracefully — but `confirmIntentGate` never calls it. Re-confirmed at import against `confirmIntentGate`'s implicit branch.
- `spawn-gate.ts` block messaging promises "Type PROCEED to continue", which `confirmIntentGate` cannot honor whenever `pending_spawn_gate_id` is absent. Re-confirmed at import against `blockPendingGate` and `handleAcceptedProceed`.
- Seed's `paths.ts` anchor re-resolution deferred: not re-read at import; carried as seed-confirmed.

## Addendum Log

- 2026-07-22: Imported from seed `issues/open/spawn-admission-atomicity.md`; operator requested a planning grill and stated a PROCEED-minimization goal (big blueprint phase changes only, not subphases).
- 2026-07-22: Grill round 1 — operator locked: cadence goal to separate seed `reduce-proceed-cadence`; two-phase provisional admission; retry rides original PROCEED; reclaim via supersede-on-retry plus short TTL.
