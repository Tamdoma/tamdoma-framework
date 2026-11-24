# Leaf review, slot B: page-data-by-script

Read as the implementer against main `154753429c` and the Buffalo repo, 2026-11-22. Defects only. S = `.claude/skills`.

## page-data-derivation

- L1. Ownership omits the script's existing test. `bun run test:extract-template-family` (`S/dev-build-astro/scripts/verify-extract-template-family-fixtures.ts`) compares output with golden files under `test/extract-template-family-fixtures/*/expected/`. The rewrite changes every golden, so the runner and goldens must be owned here.
- L2. "Extending or replacing `section-shape-contract.ts`" breaks consumers this leaf does not own if it replaces. Importers: `render-paragraph-coverage/scripts/lib/data-extractor.ts`, `generate-emdash-block-map.ts` (`--check` against the committed map), `verify-mockup-fidelity.js`, `.claude/hooks/scripts/scan-section-shape-alignment.ts`, and the tests `block-map.test.ts`, `adapters.test.ts`, `section-field-roles.test.ts`, `fidelity-role-source.test.ts`. The leaf must add a module and leave `SECTION_SHAPE_BY_ROLE` as is. `verify-mockup-fidelity.js` and `scan-section-shape-alignment.ts` are also missing from the switch leaf's criterion 6.
- L3. Criterion 5 names the page map as a source. `.page-map.json` is written at build end by `page-map-writer.cjs` (`page-assembly-finalize.md`), so it does not exist on a first build or in review check mode. `route` and `slug` are in the writer manifest `units[]` (`compute-content-batch-assignments.md`, Step 1). The meta lookup exists only when `meta_mapping_path` was given (`content-extraction.md`, pre-pass outputs), so the criterion needs the no-lookup case.
- L4. Criterion 6 cannot catch a first-walk misfit. In `.claude/workspaces/website/blueprints/local-business-website.md`, `write-review-copy` runs before `design-create-compositions`, so no composition exists at copy review. The check fires only in "Selected-page rewrite", and on a first walk the first catch is the build. The step that owns the fit is composition finalize (`candidate-binding.js` `checkBinding`, spine stage 5), and no leaf runs the check mode there. Criterion 6 also lacks the "no compositions yet" case, which must pass.
- L5. "Open for the plan: main's resolver is unmeasured" is wrong. Main has `S/_shared/scripts/family-membership.ts check --compositions --writer-manifest --secondary`. It needs the secondary unit list from the page-planner plan, so the snapshot in criterion 2 must hold that file.
- L6. Criterion 7 names spine stage numbers and calls stage 11 a recording. Stage 11 is a build, and stage 7 runs `check-extracted-entries.js` over stage 6. "The composition spine is untouched and passes" says the same without numbers.

## custom-and-status-page-data

- L7. Criterion 6 has no Buffalo data. Buffalo has no `website/src/offers/` and no `mediaSource` in its compositions. Offer membership also uses another resolver input (`family-membership.ts --landing-census --offer-slug`, no writer manifest). The leaf must own a framework fixture for both, or the criterion cannot be shown.
- L8. Criterion 1 states a count ("six"). The readiness proof is the family run, whose own limits say custom, legal and status pages were not run, so this leaf has no proof yet.

## section-reader-walk-port

- L9. `blocked-by: []` and `inputs: []` record nothing about N3. Criterion 1 asks for the Buffalo commit, but the reader is uncommitted (` M website/src/utils/section-content.ts`, last commit `8c3574e2f`).
- L10. Criteria 2 and 3 take data "from the snapshot". The snapshot holds writer pages and compositions, and script output has no repeat, so neither case can be rebuilt from it. This leaf must own agent-shaped Buffalo page data (the `_approved` Amherst file and the #821 pages) as a fixture.
- L11. The port changes no rendered page by itself. Buffalo pages call `normalizePage(pageData)` in the page file (`website/src/pages/index.astro`). That call is model-facing guidance (`kit/pattern-page-template.astro`), which the paid switch leaf owns. So #806 stays open until N2, and no criterion in either leaf says pages call `normalizePage`.

## page-data-build-switch

- L12. `grants: []` and `inputs: []` while criterion 1 needs N2. Criterion 1 also rests on a model run: stages 11 and 12 pass only if the recorded `dev-assemble-batch` output is right, and "once" gives no rule for a recording that fails coverage.
- L13. Five of six criteria are free work, and removal is blocked by this leaf, so every deletion waits on N2 and N3. That contradicts Taken's order (removal before the paid re-record) and signpost 5a. Taken's "free leaves replace stage 6 and leave stage 10 alone" also cannot be met: the spine asserts stage 6 output equals stage 10 input (`composition-spine.test.ts`, stage 6, `produced` and `consumed`). Correct Taken, or split the leaf: build entry, image folding and shape readers free, spine swap with guidance paid.
- L14. "This leaf keeps `_approved/` written" has no owner. The save sits in `finalize/coverage.md` inside the extraction path, which family pages no longer run. `build-seed.ts` and `route-pairing.ts` would read the new shape from the old path here and change path in the next leaf. `check-extracted-entries.js` also runs on derived data until removal and is not in criterion 6.
- L15. No leaf owns `phases/content-extraction.md` ("open for the plan"). Its `prep/shared-data-prepass` writes `src/data/shared/meta-lookup.json`, which the derivation reads, so the pre-pass must be kept and named.

## remove-agent-extraction

- L16. Criterion 6 lets the leaf end with the skill alive. Sites with no home: `S/_shared/scripts/gate-repairs.ts`, `S/test-verify/subroutines/verify/content-extraction-coverage.md`, `S/test-audit-technical-seo/SKILL.md`, `.claude/workflow/effort-pins/dev-extract-batch.md`, and `.claude/workflow/scripts/` `contracts-verify.ts`, `run-context-acceptance.ts`, `run-extract-worker-reads-proof.ts`, `run-unit-outcome-proof.ts`, `check-unit-outcome-proof.test.ts`. The proofs replay paid recordings, so the leaf must say delete or re-record (N2).

## Binding decisions with no home

- L17. Taken Q1 "hero and form labels have one home per prop: a composition literal or a writer ref, never both" appears in no criterion. Taken Q7 "a diff against Buffalo `_approved` is a report" has no leaf.
