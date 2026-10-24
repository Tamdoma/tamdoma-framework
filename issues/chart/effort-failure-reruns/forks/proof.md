# Proof for effort-failure reruns

## Question

Q1. What proves the destination: deterministic hook tests, or a live consumer rerun?

### Carries

- Forks admission-rule (1a) and rerun-identity (2a).
- Original design test rule: real hook entry points on fixture state, no mocked state layer (`effort-dispatch-guard/design.md:36`).

## Findings

- Existing tests cover two failures only for an unrelated spawn (`effort-failures.test.ts:242`), single-failure rerun admission (`:264`) and new-id clearing with an identical path (`:585`). None covers the #324 sequence (A,B,C).
- `phase-advance-replays.test.ts` already drives effort evidence through to a real successful phase advance (B rebuttal 1); an empty `pendingRefusals` alone does not prove close (`advance-phase.ts:844-880`).
- Reusing the old dispatch id would hide identity bugs through the own-id clear (B Q2).
- Options: 3a deterministic tests through the real rule, completers, reconcile CLI and one real phase advance (A,B,C); 3b admission unit test only (rejected B: misses the clear and close); 3c paid live consumer rerun (rejected A,B,C: no model behavior under test).

## Taken

A's pick under autopilot, 2026-10-21: 3a, using only the existing test runner and fixture pattern; no live run and no new machinery. Bug criteria show red on main first. Reason: every property is local hook-state logic. No consultant dissent.
