# Admission rule

## Question

Q1. What rule decides which skill may run in an explicitly named blueprint phase, and where does it live?

### Carries

- Intake expectation (#317): "The phase-sequence guard accepts a phase's `repairs_with` skill for that phase, so the repair batch runs and the gate can be rerun and closed with `advance-phase.ts --from <phase> --gate-handoff <path>`."
- Recorded decision, issues/closed/batch-and-bash-lane/gate-repairs/design.md (operator, 2026-09-26): the gate's own rerun is the only acceptance authority for its repairs.
- Locks: none.

## Findings

- Cause confirmed (A,B,C): `.claude/hooks/infrastructure/enforcement/rules/phase-sequence.ts:56` `skillPhaseDeclarationError` admits only `phase.skill`; slot identity is resolved first (`phase-sequence.ts:74`), so the slot dispatch is judged as `write-satellite-batch` and refused. Fixing it alone moves the refusal to `.claude/hooks/validation/validate-phase-sequence.ts` `resolveNamedPhase` (`phase-skill-mismatch`). `.claude/hooks/validation/validate-handoff-schema.ts:245` already admits `repairs_with`.
- History (A,C): guard 854b5bb52 (2026-07-17) predates `repairs_with` 8803fbefb (2026-09-13). B inspected only that the predicate predates 969d8c8de (B rebuttal 1).
- `phase.skill` is lowercased at parse (`.claude/hooks/infrastructure/phase-actor.ts:225`), `repairs_with` is not (`phase-actor.ts:289`). (C)
- Skill-only and scope-only inference must stay primary-only: a batch skill is primary in one phase and `repairs_with` in others (e.g. `dev-assemble-batch`: primary at local-business-website.md:189, repair owner of `development-render-verify` and `site-client-review`). (B,C; A)
- Blueprint grep 2026-10-21 (A): 24 `repairs_with` phases across 5 blueprints; no duplicate phase names among them; one combines `checkpoint: true` (`site-client-review`), two combine `parallelizable: true` (`development-render-verify` in national-brand and ecommerce).
- Full notes: slots/map-A.md, map-B.md, map-C.md, map-merged.md, map-rebuttal-B.md, map-rebuttal-C.md.

## Taken

A's pick under autopilot, 2026-10-21: 1a. One exported predicate in `.claude/hooks/infrastructure/phase-actor.ts`: a named phase admits a skill when it is the phase's `skill` or its `repairs_with`. `normalizePhase` lowercases `repairs_with` as it does `skill`. A named-phase skill refusal names both admitted skills when `repairs_with` is set (e.g. `uses write-satellite-content (repairs_with write-satellite-batch), not X`). Skill-only and scope-only inference stay primary-only. A repair worker is admitted to the gate phase but never accepts it: acceptance stays the gate's own rerun with its own empty bound envelope.

Reason: #317 is a drift bug between copies of one rule; one definition removes the class instead of patching one copy. Matches the blueprint as the single source and the schema check already in force.

Rejected: two-guard patch (A,B,C: keeps the drift); repairs_with in skill-only inference (B,C: ambiguity); rewrite repair handoffs to the producer's phase or direct mode (A,B: misattributes, breaks gate close); admit only handoffs whose items carry `repair` (C: schema check does not distinguish); admit any envelope `producer` (C: no failing case, hot guard reads workspace files).

Standing dissent: none.
