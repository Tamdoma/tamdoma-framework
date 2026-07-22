# Seeded Issue

## User Intent Snapshot

The operator wants to type `PROCEED` as rarely as possible: only at big phase changes during blueprint executions, and not at subphases or incidental spawns. Every other spawn the framework already trusts (blueprint continuations, resolved sub-work) should flow without a typed confirmation.

## Observed Symptom

During blueprint executions the operator is prompted for `PROCEED` more often than at major phase boundaries. The spawn-admission tier model (`classifySpawnAuthorization` in `.claude/hooks/infrastructure/enforcement/rules/spawn-gate.ts`) already admits checkpoint-free resolved phases without confirmation (`blueprint-continuation` tier), so the excess PROCEED demand comes from the remaining hard-gate sources: checkpoint-flagged phases that are not "big" phase changes, phase targets the resolver cannot match (`phase-unresolved`), and spawns with no blueprint context at all (`default` tier).

## Expected Behavior

- A typed `PROCEED` is demanded only at operator-meaningful blueprint phase boundaries ("big" phase changes), never at subphases.
- Spawns inside an authorized blueprint execution that are not big phase boundaries are admitted without confirmation.
- The mapping from "big phase change" to checkpoint demand is explicit and auditable in blueprint/phase definitions, not an emergent side effect of resolution failures.

## Violated Intent

The confirmation gate exists to put the operator in control of consequential transitions. Prompting at subphases and on resolution fallbacks inverts that: it trains the operator to type `PROCEED` reflexively, which erodes the value of the confirmations that matter.

## Scope Of The Problem

- Where checkpoint flags are authored on blueprint phases, and which phases currently carry them (audit needed: this seed did not enumerate live blueprint definitions).
- `classifySpawnAuthorization` tier mapping — specifically how `phase-unresolved` and `default` translate into PROCEED demand during blueprint executions.
- Phase-target resolution (`resolveCanonicalPhaseTarget` in `.claude/hooks/validation/validate-phase-sequence.ts`) — how often legitimate blueprint sub-work lands in `unresolved` and therefore hard-gates.

## Recommended Direction

1. Audit live blueprint phase definitions for checkpoint placement; restrict checkpoint flags to major phase boundaries.
2. Decide and implement the policy for `phase-unresolved` and `default`-tier spawns occurring inside an already-authorized blueprint execution, so they do not each demand a fresh PROCEED.
3. Keep the hard-gate mechanism, typed-PROCEED semantics, and utility allowlist unchanged — this issue moves where gates fire, not how they work.

## Acceptance Criteria

- A full blueprint execution demands typed `PROCEED` only at its major phase boundaries.
- Subphase spawns within an authorized execution are admitted without confirmation.
- Checkpoint placement is explicit in blueprint definitions and covered by the hook test suite.

## Constraints And Exclusions

- The spawn-admission atomicity fixes (unconfirmable gate, stranded ledger) are owned by `spawn-admission-atomicity` and excluded here; this issue depends on those landing first so cadence changes ride an honest ledger.
- The confirmation mechanism itself (typed PROCEED, intent gates, anti-replay) is out of scope.

## Grounding Anchors

- .claude/hooks/infrastructure/enforcement/rules/spawn-gate.ts
- .claude/hooks/validation/validate-phase-sequence.ts

## Doc/Code Tensions

- Not yet grounded: live blueprint checkpoint placement was not enumerated when this seed was written; the import-time grounding pass must audit actual blueprint definitions before trusting the "excess PROCEEDs come from checkpoint/unresolved/default" attribution beyond the tier model itself.
