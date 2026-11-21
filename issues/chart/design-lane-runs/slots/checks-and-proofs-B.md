# Fork notes: checks-and-proofs, slot B

Evidence tiers: operator, practitioner (consumer run reports in INTAKE.md), better-than-training (main read 2026-11-19), model-knowledge. Paths are under `.claude/`.

## Q1 (#737): which `document` alias

Pick 1a, an unshadowed `const` whose initializer is the unbound global `document`.
- Reason: it removes the reported failure with the binding context the library already builds.
- Cost: one branch in `unwrapQuery` and three corpus cases.

Rejected:
- 1b: no report shows `window.document` or `globalThis.document`. Each extra form widens the matcher and needs its own shadow rules.
- 1c: a kit rule depends on the model following it. Each miss costs one Fable design round.

Evidence:
- better-than-training: `skills/_shared/libraries/motion-vocabulary/index.js:414-418` accepts only the identifier `document`. `collectBindingContext` (`:514-525`) already resolves bindings.
- practitioner: one failed finalize, passed after a literal rewrite (INTAKE.md #737).

Pitfalls:
- P1: a `let` alias reassigned to an element would pass as the global. Removal: accept `const` only, with a corpus case for the `let` form that still fails.
- P2: the shadowed-parameter case must keep failing. Removal: keep `fixtures/corpus.json:389` unchanged and green.
- P3: the alias is declared in an outer scope and used in a nested function. Removal: one corpus case for that shape.

## Q2 (#734): slot 11 dispatch done-test

Pick 2a, the guard's verdict at the real pretool boundary on a real batch handoff.
- Reason: `slot-worker-pin-mismatch` is decided in `hooks/infrastructure/effort-guard.ts:104-108`, called from `hooks/pretool/pretool-skill.ts:311-314`, before any model starts.
- Cost: one test with a `design-variant-batch` handoff claiming `meta-batch-slot-11`. Zero spend.

Rejected:
- 2b: a paid Fable launch proves the host offers the model, which the done-test does not ask. This host refused paid launches last session.

Evidence:
- better-than-training: files above. `workflow/scripts/contracts-verify.ts:634` also raises `worker-pin-matches-no-group` when a worker pin fits no pool group, and it runs in `hooks:verify`.

Pitfalls:
- P4: the test builds its own fixture pool and misses the committed one (`hooks/tests/slot-dispatch.test.ts:38,45` use a fixture pool). Removal: the test reads the committed `batch-slot-pool.json` and the live skill frontmatter.
- P5: `hooks/tests/skill-effort-pins.test.ts:169` regenerates ten slots only. Removal: the lock already sets the count to 11.

## Q3 (#735): underscore-name done-test

Pick 3a, recorded finalize write paths through the real hook, in both layouts.
- Reason: the refusal is a pure pattern decision in `hooks/validation/validate-spec-path.ts:112`.
- Cost: one test. Zero spend.

Rejected:
- 3b: a paid finalize run re-proves what the consumer already ran twice.

Evidence:
- better-than-training: `hooks/tests/fixtures/mockup-bundle/recordings/mockups-finalize/` holds writes to `mockups/mockup/_variant-notes.md`, `_mockup-notes.md` and `_photo-treatments.yaml`.
- better-than-training: run against the current regex, flat `mockups/_variant-notes.md` and `mockups/_variant-review/summary.json` are refused.
- operator: two finalize runs wrote the three files after the fix (seed-decision-735.md).

Pitfalls:
- P6: the recorded paths alone do not reproduce the defect, because they are in the project layout. Removal: the test maps the same file names to the flat directory and asserts refusal before the change and acceptance after. The flat cases are the proof.
- P7: path-resolution Q1 may make the flat layout undeclared. The regex is still the lock, and the hook test does not need a valid flat project.

Not asked:
- N1: `_variant-review/summary.json` (a directory with a leading underscore) should be one of the flat cases. The lock's regex covers it through the `\/.+` tail.

## Q4 (#736): design-system audit done-test

Pick 4b, with its limits stated.
- Reason: the lock's text ran in the consumer and the rerun audit passed with `coverage: complete` (seed-decision-736.md). That is the operator's own evidence for the same sentences.
- Cost: the two sentences in `skills/test-audit-design-impeccable/SKILL.md` (step 6, `:144`) and `subroutines/phases/whole-skill-default.md` (`:85`). A completion-hook case for a design-system log with complete coverage and no screenshots.
- Limit to state in the leaf: the hook case proves little by itself. No hook, script or test requires screenshots for this route today. The residue came from the agent following the text (`hooks/posttool/skill-completion.ts:324-325` blocks on the log's own residue coverage). Whether a model follows the new text is unproven on main.

Rejected:
- 4a: blocks a locked fix on N1 for evidence the operator already has.
- 4c: same block as 4a.

Evidence:
- better-than-training: files above.
- operator: the lock.

Pitfalls:
- P8: the lock cites "the checklist line" and "line 118". On main `SKILL.md:177` and `whole-skill-default.md:118` are connector-routing lines with no 1440 or 390 wording. Removal: the worker places the lock's sentences at step 6 in both files and adjusts the checklist line by intent.
- P9: no recording exists, so nothing guards the text later. Removal: when N1 opens, one audit run is recorded under a grant as a follow-up leaf, not a blocker.

Not asked:
- N2: does the `rendered-variants` route need the same clause? It audits HTML only (`rendered-variant-review.md:64`), so no.

## Q5 (#734 findings): Fix bar or record

None reaches the Fix bar. All three are recorded only.
- `modelFamily` (`effort-guard.ts:83`): the branch runs only when `availableModels` is set (`:131-133`). The host fact says neither settings file sets it, and an exact id passes anyway (`:89`). Record it.
- Nine more live-pin tests (map-B X3): none names `design-create-design-system` or `design-variant-batch`, so `hooks:verify` passes with the lock as written. Record it in review-copy-cost, whose #729 pin change hits `hooks/tests/writer-proof.test.ts:74`.
- Recorders hard-code opus (`workflow/scripts/record-mockup-bundle.ts:81,986`, `record-mockup-video.ts:1315`): they matter only at the next re-record of those stages. #734 changes a pin, not a model-facing input, so no re-record is due. Record it as a seed candidate: the recorder reads the live pin.
