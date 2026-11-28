# Leaf review: one-home-per-fact (2026-11-25) — Slot B

Checked against main `bc8ea67550`.

## `ISSUE-one-home-copies.md`

No disagreement.

## `h1-from-seo-plan`

### B1 — Website blueprints, build-entry subroutines, and `site_annotations` dispatch do not bind `meta_mapping_path`

- **Against:** `h1-from-seo-plan/brief.md` `## What`, `## Done-criteria` #2/#4; `design.md` `### 2026-11-25 correction`, `## Leaf architecture` (`Owned`, `Interfaces`).
- **Evidence:**
  - `.claude/workspaces/website/blueprints/{local-business-website,national-brand-website,ecommerce-website}.md`: `development-data-extraction-prep` binds `meta_mapping_path`, but `development-page-assembly-finalize` and `development-build-verify` do not.
  - `.claude/skills/dev-build-astro/subroutines/phases/post-build-gate.md`, `targeted/apply-change.md`, and `targeted/apply-site-annotations.md`: frontmatter `inputs:` does not declare `meta_mapping_path`.
  - `.claude/skills/dev-build-astro/subroutines/phases/build-verify.md` `inputs.variants`: requires `writer_content_path` for the three website blueprints, not `meta_mapping_path`.
  - `.claude/skills/_shared/scripts/batch-lane.ts` `repair` (`SITE_ANNOTATION_INPUT_KEYS`): forwards six producer inputs onto `site_annotations` units, not `meta_mapping_path`.
- **Consequence:** Once `derive-page-data.ts` drops its `src/data/shared/meta-lookup.json` default and halts on a `write-content` manifest with no `--meta-mapping` (criterion 4), every real website blueprint build at `development-page-assembly-finalize` / `development-build-verify` and every derived-target `apply-change` / `apply-site-annotations` round will halt or fail handoff validation.
- **Change:** Add the three website blueprints (`development-page-assembly-finalize`, `development-build-verify`), `batch-lane.ts` `repair` (`SITE_ANNOTATION_INPUT_KEYS`), and the frontmatter `inputs:` of `post-build-gate.md`, `apply-change.md`, `apply-site-annotations.md`, and `build-verify.md` (`variants` required for website blueprints) to `Owned`.

### B2 — False `meta-lookup.json` reader claims and an avoidable standalone script

- **Against:** `h1-from-seo-plan/brief.md` `## What`; `design.md` `### 2026-11-25 correction` bullet 3, `## Leaf architecture` (`Owned`, `Changed state and consumers`).
- **Evidence:**
  - `.claude/skills/test-verify/subroutines/verify/meta-content-coverage.md` (`Cross-reference`) never reads `meta-lookup.json`; it runs `meta-plan-summary.js --mapping <meta_mapping_path> --dist <dist_root>` directly on `meta-mapping.md`.
  - No file under `.claude/skills/dev-build-astro/{kit,libraries}/` imports `meta-lookup.json`.
  - `.claude/skills/dev-build-astro/subroutines/prep/compute-content-batch-assignments.md` (`Step 4.5`) lists `meta-lookup.json` in `context_paths` only for the offer lane (`offer_slug` bound), where `derive-page-data.ts` skips and `advertising-landing-page` binds no `meta_mapping_path`.
- **Consequence:** Adds a new standalone CLI script and an intermediate JSON write/read hop to preserve website-lane readers that do not exist, while leaving dead offer-lane `meta-lookup.json` instructions in `compute-content-batch-assignments.md`.
- **Change:** Do not add a new standalone script. Import `parseMetaMapping` directly inside `derive-page-data.ts` (writing `src/data/shared/meta-lookup.json` in-process if keeping the file under the `h1-home.md` Taken lock — or, simpler still under signpost 3a if the lock allows dropping the file, have `extract-template-family.ts` read `--meta-mapping` directly via `parseMetaMapping` and remove `meta-lookup.json` from the website lane). Remove the false `meta-content-coverage.md` and `.astro` reader claims from `design.md`, and clean up the dead offer-lane `meta-lookup.json` lines in `compute-content-batch-assignments.md` if no offer blueprint binds `meta_mapping_path`.

### B3 — Committed `--meta-lookup` test fixtures without `h1` sit outside `Owned`

- **Against:** `h1-from-seo-plan/brief.md` `## Done-criteria` #3; `design.md` `## Leaf architecture` (`Owned`, `Exclusions`).
- **Evidence:**
  - `.claude/skills/dev-build-astro/test/buffalo-snapshot/meta-lookup.json` (used by `buffalo-pages.test.ts` and `buffalo-snapshot.test.ts`), `.claude/skills/dev-build-astro/test/extract-template-family-fixtures/*/meta-lookup.json` (used by `verify-extract-template-family-fixtures.ts`), and `.claude/skills/dev-build-astro/test/offer-privacy/run-fixtures.ts` (`meta.json` passed with `--kind secondary --meta-lookup`) all hold `{title, description}` rows with no `h1`.
- **Consequence:** Halting when a lookup lacks a route's `h1` breaks all four committed test suites outside the leaf's declared `Owned` surface. Saying `Exclusions: Buffalo` also blurs the external client repo with the committed `buffalo-snapshot` framework fixture.
- **Change:** Add `dev-build-astro/test/buffalo-snapshot/meta-lookup.json`, `buffalo-pages.test.ts`, `buffalo-snapshot.test.ts`, `test/extract-template-family-fixtures/*/meta-lookup.json`, and `test/offer-privacy/run-fixtures.ts` to `Owned`, and scope the Buffalo exclusion to the client repo only.

### B4 — `deriveStatusPage` / `deriveSecondaryPage` behavior with and without writer `#` H1, plus closed `blocked-by`

- **Against:** `h1-from-seo-plan/design.md` `### 2026-11-25 correction` bullet 1, `## Leaf architecture` (`Changed state and consumers`); `state.draft.yaml`.
- **Evidence:**
  - `.claude/skills/dev-build-astro/scripts/lib/page-data/status.ts` `deriveStatusPage` halts `STATUS_FIELD_MISSING` if `first.units.find(u => u.kind === 'heading')` is `undefined`, and anchors link errors on `heading.line`.
  - `deriveSecondaryPage` emits `parseWriterSections` section text verbatim; `.claude/hooks/tests/page-data-build-entry.test.ts`'s `privacy-notice.md` fixture carries no `<!-- section: ... -->` markers, so `parseWriterSections` returns `sections: []`.
  - `state.draft.yaml` still lists `blocked-by: [page-data-build-entry]`, which is already closed (`issues/closed/page-data-by-script/page-data-build-entry`).
- **Consequence:** Merely replacing `heading.text` with `metaRow.h1` leaves `deriveStatusPage` halting `STATUS_FIELD_MISSING` once `specs-hold-no-copies` removes writer `#` H1 lines; `deriveSecondaryPage` must handle both replacing a legacy `#` line (now) and prepending `# <h1 from lookup>` (after `specs-hold-no-copies`) without duplicating or dropping the H1; and the existing `privacy-notice.md` fixture in `page-data-build-entry.test.ts` yields empty `content` until given section markers.
- **Change:** Specify in `design.md` that with a lookup, `deriveStatusPage` does not require a heading unit in `first.units` (anchoring link misfits on `first.markerLine`, never reporting a legacy H1 as `ORPHAN_CONTENT`), `deriveSecondaryPage` replaces a leading `# ` line or prepends `# <h1 from lookup>` when absent, and the build-entry secondary fixture carries section markers. Clear closed `page-data-build-entry` from `state.draft.yaml` if unblocked drafts use `blocked-by: []`.

## `specs-hold-no-copies`

### B5 — Dropping `primary_service` / `primary_location` removes IA display labels (not record copies), while `legal_source`, `privacy_context`, and `effective_date` are missed

- **Against:** `specs-hold-no-copies/brief.md` `## What`; `design.md` `### 2026-11-25 correction` bullet 1.
- **Evidence:**
  - `.claude/skills/write-content/subroutines/prep/extract-unit-specs.md` Step 2.6d & Step 3 (`# Page-specific (from IA)`) source `primary_service` and `primary_location` from IA editorial display labels. `write-content/kit/contracts.md` `### Forbidden Reads` forbids reading the IA deliverable and `## Render-Ready Field Contract` forbids deriving labels from `route` or `unit_id`. `write-content/libraries/writer-brief.md` § 4 (`Town pages`) and § 5 (`Served place`) rely on `inputs.primary_location` as the record backing "we do this work in `<place>`" (town pages have no office record). `write-review-copy/subroutines/lanes/website.md` `## Input` (`Facts:`) reads `inputs.primary_location` from the unit spec.
  - Conversely, `extract-unit-specs.md` Step 2.8 and `#### Ecommerce Purchase Facts Admission` (legal paragraph) copy `inputs.legal_source` (verbatim `<business_data_path>/legal/<unit_id>.md`), `inputs.privacy_context` (verbatim `<business_data_path>/legal/privacy-context.yaml`), and `inputs.effective_date` from `business_data_path` into legal specs — none of which the draft lists for removal.
- **Consequence:** Dropping `primary_service` and `primary_location` leaves service and town writers with no sanctioned way to obtain their IA display label and breaks `writer-brief.md` § 4–5 town-page grounding; leaving `legal_source`, `privacy_context`, and `effective_date` keeps verbatim business-record copies in legal specs, violating criterion 1.
- **Change:** Keep IA-derived display labels (`primary_service`, `primary_location`, and Step 2.6d labels) in unit specs. Add `legal_source`, `privacy_context`, and `effective_date` to the removed record-fact copies, and route `legal/<unit_id>.md` and `legal/privacy-context.yaml` through legal units' `source_paths`.

### B6 — Missed runtime contracts (`carrySpec`, `reconcile --add`, `create`/`rewrite`) and missed model-facing instructions

- **Against:** `specs-hold-no-copies/brief.md` `## What`, `## Done-criteria` #3; `design.md` `## Leaf architecture` (`Owned`).
- **Evidence:**
  - `.claude/skills/write-content/scripts/carry-wireframe-briefs.ts` `carrySpec`: calls `mapping(inputs.seo, 'inputs.seo', bad)` and writes `seo: { ...seo, h1 }`. Dropping only `h1` still halts `SPEC_INVALID` once `extract-unit-specs.md` stops writing `inputs.seo`.
  - `.claude/skills/_shared/scripts/batch-lane.ts`: `create` and `rewrite` (`batch-size-fit.ts` `batchItems`) only forward `manifest.units[]` fields verbatim and do not build `source_paths`. `reconcile --add` constructs `addedRows[].source_paths` exclusively from `s.spec.inputs.voice.sources` and `s.spec.inputs.voc.research_path`; `reconcile` receives only `--add <spec.yaml>` (no `--business-data` or `--meta-mapping`), so it has no input to derive core record paths or `meta-mapping.md`.
  - Model-facing inputs omitted from `Owned` that contradict the new contract:
    - `.claude/skills/write-content/libraries/writer-brief.md` § 5 ("A `source_paths` file backs only what it is... never a fact about this business") and § 7 ("the single H1 and the hero lines, per § 4").
    - `.claude/skills/write-batch/SKILL.md` `## Work` ("the unit's voice sources, then its customer-words research file, in order, and they are the only business-folder files you read").
    - `.claude/skills/write-content/subroutines/targeted/{missing-sections,violations,rendered-review}.md` (instruct reading only `path` and `spec_path`, omitting `source_paths`).
    - `.claude/skills/write-review-copy/subroutines/lanes/website.md` `## Input` (`Facts:` still lists `inputs.purchase_facts` from the unit spec).
- **Consequence:** `carry-wireframe-briefs.ts` halts on every spec; `reconcile --add` cannot meet criterion 3; and writers, repair workers, and reviewers run the paid re-record under conflicting instructions.
- **Change:** Update `carrySpec` to stop requiring and writing `inputs.seo` while keeping its `H1_MISSING` check on `rows`. Have `extract-unit-specs.md` write the unit's path pointers (e.g. `inputs.source_paths` or `inputs.record_paths` + `inputs.meta_mapping_path` — pointers, not copies) so both `init-manifest.md` and `batch-lane.ts reconcile --add` read one list; remove the inaccurate `create`/`rewrite` mention for `batch-lane.ts`. Add `writer-brief.md` §§ 5 & 7, `write-batch/SKILL.md` `## Work`, `write-content/subroutines/targeted/{missing-sections,violations,rendered-review}.md`, and `lanes/website.md` `## Input` to `Owned`.

### B7 — Capture driver crash and replay tests asserting removed spec keys / old `source_paths` sit outside `Owned`

- **Against:** `specs-hold-no-copies/design.md` `## Leaf architecture` (`Owned`).
- **Evidence:**
  - `.claude/hooks/tests/fixtures/client-voice-spine/scripts/capture-website.ts` (`rewrite` case): reads `sourceSpec.inputs.seo.title` directly from the unit spec YAML.
  - `.claude/hooks/tests/website-rewrite.test.ts` (`c5`): asserts saved business-record tokens (`Maple Street Run Lab`, `Saturday Walk-in Screening`) appear in `specRel(unit)` as well as `pageRel(unit)`.
  - `.claude/hooks/tests/website-writer-voice.test.ts` (`neutral`): asserts `unit.source_paths` equals `[VOC_RESEARCH]`.
  - `.claude/hooks/tests/client-voice-spine.test.ts` (stage 3 `website lane` & `no-voc-approved`): asserts `unit.source_paths` equals `[...voice.sources, WEB_VOC]` (or `voice.sources` alone) and tests `pretool-read` refusal on `WEB_UNDECLARED = '.spec/shared/business/business/info.md'`, which will now be a declared record path in `source_paths`.
  - `.claude/hooks/tests/website-writer-context.test.ts`: pins exact `init-manifest.md` `source_paths` template text.
- **Consequence:** `capture-website.ts --case rewrite` throws `TypeError` during recapture, and four committed test files fail outside `Owned`.
- **Change:** Add `capture-website.ts` (source the title from `meta-mapping.md` or the written page), `website-rewrite.test.ts`, `website-writer-voice.test.ts`, `website-writer-context.test.ts`, and the stage 3 `source_paths`/`WEB_UNDECLARED` assertions in `client-voice-spine.test.ts` (use an unlisted business file for the negative read-gate test) to `Owned`.

### B8 — Paid re-record omits `verify/website` (`capture-verify.ts`) and misstates the concurrency / clean-tree rule

- **Against:** `specs-hold-no-copies/brief.md` `## Done-criteria` #6; `design.md` `### 2026-11-25 correction` bullet 6 & standing-design paragraph; `readiness.yaml` `grants[0].operations`.
- **Evidence:**
  - `.claude/hooks/tests/client-voice-spine.test.ts` (`stage 6: verify` test `(e)`) fails unless `review/website`, `verify/website`, `website/refine`, and `website/repair` all carry `recorded_at >= website/happy`. `.claude/hooks/tests/fixtures/client-voice-spine/scripts/capture-verify.ts` (`place`) restores `website/happy` and `review/website/after` and runs `test-verify` (`check-writing-pages.ts`, modified by this leaf). Neither `brief.md` criterion 6 nor `readiness.yaml` `grants[0].operations` includes `capture-verify.ts` / `verify/website`.
  - `fixtures/client-voice-spine/website/README.md` (`Recapture`), `capture-review.ts` (`WEB_WS_RECORDING`), and `capture-verify.ts` (`place`) form a strict dependency chain: `website/happy` -> rebuild `inputs/refine/` & `inputs/repair/` from the new `happy` homepage -> `website/refine+repair` and `review/website` -> `verify/website`. They cannot run side by side with `happy`.
  - `.claude/workflow/scripts/lib/satellite-replay-consumer.ts` `createReplayConsumer` enforces `git status --porcelain === ''` (`DirtyWorktreeError`) for **every** capture driver (`capture-website.ts`, `capture-local.ts`, `capture-review.ts`, `capture-verify.ts`), not only ecommerce (`ecommerce/README.md`'s "always runs alone" refers to `SOLO_CASES` in `capture-website.ts` disallowing `+` chaining, same as `rewrite`, `spec-sections`, `unique-pages`), and each capture writes its recording back into the worktree on completion.
- **Consequence:** Following criterion 6 as written fails `client-voice-spine.test.ts` stage 6 `(e)` (stale `verify/website` and missing `capture-verify.ts` grant), runs `refine+repair` and `review/website` against stale `happy` outputs if launched side by side, and trips `DirtyWorktreeError` whenever a finished parallel capture dirties the worktree before another capture calls `createReplayConsumer`.
- **Change:** Add `capture-verify.ts` (`verify/website`) to `brief.md` criterion 6 and `readiness.yaml` `grants[0].operations`. Replace the "side by side except ecommerce" rule with committed dependency waves:
  1. **Wave 1** (independent cases, launched together only before any writes back, or serially with commits between runs): `website/happy`, `stop`, `neutral`, `no-voc`, `no-voc-approved`, `rewrite`, `spec-sections`, `unique-pages`, `local/local`, `local/sab`, and the `ecommerce` variants; commit Wave 1, then rebuild `inputs/refine/` and `inputs/repair/` from the new `happy` homepage and commit.
  2. **Wave 2** (after Wave 1 is committed): `website/refine+repair` and `capture-review.ts --case record --lanes website`; commit Wave 2.
  3. **Wave 3** (after Wave 2 is committed): `capture-verify.ts --case record`.
