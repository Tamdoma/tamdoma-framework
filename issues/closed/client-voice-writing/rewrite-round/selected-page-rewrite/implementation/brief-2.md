# Brief 2: prep rewrite mode, worker log and sync procedure (U2)

## 1. Goal

Teach write-content prep a rewrite mode that re-specs only selected units and stamps each spec with the prep run that wrote it. Close the prep `outputs_written` gap. Make write-batch log rewritten units with their sibling hero texts. Document the procedure that carries a markdown-only change through to JSON. This covers plan decisions D5, D6, D7 and D8, the D9 handoff-schema case, and implementation notes I1 and I3. The plan is at `/home/ivan/Work/infra/tamdoma/framework/issues/open/client-voice-writing/rewrite-round/selected-page-rewrite/plan.md`. The binding facts are copied below.

## 2. Acceptance criteria

1. write-content `SKILL.md` `inputs.optional` lists `rewrite_unit_ids` (type array of unit ids). The prep subroutines that read it declare it wherever their frontmatter declares inputs. `skills:scan`, `sections:scan`, `hooks:verify-libraries`, `hooks:parity` and `contracts:verify` stay green.
2. `prep/extract-unit-specs.md` (D5, D6, I1):
   - When `rewrite_unit_ids` is present, Steps 0-3 and 5 run for those units only and other specs are not written.
   - Step 6 (`internal-links.yaml`) and Step 8 (batch candidate and the 8.4 batch fields) are skipped. A re-specced unit keeps the `batch:` block from its existing spec.
   - An id with no existing spec or no IA page gives `HALT: REWRITE_UNIT_UNKNOWN` before any write.
   - Every spec, in every mode, gets the top-level `prep_run: <prep handoff id>` in the spec templates.
   - The Step 7 summary prints `prep_run` and the files written.
   - Do not change the text of Steps 2.6b and 2.6c, which are locked by the design.
3. `extract-unit-specs.md` frontmatter declares `outputs_written` for `[spec_output_path]/_batch-assignments.candidate.yaml`. Copy the key shape from `.claude/skills/arch-create-wireframe/subroutines/prep/compute-template-batches.md:20`.
4. `.claude/hooks/tests/validate-handoff-schema.test.ts` gets one new case: a write-content `prep` handoff whose `batch_assignments_path` names `<spec_output_path>/_batch-assignments.candidate.yaml`, a file that does not exist yet, is accepted.
   - Use the trailing-slash `spec_output_path` form live prep handoffs use. `fixtures/client-voice-spine/website/happy/` has one recorded.
   - `substituteTemplateSegments` copies the value verbatim, so `unit-specs//_batch...` can appear. Make sure the provenance comparison in `resolveInPhaseInputProvenance` (`validate-handoff-schema.ts:403-434`) matches it, fixing that normalization only if needed.
   - Fail-first: the case is red on base `d112fde3ade107402c0655d4e1670fa62ac36ae1`. Run it in a detached base worktree from `mktemp -d`, then remove that worktree. Record the red tail.
5. `prep/init-manifest.md` (D5):
   - When `rewrite_unit_ids` is present, it requires the existing manifest and leaves `units[]`, `batching` and `_batch-assignments.yaml` untouched.
   - It skips Step 4.5 and writes the top-level `rewrite: { unit_ids: [...], prep_run: <prep handoff id> }`, replacing an earlier mark. Top level matters because `requestIdFor` hashes only `blueprint`, `output_dir` and `units`, so a top-level key keeps sibling outcome records current.
   - It gives `HALT: REWRITE_SOURCES_CHANGED` when a selected spec's `inputs.voice.sources` differs from its manifest row's `source_paths`.
   - In this mode the handoff passes the published `_batch-assignments.yaml` as `batch_assignments_path`.
6. `.claude/skills/write-batch/SKILL.md` `## Work` (D7):
   - A unit that carries `sibling_heroes` is a rewrite. It uses create-mode reads, and its page repeats no sibling hero passage.
   - The log gets a `## Rewritten units` section listing, per unit, its `spec_path`, every path read for it, and each sibling's `unit_id` with its hero text verbatim.
   - `batch.reads` frontmatter is unchanged.
7. `.claude/workflow/orchestrator/parallel.md` gets a "Selected-page rewrite" subsection after the batch-script list (about :90-110). It gives the D8 order:
   1. Prep with `rewrite_unit_ids`.
   2. `batch-lane.ts rewrite <same args as create> --units <ids>` for write-batch, then slot dispatch, then `sync`.
   3. `batch-lane.ts rewrite` on the extraction manifest, with `--units` set to the extraction rows whose `spec_path` is a changed writer page, then dev-extract-batch dispatch, then `sync`.
   4. Rerun `data-extraction-finalize`.
   5. `approved-page-data.js save`, then build.

   It also states that plain `create` is not used on the extraction lane after finalize, because finalize rewrites page JSON and voids those records. It states that create still skips units with complete, current outcome records.
8. `.claude/skills/write-content/subroutines/targeted/apply-change.md` gets one line: a markdown-only change to an already extracted page reaches JSON through the parallel.md selected-page rewrite procedure, steps 3-5.

## 3. Read first

- Plan sections D5-D8, I1 and I3.
- `.claude/skills/write-content/subroutines/prep/extract-unit-specs.md`: frontmatter :1-52, Step 0 :97-115, spec template :285-377, Steps 5-8 :627-860.
- `.claude/skills/write-content/subroutines/prep/init-manifest.md`, the whole file.
- `.claude/skills/write-content/SKILL.md`: inputs at about :10-60, and the prep route.
- `.claude/skills/write-batch/SKILL.md` (Work :64-84).
- `.claude/hooks/validation/validate-handoff-schema.ts` (:290-375, :403-434), `.claude/hooks/infrastructure/subroutine-registry.ts:67-80,141-153`.
- `.claude/hooks/tests/validate-handoff-schema.test.ts`: find an existing `outputs_written` or in-phase provenance case and copy it.
- `.claude/workflow/orchestrator/parallel.md:85-115`.
- `/home/ivan/.claude/skills/implement-issue/ponytail.md`.

## 4. Change list and interfaces

Owned paths:
- `.claude/skills/write-content/SKILL.md` (inputs only)
- `prep/extract-unit-specs.md`
- `prep/init-manifest.md`
- `targeted/apply-change.md` (one line)
- `.claude/skills/write-batch/SKILL.md` (Work section)
- `.claude/workflow/orchestrator/parallel.md`
- `.claude/hooks/tests/validate-handoff-schema.test.ts` (one added case)
- `.claude/hooks/validation/validate-handoff-schema.ts`, only if criterion 4 needs a normalization fix

Lands first: nothing (wave 1). Shared test resource: none. Unit U1 runs in parallel and owns `batch-lane.ts`, `batch-size-fit.ts`, `extract-template-family.ts` and `batch-lane-rewrite.test.ts`.

Interfaces U1 delivers, which your docs must match:
- `batch-lane.ts rewrite <manifest> <batch-assignments> <handoff-dir> <id-prefix> <round> <objective-file> <log-dir> <phase> <skill> --units <id>[,<id>...]`
- A rewrite item is the create item plus `sibling_heroes: [{ unit_id, route, text }]`. The key is present only when manifest units carry `route`, and it is `[]` when the unit has no siblings.

## 5. Do-not

- Do not change the text of Steps 2.6b and 2.6c in `extract-unit-specs.md`, which the design locks.
- Do not change write-batch `batch.reads` or mode detection, because the reads must stay identical between create and rewrite (criterion 4 of the brief).
- Do not add a second JSON writer or an md-to-JSON path in dev-build-astro `apply-change`. Extraction stays the only JSON writer (D8).
- Do not touch U1's files.
- Do not edit `validate-spec-path.ts`, because no new assignments file exists.
- Return a mismatch with evidence instead of changing scope. The exception is a revised brief from A.

Reasons restated: locked text, identical reads, one JSON writer and U1's file ownership. The exception is a revised brief.

## 6. Steps

1. Add the criterion 4 test case. Run it red on base and record the tail.
2. Add `outputs_written` (criterion 3). Fix normalization only if needed, then get the test green.
3. Edit `extract-unit-specs.md` (criterion 2) and `init-manifest.md` (criterion 5).
4. Edit the write-content `SKILL.md` inputs and the subroutine input declarations (criterion 1).
5. Edit write-batch Work (criterion 6), `parallel.md` (criterion 7) and `apply-change.md` (criterion 8).
6. Run section 7.
7. Commit once, with message prefix `feat(write-content):`, no co-author, and a final trailer `Test-Change: .claude/hooks/tests/validate-handoff-schema.test.ts added a prep candidate in-phase provenance case; no existing expectation changed`.

Advisory size: 8 files, under 32 turns.

## 7. Commands

Install deps in your worktree first: `bun install --frozen-lockfile`.

Changed tests:
`bun test --isolate .claude/hooks/tests/validate-handoff-schema.test.ts .claude/hooks/tests/website-writer-context.test.ts .claude/hooks/tests/website-writer-voice.test.ts && bun run hooks:parity && bun run contracts:verify && bun run skills:scan && bun run sections:scan && bun run hooks:verify-libraries && bun run hooks:typecheck`

with `AKROGON_BASE=d112fde3ade107402c0655d4e1670fa62ac36ae1`.

## 8. Done-when and report

Every command in section 7 is green, the fail-first red tail is captured, and there is one commit with the trailer. Return the commit id and:

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
