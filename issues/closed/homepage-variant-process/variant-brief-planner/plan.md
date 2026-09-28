# Plan: variant-brief-planner

Direct synthesis (debate: no). Source: brief.md + design.md + live surface. No positions or rebuttals exist.

## Decisions

- D1: Criterion-1 grep runs whole-file over the 5 DNA-scope files (`prep/variant-planner.md`, `SKILL.md`, `kit/contracts.md`, `kit/quickref.md`, `finalize/variant-assembler.md`), owned-lines-only for the 6 one_of files, plus deletion proof for the 2 deleted files. `variant-builder.md:37,104`, `page-builder.md:37` and `whole-skill-homepage-variants.md` stay out: those lines belong to isolated-variant-workers. Review note: this reads the brief's "owned files" through the design's line-scoped ownership; design wins.
- D2: `kit/quickref.md` extends past design lines 5,61 to drop the `variant_styles` row (~27) and rewrite the fixed-trio distribution block (~47-52). Q3-A deletes the fixed trio; leaving it teaches the removed model. Review note: design line list read as minimum.
- D3: `scripts/verify-variant-plan.ts` mirrors `verify-token-contrast.ts` CLI shape (`--self-test` in-process, per-case expected status + error prefix, `[PASS]` line) but runs over committed fixture dirs, not generated `.temp` fixtures. Readable = exists, is file, reads without throw. Non-empty = `trim().length > 0`. Function-only = no heading, wording, or structure comparison. Accepts repo-relative paths with or without leading `/`; fixtures use bare form except `output_dir` (leading `/`).
- D4: Fixture layout `design-create-mockup/test/variant-plan-fixtures/<case>/`, each self-contained (`_variant-assignments.yaml`, `manifest.yaml`, `_batch-assignments.yaml`, `briefs/`, stub spec/tokens/content/ia/asset files). Pass: `explore-freely`, `with-direction`, `reskin-bound`, `shared-structure`. Fail (one dir per named error): `fail-count-2`, `fail-missing-brief`, `fail-empty-brief`, `fail-unit-missing-key`, `fail-dangling-spec`, `fail-undeclared-requirement`, `fail-missing-requirement`.
- D5: `generator/` fixture `output_dir` points inside the fixture dir (repo-absolute, leading `/`) with no variant HTMLs on disk, so the real generator emits all 3 units; manifest carries the full envelope; `objective.txt` is one line.
- D6: `at_most_one` = 0 or 1 present passes, 2 fails. Edits: `OneOfGroup` mode union in `hooks/types/contracts.ts`, `ALLOWED_ONE_OF_MODES` + `validateOneOfGroups` branch in `validation/validate-handoff-schema.ts`, new test `hooks/tests/validate-handoff-schema-at-most-one.test.ts` (both-keys rejected; none/one accepted).
- D7: Planner keeps the Steps 1-3 skeleton (handoff validation, token load, business type) plus `client_direction`-required, conflict HALT, and `reskin`-optional. Step 4 becomes per-job industry-frame research with sources plus a separate optional named-gap step. DNA steps and the variant-01 baseline are deleted. New steps: 3 briefs, assignments/manifest/batch schemas, asset copy + `.otf` HALT, reskin/reference rules, self-check with the two mandated examples. Validation section rewritten.
- D8: SKILL.md edits stay on owned lines only; line 159 (`units_per_agent_per_round: 8`) and the landing input entry are sibling-owned and untouched.
- D9: Blueprints get 4 touch points each (diagram count, purpose, input list + `client_direction`, output range). Phase triple and rest of Phase 4b/4e untouched.
- D10: `package.json` gains `test:variant-plan` and a `framework:verify:core` append. `context-loading-coverage.md` and `checksums.json` regenerate last, after the final hook-tree write; verify only touched-file hashes changed.
- D11: Implementers save `variant-plan.log`, copy passing plans, and keep handoffs under `.temp/homepage-variant-process/variant-brief-planner/`, naming all three paths plus exit codes in the completion report.

## Read-first

- `docs/reference-index.md`, `.claude/skills/AREA.md`, `.claude/hooks/AREA.md`, `.claude/workflow/AREA.md`
- `.claude/skills/design-create-mockup/SKILL.md`, `subroutines/prep/variant-planner.md`, `kit/contracts.md`, `kit/quickref.md`, `subroutines/finalize/variant-assembler.md`
- `.claude/skills/design-variant-batch/SKILL.md` (no `batch.reads`: check-batch-reads passes through)
- `.claude/skills/_shared/scripts/make-batch-handoffs.sh`, `check-batch-reads.ts`
- `.claude/hooks/types/contracts.ts`, `.claude/hooks/validation/validate-handoff-schema.ts`
- `.claude/workflow/orchestrator/halt.md:85-140` (MISSING_INPUT flow), `verify-token-contrast.ts` (checker pattern)
- `learnings/LESSONS.md` + history: stale-authoring-guidance, plan-named-fixture-sibling-file, bun-test-path-needs-dot-slash, checksums-after-post-generation-edits

## Interfaces (fixed literals)

- Briefs: `.spec/workspaces/[workspace]/context/design/[project]/unit-specs/variant-NN-brief.md`, free Markdown covering structure, type, colour, imagery, motion (what moves, why, driver, distinctness), fonts, avoids, hard requirements, industry frame, plus gap research when used.
- Manifest `[output_path]/manifest.yaml`: `blueprint` (repo-relative), `output_dir` (repo-absolute, leading `/`), `units[]` each with `unit_id: variant-NN`, `unit_type: variant`, `path: variant-NN-[slug].html` (relative to `output_dir`; only rebased key), repo-relative `spec_path`, `tokens_path`, `content_files`, `ia_path`, `asset_paths`, `reference_path` (null unless `reskin: true`).
- Assignments `_variant-assignments.yaml`: `meta.total_variants: 3`, `meta.business_type`, `client_direction`, `hard_requirements[]` (`id`, `text`), `industry_frame` (`summary`, `sources[]`), `research[]` (`finding`, `source`), `variants[]` (`id`, `slug`, `brief_path`, `path`, `section_ids[]` page order, `requirement_ids[]`).
- Batch `_batch-assignments.yaml`: `units_per_batch: 1`, 3 batches of one unit.
- `asset_paths`: copies under `[output_path]/assets/` (logo, client fonts); font paths stay under tokens `assets_root`; allowed `.css .js .mjs .json .svg .png .jpg .jpeg .webp .gif .ico .woff .woff2 .ttf`; client `.otf` ends `HALT: MISSING_INPUT` naming a `.woff2`/`.ttf` build, owner client.
- Handoff: `inputs.client_direction` string required (`"explore freely"` valid), `inputs.reskin` boolean optional; one_of mode literal `at_most_one` for `[reference_site_path, reference_url]`.
- Brief fonts: client families fixed from `primitive.typography.client_fonts.fonts`, plus licensed local files already in `asset_paths` and hosted kits with `access.status: granted`.
- Generator command (leaf name substituted): `bash .claude/skills/_shared/scripts/make-batch-handoffs.sh <fixture>/manifest.yaml <fixture>/_batch-assignments.yaml .temp/homepage-variant-process/variant-brief-planner/handoffs fixture__mockups 1 <fixture>/objective.txt .spec/testing/logs/homepage-variant-process mockups design-variant-batch`.

## Acceptance (brief C1-C21, condensed)

C1 owned-files grep clean + 2 files deleted. C2 `client_direction` required / `reskin` optional / MISSING_INPUT HALT. C3 conflicting requirements HALT naming both. C4 Step 4 per-job frame + sources, separate gap step, never gap-only. C5 assignments schema exact. C6 3 non-empty briefs covering all 9 parts + motion quad. C7 manifest envelope + batch shape exact. C8 assets copied, `asset_paths` lists copies, fonts rule. C9 checker function-only per its 6 duties. C10 every requirement id in every variant (ID check). C11 `test:variant-plan` wired into `framework:verify:core`. C12 4 pass fixtures incl. shared-structure. C13 7 fail fixtures with named errors. C14 self-check step with the 2 examples. C15 exact generator command exits 0, 3 one-unit handoffs, check-batch-reads passes each. C16 reference-without-reskin null / reskin-without-reference HALT. C17 `at_most_one` in 9 manifests + hook tests. C18 blueprints say 3 variants, no `7-10`/`variant-07`. C19 assembler reads new assignments, notes compare briefs / list research. C20 five verify commands exit 0. C21 `.temp` log + plans + handoffs named in report with exit codes.

## Scenario

Handoff without `client_direction` halts; operator answers "explore freely"; planner researches the industry frame with sources, writes 3 briefs with distinct section orders plus assignments/manifest/batch, copies assets; checker passes; the exact generator command emits 3 one-unit handoffs; check-batch-reads passes each.

## Checklist (ordered)

1. `hooks/types/contracts.ts:23` add `at_most_one` to `OneOfGroup` mode. (C17)
2. `hooks/validation/validate-handoff-schema.ts:111,673-680` allow + enforce `at_most_one` (0/1 pass, 2 fail). (C17)
3. `hooks/tests/validate-handoff-schema-at-most-one.test.ts` new: both-keys rejected, none/one accepted; run `bun test ./<file>`. (C17)
4. `design-create-mockup/SKILL.md` inputs add `client_direction` required, `variant_styles`→`reskin`, one_of→`at_most_one`; drop `design-dna` library + all `context_loading` refs; drop `research/industry-trends` target + row 218; rewrite `unique_inputs`, `parallel_notes`, DNA row 246, reference rule 253. Skip line 159 + landing entry. (C2,C16,C17,C1)
5. Delete `libraries/design-dna.md` + `subroutines/research/industry-trends.md` (same pass as 4, scans stay green). (C1)
6. `subroutines/prep/variant-planner.md` rewrite per D7 (keep landing input/block). (C2,C3,C4,C5,C6,C7,C8,C14,C16)
7. `kit/contracts.md` 5-19,21-29,59-67,91-96,151-158: brief-comparison notes, no trio/DNA, reskin-only reference, variant metadata without DNA, research-findings notes. (C1,C19)
8. `kit/quickref.md` per D2 (bindings, inputs, distribution, load rules). (C1)
9. `subroutines/finalize/variant-assembler.md` frontmatter one_of→`at_most_one`, Steps 1/4/5/7 read new assignments; notes compare briefs / list research + sources. Skip Steps 2,3,6. (C17,C19,C1)
10. One-line one_of→`at_most_one` in `page-assembler.md:31`, `variant-builder.md:60`, `page-builder.md:60`, `whole-skill-page-mockups.md:45`, `whole-skill-mockup-refine.md:39`, `page-planner.md:22`. (C17)
11. Blueprints `local-business-website.md:335,743,745-748,752`, `national-brand-website.md:329,754,756-759,765`, `ecommerce-website.md:328,737,739-742,746`: 3 variants + `client_direction` input. (C18)
12. `scripts/verify-variant-plan.ts` new per D3 + C9/C10 duties incl. `reference_path` null-or-readable. (C9,C10)
13. Fixtures per D4 + D5 (4 pass, 7 fail, generator with manifest/batch/objective). (C12,C13,C15)
14. `package.json` add `test:variant-plan` (`verify-variant-plan.ts --self-test` over fixtures) + `framework:verify:core` append. (C11)
15. Run `bun run test:variant-plan`; run the exact C15 generator command; run `check-batch-reads.ts design-variant-batch` on each handoff's items. (C12,C13,C15)
16. Run `bun run hooks:verify`, `skills:scan`, `contracts:verify`, `framework:verify`; regen coverage + checksums last; re-run `hooks:verify`. (C20,C1)
17. Criterion-1 grep over the D1 set returns nothing; confirm deletions. (C1)
18. Save `.temp/.../variant-plan.log`, copy passing plans to `.temp/.../plans/`, keep `.temp/.../handoffs/`; report names all three + exit codes. (C21)

## Affected docs

- Agent `design-create-mockup/SKILL.md`: manifest inputs, one_of mode, library/target catalog, dispatch rules.
- Agent `prep/variant-planner.md`: full brief-writing planner replacing DNA selection.
- Agent `kit/contracts.md`: notes schemas without DNA/trio/trends, reskin-only reference.
- Agent `kit/quickref.md`: inputs, distribution, and load rules without DNA.
- Agent `finalize/variant-assembler.md`: reads new assignments, compares briefs, lists research.
- Agent one_of-line files (6): mode literal only, no body change.
- Agent website blueprints (3): count 3 + `client_direction` input in Mockups phase.
- Human docs: none affected.

## Verification

- `grep -n "design-dna\|industry-trends\|variant_dna\|variant_style\|Fit Category\|unconventional\|Trends Applied" <D1 set>` → empty; `ls` confirms 2 deletions. (C1)
- `bun test ./.claude/hooks/tests/validate-handoff-schema-at-most-one.test.ts` exits 0. (C17)
- `bun run test:variant-plan` exits 0, prints 4 passes + 7 named failures + `[PASS]`. (C9-C13)
- Exact C15 generator command exits 0; 3 handoffs each one unit with `output_path` `<output_dir>/variant-NN-[slug].html`; `bun .../check-batch-reads.ts design-variant-batch <items>` exits 0 per handoff. (C15)
- `bun run test:variant-plan`, `hooks:verify`, `skills:scan`, `contracts:verify`, `framework:verify` all exit 0. (C20)
- `.temp/homepage-variant-process/variant-brief-planner/` holds `variant-plan.log`, `plans/`, `handoffs/`; report names them + exit codes. (C21)

## Open limitation

Structural difference and requirement coverage stay agent-judged (planner self-check + reviewer); the checker enforces IDs, counts, and readability only. Sibling-owned DNA references (`variant-builder` body, `whole-skill-homepage-variants.md`) remain until those leaves merge.

## Dependencies

None. Ordering-free: brief, manifest, and generator literals are fixed above.

## Credentials

None. Design names no variables; no env check performed.

## Implementation notes (2026-09-23)

- New hook test refines D6: `bun:test` only, run from repo root with `./` prefix, no real `.spec` writes (sandbox preload covers it).
- Fixture placement refines D4: everything under `design-create-mockup/test/variant-plan-fixtures/` (`refine-fixtures` precedent); `test/` trees are outside `skills:scan` shape checks.
