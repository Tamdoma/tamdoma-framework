# Design: late-failure-supersede

## Binding decisions, verbatim

### late-failure-supersede (issues/chart/resumed-agent-completion/forks/late-failure-supersede.md), A's autopilot pick 2026-10-21, not an operator answer

Q2 (2a): on the units path, a failed record is superseded by a clean completion of the same worker (matched by `handoff.skill`, same blueprint and phase) opened after the failed record opened, when every unit of the failed record is proven complete at the current revision. Gate records with no units keep the opened-after-closed rule. Reason: the current-revision unit proof is the property the closed-after rule protected; a late stale write breaks that proof and keeps the block. Rejected: 2b leave and use manual acceptance (hand step every time).

Carried: slot-identity Q1 (1a) — worker identity is the handoff's `skill`.

Excluded here: slot identity resolution in hooks (slot-worker-identity), handback offers (refused-handback-terminal).

## Standing design

/home/ivan/.claude/skills/chart-issues/assets/standing-design.md

Interpretation: a bug fix; criterion 1 fails on the base commit and passes after, through the real `advance-phase.ts` CLI or its exported check over a temporary spec root with hook state, handoffs and unit-outcome records written by the test. No model stage, no live run, no new runner.

## Leaf architecture

Owned surfaces: `.claude/workflow/scripts/advance-phase.ts` `recordSuperseded` and `unitsProvenComplete`, plus their tests.

- `recordSuperseded` callers: `unitsProvenComplete` (units path), the no-unit branch of `checkManifestRule`, `checkGateRule`, the triage filter and the second manifest/gate site further down. Only the units path changes ordering; the others keep the opened-after-closed rule. Open for the plan: whether to split the units-path predicate into its own function or pass the mode, choosing the form without a logic-switching flag.
- Matching identity moves from `record.skill` to the handoffs' `skill` for the units path. Open for the plan: whether the gate paths also suffer the slot-name mismatch; change them only if a gate record can be a slot dispatch, otherwise leave them.
- The attempt-records branch of `recordSuperseded` (`state.attempt_records`) already falls back to `handoff.skill`; keep its behaviour.
- Excluded: `.claude/hooks/` identity resolution (slot-worker-identity); `#341` gate log stamp (separate chart review-gate-log).
