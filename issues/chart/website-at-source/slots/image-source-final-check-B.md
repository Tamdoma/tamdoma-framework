# image-source final-shape check, slot B

Read 2026-11-23. `FW/` = `.claude/skills/`, `T/` = `.claude/hooks/tests/`, `C/` = Buffalo's compositions folder. Six defects. The 2a lines hold.

## X1 (1a) "can open the image files" contradicts the batch worker contract

`FW/design-compose-batch/SKILL.md` body: "Do not read any file other than the paths named in `work.items`", "use exactly two turns", and turn 1 reads the `batch.reads` keys. The worker learns the candidate photos only by reading the map in turn 1.

Consequence: the worker cannot open images. Its only content source is the README, and Buffalo has none (its record is `media/photo-notes.md`). The leaf must add a turn, list image paths on the unit, or drop the line.

## X2 (1a) Repair units do not come from the page planner

- Read keys are declared in `FW/design-compose-batch/SKILL.md` frontmatter `batch.reads` (`create`, `repair`) and pinned in `T/batch-size-fit.test.ts` `WORKER_UNITS`.
- `missing_slots` repair units are built by the slot audit (`FW/test-audit-design-impeccable/subroutines/phases/composition-slot-audit.md`, Inputs table and "A mapped `missing_slots` finding carries"), which attaches `assignment_manifest_path`.

Consequence: "repair chooses from the same photo inputs" has no photo path on the unit. The audit must attach it (it already resolves `pool_map_path`), and `batch.reads.repair` must list it.

## X3 (gallery) The writer-side trade trigger is not named

`FW/write-content/subroutines/prep/extract-unit-specs.md` Step 2.6c emits `client-gallery` framing only for the four trades, under one precondition shared with the grid. Buffalo's gallery binds `content_source: client-gallery` (`C/custom/about-us.json`, section order 4).

Consequence: other trades get a required component with no writer section to bind, so the gallery stays unmounted. Prose copies of the list also remain (`FW/design-create-components/SKILL.md` `industry` input, `subroutines/analysis/gap-analysis.md`).

## X4 (gallery) "Trade trigger deleted" for one row needs a stated value

`rowIsSatisfied` applies `triggerContains(row.industryTrigger, industry)` to every row. An empty cell returns false. `industry` is an optional input (`FW/design-create-components/SKILL.md`), and the function calls `.toLowerCase()` on it.

Consequence: read literally, the gallery is never required. On a site with no `industry` the verifier throws. The leaf must state the any-trade value and that the gallery row does not read `industry`.

## X5 (gallery feed) `mediaSource` consumers not named

- `FW/design-create-compositions/subroutines/finalize/composition-validator.md`: the path-safety scan and the `CANONICAL_MEDIA_MANIFEST_EMPTY` gate.
- `FW/test-audit-design-impeccable/subroutines/phases/composition-slot-audit.md`: the path-safety finding.
- `FW/_shared/schemas/section-shape-contract.md`.
- Five fixtures in `FW/design-create-compositions/kit/fixtures/canonical-section-coherence/`: `media-empty-negative`, three `unsafe-manifest-*`, `positive-local-business`.

Consequence: prose keeps a halt and a scan for a deleted field, and the fixtures fail or test nothing.

## X6 (`shared_identity`) One consumer not named

`FW/dev-build-astro/kit/contracts.md` describes the recheck and the code. The other named consumers are complete.

## Checked, no defect

- `section-shape-contract.ts` `client-gallery` already lists `images[].slot` and `images[].media_path`, so only its `allows_absent_when` text changes.
- `dev-build-astro/test/offer-scoping/run-fixtures.ts` matches `mediaSource` only as a variable name.
- Intake ignores a README in the photos folder (`photo-intake-optimizer.ts` header).
- The `assign` deletions and the `repair` recording line match HEAD.
