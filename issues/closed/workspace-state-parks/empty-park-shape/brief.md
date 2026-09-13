# Brief: empty-park-shape

## What
A park with nothing queued is a first-class shape. `resume-state.schema.yaml` becomes 1.3.0 with `empty` added to `parked_handoff_role`; `next_phase_handoff_path` and `next_phase_handoff_digest` are required only when the role is `armed_gate` or `reentry_reference`; `next_phase_dispatch_cue` stays required. `freshness-predicates.ts` branches on the role so `empty` skips the parked-path, digest, role and parked-phase predicates and still runs artifact, version and prepared_at checks. Refusal messages name the resume-state artifact and the shape problem. `admin-create-resume-state` accepts an absent `next_phase_handoff_path` when the role is `empty`, keeps the `MISSING_NEXT_HANDOFF_CANDIDATE` halt for the other roles, and validates the artifact it wrote against the schema before returning `DONE`, halting `INVALID_ARTIFACT` otherwise. `compact-boundary-resume.md` documents the three shapes.

## Why
The most natural stopping point, work complete and next step undecided, cannot be written today and fails one session later as a missing-digest complaint that blocks all dispatch.

## Done-criteria
1. A 1.3.0 fixture with `parked_handoff_role: empty`, no path and no digest passes `evaluateResumeReadiness` and `validateResumeDispatch` allows dispatch of a fresh handoff.
2. A 1.3.0 fixture with role `armed_gate` and no digest fails schema validation; a fixture with role `empty` plus a path or digest fails schema validation.
3. Every existing 1.0.0, 1.1.0 and 1.2.0 fixture in the owner test file produces the same verdict as before this leaf, asserted by keeping those cases unchanged and green.
4. Malformed, unreadable and digest-mismatched artifacts are still blocked; the block message for a missing digest under a non-empty role names `resume-state.md` and the role.
5. The skill's Step 3 self-validation is exercised by a test that feeds the skill contract validator an artifact missing a required field and asserts `INVALID_ARTIFACT`; the skill's SKILL.md and the runbook name the `empty` shape and the self-validation step, asserted by the existing runbook contract test pattern.
6. `.claude/schemas/resume-state.schema.yaml` `_schema_version` enum and the predicates' accepted-version list both include 1.3.0.
7. `bun run hooks:selftest`, `bun run hooks:parity` and `bun run contracts:verify` exit 0.
