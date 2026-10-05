# Blind rows for judge scoring — test-verify contradictions

Pick one side per row. Judge only from the two quoted sides and your read of the skill; you are not shown the evidence column. For each row: which side should win (the statement that should be true of the skill), why it fits the framework's goals and smallest behaviour change, and one sentence on what would change your mind.

## R1 — `previous_phase_handoff_path` optionality

- Side A: `previous_phase_handoff_path` is an **optional** skill input. `.claude/skills/test-verify/SKILL.md:26-27` lists it under `optional:`; Step 0 (SKILL.md:162) says "Extract `handoff.inputs.previous_phase_handoff_path` when present"; spec bodies read it conditionally (e.g. meta-content-coverage.md:43 "when needed for upstream render inputs").
- Side B: `previous_phase_handoff_path` is a **required** input. Six subroutine manifests list it under `required:` — meta-content-coverage.md:9, content-writing-coverage.md:9, css-output-coverage.md:9, nav-render-coverage.md:9, proper-noun-consistency.md:9, report-coverage.md:9.

## R2 — unsupported `verify_recipe.kind` outcome

- Side A: "Any other `verify_recipe.kind` must hard-fail with `HALT: INV_UNSUPPORTED_RECIPE_KIND: <value>`" — subroutines/verify/invariant-adherence.md:43.
- Side B: "FAIL if any referenced declaration is missing, uses an unsupported recipe kind, or fails its recipe check" — same file, :49. (In this skill a `HALT:` outcome is a halt verdict that writes neither findings record nor repairs envelope; a `FAIL` verdict writes findings and emits repairs.)

## R3 — `SANCTIONS_REGISTER_INVALID` outcome in SKILL.md

- Side A: "When the resolver exits 2 (`SANCTIONS_REGISTER_INVALID`), fail the verification and record the stderr detail." — SKILL.md:189 (Step 3 sanctions section).
- Side B: "Verdict `halt` (any `HALT:` outcome, including `SANCTIONS_REGISTER_INVALID`): write neither file and skip emit; a prior `repairs.json` stays untouched." — SKILL.md:233 (repairs epilogue).
