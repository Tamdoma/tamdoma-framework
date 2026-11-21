# Rebuttal: path-resolution, slot B

Evidence tier for every path below: better-than-training, main read 2026-11-19. Paths are under `.claude/`.

## Q1 Open, C's dispatch-time refusal of a flat `output_path`

Disagree. It is a new gate with no decision naming it (signpost 3a). The flat value came from the four blueprint rows, which 1a corrects. The first lookup already runs inside finalize: `skills/design-create-mockup/subroutines/finalize/variant-assembler.md:86` calls the active-set CLI with `--variants-dir "<output_path>"`. With 1a's named halt, a flat directory stops there, before content verify and Lens.

## Q2 Differ

I change part of my position. C's fact is right and I missed it: the gate declares `assignments_path` and `state_path` (`skills/test-verify/subroutines/verify/mockup-content-coverage.md:31-36`, `skills/test-verify/SKILL.md:48-53`), and `coverage-core.ts:30-34` reads both from the producer handoff only. A declared input the script ignores is a defect in its own right.

I still disagree with the `master_handoff_path` hop. It makes two handoff shapes valid for one input, and the merged note's own fact says the framework's proof passes the prep handoff (`workflow/scripts/run-variant-count-proofs.ts:349`).

Position now:
- Keep 2a for which handoff is passed.
- The two declared gate inputs must stop being dead. One of two ways, not both: `coverage-core.ts` reads them from the gate handoff and no longer from the producer handoff, or the gate drops the two declarations.
- I pick the first. The gate is the consumer of the plan, the descriptions already say "defaults to the walk's _variant-assignments.yaml", and the producer handoff then supplies content and output paths only. That is still one source per fact.

## Q3 Directory creation, C's mkdir or "output_path under deliverable_dir" rule

Disagree with both additions.
- mkdir: no failure was observed from a missing directory. The intake says the skill ran normally once the key was re-added (INTAKE.md #741 Observation, practitioner, 2026-11-19). `hooks/pretool/pretool-skill.ts:516-529` creates `outputs.deliverable_dir`, which holds the same directory in producer handoffs (`variant-planner.md:407,412`).
- The containment rule is a new check with no decision naming it, and no report shows the two keys diverging.

## Q3 tag

"flagged entries skip the existence check and the pre-spawn glob verification (C)": I agree with it. My note covered only the existence check at `handoff-resolver.ts:826`. The verification added at `:837-839` must be skipped too, or the draft still asks for a glob on a directory that does not exist.
