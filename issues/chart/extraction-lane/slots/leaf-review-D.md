# Leaf review D: extraction-lane

Slot D, 2026-11-21, main 0977bcd96b. Disagreements only. Paths are under `.claude/` unless they start with `issues/`. Every leaf, index and held draft not listed checked out, including blocked-by names (each resolves to one leaf), package scripts and recorder flags.

## Findings

### LR1. `extraction-manifest-path`, criterion 2: the proof command cannot show a rendered `inputs.output_path`

- Evidence: `skills/dev-build-astro/test/offer-scoping/run-fixtures.ts` `runChain` only plants files with `plant()`. It spawns no script. The strings `batch-lane`, `context-build` and `inject-context` do not appear in the file (grep count 0), and it asserts no `output_path` value.
- `inputs.output_path` of an extraction worker is set by `skills/_shared/scripts/batch-size-fit.ts` from `batch-lane.ts` `resolveOutdir(manifest, dirname(mAbs))`.
- Consequence: the criterion passes with the fixture green while offer workers still write into `.spec`. That is the gap pick 5 closes.
- Buildable form: prove criterion 2 with a `batch-lane.ts create` case, plain and two-offer, in `hooks/tests/batch-lane-fixtures.test.ts`. Keep `run-fixtures.ts` only for the planted location (K5).

### LR2. `extraction-manifest-path`, criterion 1: "extraction-unit repair resolution" is gate prose, and the one script on that path is outside ownership

- Evidence: the resolution step is the paragraph "Resolve each failing data file to its extraction batch unit" in `skills/test-verify/subroutines/verify/content-extraction-coverage.md`. A model reads `inputs.manifest_path`. No script does it. `skills/_shared/scripts/gate-repairs.ts` has no match for `manifest`.
- The script on the path is `batch-lane.ts` repair: `outdirAbs = resolveOutdir(raw, repairsDir)`, then it joins `schema_facts` and `source_paths` by `unit_id` from `outdirAbs + '/manifest.yaml'`. After the move that file is always the assembly manifest.
- Consequence 1: a `batch-lane-fixtures.test.ts` case can prove the two manifests are distinct files and that `repair` builds a handoff. It cannot prove the prose step. The reviewing seat's read in criterion 3 is the only proof of it, and criterion 3 names only the fallback.
- Consequence 2: the criterion's own fixture (one unit id in both lanes) makes the extraction repair item take the assembly row's `schema_facts` and `source_paths`. The design lists this join as open for the plan, but `batch-lane.ts` is not an owned surface. If the plan needs a change there, the leaf cannot make it.
- Buildable form: add the resolution paragraph to criterion 3's read. Either add `batch-lane.ts` repair join to owned surfaces or state that the join stays as it is.

### LR3. `extraction-manifest-path`: two more recorders stage the extraction manifest at the project root

- Evidence: `workflow/scripts/run-unit-outcome-proof.ts` sets `manifestRel = EXTRACT_BASE + '/manifest.yaml'` with the comment "Extraction manifests keep output_dir implicit (the manifest dir)". `hooks/tests/fixtures/client-voice-spine/scripts/capture-website.ts` sets `EXTRACT_MANIFEST_REL = SITE_REL + '/manifest.yaml'`.
- Both are the same class as `run-extract-worker-reads-proof.ts` (`manifestRel = SITE_REL + '/manifest.yaml'`), which pick 5 names.
- Consequence: their next re-record captures a layout prep no longer writes, with the outcome store (`unit-outcomes.ts`, `join(manifestDir, 'unit-outcomes.json')`) in the project instead of the context dir.
- Buildable form: add both to the leaf's list, or record why they keep the old layout.

### LR4. `checker-command`: the manifest row has no template field, no batch field and no log field

- Evidence: `skills/dev-build-astro/subroutines/prep/compute-content-batch-assignments.md` Step 4.5 writes rows with `unit_id`, `unit_type`, `path`, `spec_path`, `context_paths`, `status`. Nothing else.
- The family shows only as a `context_paths` entry `[composition_maps_path]/templates/<family>.json`. Batch membership is in `_content-batch-assignments.yaml` `unit_ids`. The only per-unit log path on disk is `evidence.log_path` in `unit-outcomes.json` beside the manifest (`unit-outcomes.ts` `UnitEvidence`).
- The brief's What says the checker resolves composition and batch log "from the manifest row (custom by unit id, template by the row's template)". The design leaves the log source open. The two disagree.
- Consequence: built from the brief, the implementer must add row fields. Step 4.5 is prep prose this leaf does not own, and `extraction-manifest-path` edits the same file.
- Buildable form: name the composition source as the row's `context_paths` composition entry. Leave the log source open in both files, with the outcome store and the assignments file as the existing candidates.

### LR5. `checker-command`: ownership stops at the command line, but the flag values need the inputs block

- Evidence: `skills/dev-build-astro/subroutines/finalize/coverage.md` declares `manifest_path`, `output_path`, `offer_slug`, `team_data_path`. `check-extracted-entries.js` requires `--data`, `--writer`, `--writer-manifest`, `--composition`, `--component-map`, `--manifest`, `--log`.
- No blueprint finalize phase has an `inputs:` block (`development-data-extraction-finalize` in all five blueprints). Admission checks only the route's first entry, `finalize/completion-check`.
- Consequence: "every flag value from a declared subroutine input" cannot be met by editing the command line alone.
- Buildable form: owned surfaces say "`finalize/coverage.md` inputs block and command".

### LR6. `finding-producer`: the kind map mislabels two data findings, and one named kind does not exist

- Evidence: `skills/dev-build-astro/scripts/check-extracted-entries.js` `checkSecondaryUnit` reports `props-misfit` with target `content` and `meta.title`. Both are defects of the extracted data file.
- Buffalo keeps them on `dev-extract-batch` by passing `PRODUCER` into that function's `report`. Its `producerOf(rule)` handles the rest.
- `shown-not-in-Props` is not a kind on main or in Buffalo (grep, 0 matches). Buffalo decides it at the `checkBinding` call site: a `props-misfit` whose target is a shown prop the component lacks goes to `design-create-compositions`.
- Consequence: built from the brief's list ("props-misfit and props-unavailable → dev-build-astro"), a secondary page missing `content` is labeled `dev-build-astro`. `producer-defect-stop` then HALTs finalize as a component defect instead of using the data repair flow. Criterion 1 still passes, since it needs only one fixture per class.
- Buildable form: state the three `props-misfit` cases by artifact (secondary page data, shown prop absent from Props, other) and add a secondary-page case to the criterion.

### LR7. `variant-component-lookup` and `finding-producer`: a new finding kind has no producer

- Evidence: `variant-component-lookup` design leaves the finding kind for a missing variant file open (reuse `props-unavailable` or a new kind). `finding-producer` sends "every other kind" to `dev-extract-batch`.
- Consequence: with a new kind, a missing component file is blamed on the extraction worker. That is #750's defect.
- Buildable form: fix the kind as `props-unavailable` in `variant-component-lookup`.

### LR8. `composition-spine-rerecord` (held): "one head" conflicts with the local checkpoint, and the pre-launch check has no command

- Evidence: `hooks/tests/fixtures/composition-spine/scripts/capture.ts` writes `revision_hint` from `git rev-parse HEAD` per stage. `buildConsumer` refuses a dirty worktree, so stage 6 is committed before stage 10. The two metas name different revisions.
- Consequence 1: criterion 1 ("real runs on one head ... their meta naming the head revision") fails on a literal read, or invites a meta edit, which the hard limits forbid.
- Buildable form: stage-6 meta names a head holding the three leaves. Stage-10 meta names its child, which adds only the stage-6 recording.
- Evidence: the shown predicate takes a section and an entry (`section-contract.js` `shownFieldErrors(section, entry)`). Compositions alone cannot be "run through" it. The existing check is the live checker run on the stage-6 output in `hooks/tests/composition-spine.test.ts`.
- Consequence 2: the pre-launch step has no proof command. If it fails, the fix is a stage-2 re-record, which the leaf excludes and N1 does not grant.
- Buildable form: name that replay at the blocker head as the pre-launch check, and state that a failure returns to the operator.

### LR9. `shown-rule-one-definition`, criterion 3: a third replay runs the changed function live

- Evidence: the pre-page recording's `meta.replay.argv` runs `verify-composition-coverage.js`, which calls `validateRequiredSectionFields`, which reaches `shownFieldErrors`. `hooks/tests/internal-gate-function.test.ts` pins its exit code and marker. Criterion 3 lists only `writer-proof.test.ts` and `composition-spine.test.ts`.
- Consequence: if the verdict flips, the repair is a paid re-record that waits on N1, and `internal-gate-function-rerecord` is blocked by this leaf.
- Buildable form: add `internal-gate-function.test.ts` to criterion 3.

## Summary

1. LR9, LR7, LR3: one-line additions.
2. LR8: reword "one head" and name the pre-launch check for composition-spine.
3. LR4, LR5: `checker-command` names row fields that do not exist and owns too little of `coverage.md`.
4. LR6: `finding-producer`'s kind map sends secondary-page data defects to the component builder.
5. LR1, LR2: `extraction-manifest-path` proofs do not reach the two behaviors #753 asks for. LR1 leaves the offer `.spec` write unproven.
