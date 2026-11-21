# Fork notes: path-resolution, slot B

Evidence tiers: operator, practitioner (consumer run reports in INTAKE.md), better-than-training (main read 2026-11-19), model-knowledge. Paths are under `.claude/`.

## Q1 (#733): declared mockup layout

Pick 1a, one layout `deliverables/design/mockups/[project]/`.
- Reason: the flat row is the single place the wrong state is created (signpost 3a). Every lookup and the planner already use the project form.
- Cost: four blueprint rows, the flat handoff-schema.md examples, one flat-dir halt test per lookup. A project already in the flat layout must move its files (consumer side, signpost 6a).

Rejected:
- 1b: three lookups would each need the project from state for a flat dir. Two projects in one workspace collide in a flat dir.
- 1c: an extra argument on four scripts and one gate handoff, and the layouts still differ.

Evidence:
- better-than-training: flat row at `workspaces/website/blueprints/local-business-website.md:1408`. Project form at `:974`, `skills/_shared/scripts/active-set.ts:64`, `workflow/scripts/select-mockup.ts:155-171`, `skills/design-create-mockup/subroutines/prep/variant-planner.md:407,412`.
- practitioner: the orchestrator took the flat path from the table row after the resolver dropped the overlay (INTAKE.md #733 "Contributing").

Pitfalls:
- P1: seed-decision-735's done-test names the flat path. Removal: prove the #735 regex through the hook on both layouts (checks-and-proofs Q3).
- P2: the flat-dir halt must name the expected path. Removal: the halt test asserts it.
- P3: `active-set.ts` and `select-mockup.ts` hold the same rule twice. Removal: one test case per lookup.

Not asked:
- N1: the report says Lens halted `REVIEW_EVIDENCE_MISSING`. On main an empty active set at `dev-lens-connector/scripts/check-review-evidence.ts:141` leads to `REVIEW_EVIDENCE_STALE` (`:145`). The plan reproduces the Lens halt on a fixture first.

## Q2 (#733, third halt): which handoff feeds the gate

Answer from main: the resolver wires nothing. `hooks/infrastructure/handoff-resolver.ts` has no reference to `phase_handoff_path` (grep, 2026-11-19). The key is a plain required `type: path` input (`skills/test-verify/SKILL.md:23-25`, `skills/test-verify/subroutines/verify/mockup-content-coverage.md:5-7`) described only as "Handoff JSON for the phase being verified". The blueprint phase entry (`local-business-website.md:106-109`) names no source. The phase before the gate is `mockups-finalize` (`:101-105`), so the natural reading is the finalize handoff, which `coverage-core.ts:74-79` `readDesignMockupHandoff` rejects.

The framework's own proof wires the prep handoff: `workflow/scripts/run-variant-count-proofs.ts:349` sets `inputs: { phase_handoff_path: prepRel }` for `mockups-content-verify`, and `:365` sets `finalizeRel` for the impeccable audit.

Pick 2a, the gate reads the mockups-prep handoff and `coverage-core.ts` keeps one source.
- Reason: the wrong state is created where the input is described. The `mockup-content-coverage.md` input description and the blueprint phase text name the mockups-prep handoff.
- Cost: text in one subroutine and four blueprints. No code.

Rejected:
- 2b: two more read paths in `coverage-core.ts` (the gate's own `assignments_path`, a hop through `master_handoff_path`). Each is a second source for the same fact.

Evidence:
- better-than-training: files above.
- practitioner: three of three attempts failed in Buffalo, two passed only with a temp copy of the producer handoff (INTAKE.md #733 item 1 and 3).

Pitfalls:
- P4: a description in prose can be misread again. Removal: the halt message at `coverage-core.ts:78` names "the mockups-prep handoff". A message edit, not a new gate.
- P5: other test-verify routes share the same vague description. Not in the seed. Record only.

Not asked:
- N2: should the resolver fill `phase_handoff_path` from the walk's handoff history per phase? That removes the hand step for every gate. Record as a seed candidate.

## Q3 (#741): how the resolver knows an output path

Pick 3a, an explicit flag on the manifest input entry.
- Reason: the skill knows which input is its own output.
- Cost: one frontmatter field on each producer's `output_path` (`design-create-components/SKILL.md:77-79`, `design-create-design-system/SKILL.md:60-62`, `design-create-mockup/SKILL.md:25-27`, plus any other producer the plan's grep finds), the manifest type, one branch at `handoff-resolver.ts:826`, two test cases beside `hooks/tests/handoff-resolver.test.ts:363-382`.

Rejected:
- 3b: the metadata is incomplete. Only mockup has `spec_path_pattern` (`SKILL.md:117`), only components has `produces` (`:112-114`), design-system has neither.
- 3c: a key-name rule silently exempts a skill that consumes another skill's `output_path`.

Directory creation, from main: `hooks/pretool/pretool-skill.ts:516-529` creates `outputs.deliverable_dir` and the log directory only. Nothing in hooks creates `inputs.output_path`. In the producer handoffs the two keys hold the same directory (`variant-planner.md:407,412`), so the directory exists at dispatch through `deliverable_dir`, and the Write tool creates parents otherwise. No creation step is needed.

Evidence:
- better-than-training: files above. The resolver already says of `outputs.*` "the destination need not exist yet" (`handoff-resolver.ts:1206`).
- practitioner: three of three first producer drafts dropped the key (INTAKE.md #741).

Pitfalls:
- P6: a flagged path with a typo now passes the resolver. Removal: `validate-spec-path` refuses the write.
- P7: a new producer forgets the flag and hits the same drop. Removal: the `fix_overlay` next-step message (`:575-579`) names the flag.

Not asked:
- N3: `inputs.output_path` duplicates `outputs.deliverable_dir` in these producers. Dropping the input would remove the class, since outputs are already exempt. It changes three skill contracts and model-facing text, so it needs re-records. Record it.
- N4: the AMBIGUOUS draft still becomes a handoff without the key. The resolver CLI only prints (`:1289-1293`). The writer was not found. 3a removes the trigger, so leave it and record it.
