# Brief: page-data-spine-rerecord

## What

Switch website walks to derived page data in one leaf: model-facing guidance moves to the typed-prop shape at the derived path (no `_approved/`) with pages reading through the kit reader's `normalizePage`; `phases/content-extraction.md` runs the derivation and extraction assigns no unit to a derived page; status units get their own member bucket; and the composition spine swaps to the derivation with stage 10 re-recorded once from a real `dev-assemble-batch` run under a `by: standing` grant inside `paid_budget`. Consumes page-data-derivation, custom-and-status-page-data and section-reader-walk-port. page-data-build-entry follows.

## Why

The spine asserts stage 6 output equals stage 10 input and stage 10's recording imports `_approved/` paths, so the guidance change and the swap land together and are recorded once. Guidance that reads typed props while real builds still run agent extraction would assemble pages over block data, so the extraction switch lands in the same leaf (leaves-review-2 B L3, C 1).

## Done-criteria

1. The composition spine runs the derivation script as its extraction stage and its check mode as its check stage, replays a stage 10 recording made from a real `dev-assemble-batch` run over that output, builds the fixture site from it and passes typed render coverage; the recorded `dev-extract-batch` stand-in and the `check-extracted-entries.js` stage are gone from it.
2. `kit/contracts.md`, `kit/pattern-page-template.astro`, `kit/README.md`, `dev-assemble-batch/SKILL.md`, `page-assembly.md`, `page-assembly-finalize.md` and the `design-create-compositions` files that name the block helpers describe the typed-prop shape, the derived path and the `normalizePage` read, and name no `_approved/` path. Component guidance says a collection component renders a text item as text and reads its role's item sub-fields.
3. `design-create-compositions/kit/contracts.md` rule 14 "Section shape declaration" names the new member-item roles, and the composition validator accepts them. `_shared/schemas/section-shape-contract.md` is deleted, so the vocabulary has one home.
4. `page-assembly-finalize.md` "Step 8: Emit Status Pages" names `homeHref` and treats `block` as optional.
5. `phases/content-extraction.md` runs the derivation for website pages and keeps `prep/shared-data-prepass`; `prep/compute-content-batch-assignments.md` assigns derived pages no unit, so no `dev-extract-batch` dispatch and no extraction outcome record exists for them; `finalize/coverage.md` "Step 4: Verify Content Coverage" does not run `check-extracted-entries.js` on derived pages; a website extraction phase with zero units advances (`advance-phase.ts` `checkManifestRule`).
6. `family-membership.ts check` returns status units (the route-to-kind module) in a `status` bucket checked for `UNIT_NO_ARTIFACT`, and keeps its `generated` skip for `/404`.
7. The remaining block-shape readers (`render-paragraph-coverage/scripts/lib/data-extractor.ts`, `verify-mockup-fidelity.js`, `verify-astro-architecture.js`, `scan-section-shape-alignment.ts`, `test-verify/scripts/check-writing-pages.ts`) accept derived page data in their own checks.
