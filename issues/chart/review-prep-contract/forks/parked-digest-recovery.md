# Parked-digest recovery

## Question

Q1. After #359's producer prints literal paths, does a failed parked handoff still need a new recovery route?

### Carries

- In-phase repair rule on main (leaf `repair-before-halt`, chart `issues/chart/in-phase-repair/`).

## Findings

- A: build nothing. With the cause removed, the corrected producer reruns the same authorized handoff, which `.claude/hooks/infrastructure/enforcement/rules/verification-gate-failure.ts:61` permits. (A)
- B's opening map proposed a scoped resume-state re-arm route (map-B C4-L3), then conceded: no new route, and `.claude/hooks/validation/freshness-predicates.ts:287` keeps rejecting unauthorized parked-handoff changes. B notes this does not prove residue acceptance repairs every digest deadlock. (B rebuttal B6)
- Maps: `issues/chart/hook-evidence-integrity/slots/map-merged.md` K4, `map-B.md`, `map-rebuttal-B.md`.

## Taken

A's autopilot pick, 2026-10-22: 1a, build no new recovery route. The deadlock in #359 came from a producer that could not pass its own check. Once review-prep writes literal paths (fork `inventory-source`), the same authorized handoff reruns and passes, which `verification-gate-failure.ts:61` already allows. A re-arm route would add a second way to change a parked handoff without the digest check in `freshness-predicates.ts:287`, which is the authorization the gate exists to keep.

- Rejected 1b, a scoped resume-state re-arm route (B's opening map C4-L3): adds a bypass surface for a failure the leaf removes at its cause.
- Standing consultant note (B rebuttal B6): nothing proves residue acceptance repairs every digest deadlock. Recorded under CHART.md Off route, not built.
