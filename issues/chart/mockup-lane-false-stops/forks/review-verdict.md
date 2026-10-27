# review-verdict

## Question

Q1: #392 Does a review that completed and found defects HALT?

### Carries

- Operator values (autopilot switch-on, INTAKE.md): simplicity, function over form, removing over adding, systems thinking, speed and price.

## Findings

See [merged notes](../slots/g1-merged.md#review-verdict), blind maps in ../slots/map-A.md, map-B.md, map-C.md.

Rebuttals: ../slots/g1-rebuttal-B.md (execution vs verdict separation, phase-close proof), ../slots/g1-rebuttal-C.md (VARIANTS_CONVERGED, in-flight receipts, envelope verdict readers).

## Taken

A's pick under autopilot (2026-10-25), round 3 answer `1a`:

- Only the `HALT: VALIDATION_FAIL: anti-ai-design-smell` line goes, in `rendered-variant-review.md` and `composition-slot-audit.md`. A review that completed writes a done execution status with complete coverage and a fail review verdict with findings and `repairs.json` (B). Kept HALT lines, exhaustively: `MISSING_INPUT`, `VALIDATION_BLOCKED` (incl. `BROWSER_UNAVAILABLE`), `VARIANTS_CONVERGED`, `SITE_MEDIA_DERIVATIVE_MISSING` (C). Phase acceptance stays a fresh gate run with `repairs: []` (`parallel.md` Repair Lane).
- Readers of the HALT string and of the envelope verdict (SKILL.md, `whole-skill-default.md`, recordings, fixtures, convergence handling) are inventoried and re-pointed so a failing set never reads as pass: Open for the plan with that constraint. `whole-skill-default.md` changes only if it emits repairs.
- Proof: the log the new text describes, fed to the real `skill-completion.ts` and `batch-lane.ts repair`, is accepted and repair handoffs are emitted for rendered-variant and composition routes; a log with a kept HALT is still refused by both; a fail verdict with pending repairs closes its phase neither by normal completion nor by `advance-phase`; a fresh accepted rerun closes it. Local bun test, no model run. Model compliance with the new text is unproven and stated in the design.
- Cost accepted: gate logs already written with the old line still get `GATE_LOG_HALTED`; each affected consumer re-runs the gate once (C).
- Rejected: exempt `VALIDATION_FAIL` in repair (skill-completion still blocks); any HALT with a repairs file (stale receipts); parsed facts in both consumers (changes the completion rule every skill uses).
- Standing dissent: none.

Clarification 2026-10-25 (A, from leaf review ../slots/g1-leaves-B.md and g1-leaves-C.md): `whole-skill-default.md` emits no repairs and keeps its HALT, so SKILL.md scopes that line to it; the existing phase-close guard is `posttool-core.ts` checkedProgression plus `advance-phase.ts`, proven, not rebuilt.
