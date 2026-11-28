# Design: composer-picks-photos

## Binding decisions, verbatim

### Signposts (forks/signposts.md), heading `## Taken`

A's picks under full autopilot (signposts: A), 2026-11-23: 1a, 2a, 3a, 4a, 5a, 6a, 7a, 8a, 9a.

Reason: the operator asked for removal over addition, systems first, and no flaky or redundant tests. Each pick removes a copy, a second checker or a growth path. 1a and 3a remove the duplicate truths behind #860, #861 and #835. 4a removes misfiring hook layers. 5a adds the missing outflow to the test stock: tests flow in with every leaf and nothing flows out, so suite time and load-driven reds grow. 6a refuses to stack a fix on a cause another repo just removed. 7a keeps every commitment visible without changing what a run buys. 9a works the constraint every other leaf pays first.

Gives up: per-leaf full-suite feedback, migration of live networks, renewal-off safety by default, and fast handoff of merge-timeout fixes before HEAD is measured.

Drops A would make: none.

### Seed decision #838 (forks/seed-838.md), heading `## Taken`

#### Operator decision (Ivan Juras, 2026-11-22)

- This fix was verified on Buffalo Exterminators during the client-review mini-blueprint and becomes canonical in the framework, so the next site does not ship the same defect.
- Fix it at the step that makes the defect, so it is caught before the final browser review.

seed decision from Tamdoma/tamdoma-framework#838, taken at import on 2026-11-23, not asked, decided by ivanjuras

### Image source for compositions, A's pick under full autopilot, 2026-11-23 (forks/image-source.md), heading `## Taken`

A's pick under full autopilot, 2026-11-23: 1a, 2a. Recommendations named by signposts 1a (one home per fact), 3a (one executable contract), 5a (tests only as proofs), the standing model-choice line and the operator's "remove before adding".

1a. The composer chooses every image. The compositions page planner writes the photo map path, and the photo notes path when the file exists, on every unit; `design-compose-batch` reads them; the "skipped in batch" clauses in `page-composition.md` and `template-composition.md` are deleted; the composer writes reviewed `media_path` (custom) or `by_page` (template) from map `output_path` values, uses map `width`/`height` so small photos stay out of wide heroes, and can open the image files. `image-slot-assignment.ts assign` keeps only reviewed fills with byte hashes: the pool-pick branch, `eligible` and `claimed` are deleted; `sharedIdentityGaps`, the `shared_identity` gap code in both domains and `IMAGE_SLOT_SHARED_IDENTITY` (image-prop-wiring) are deleted with their tests and the `slot-recheck-shared-identity` fixture, since they police only the deleted pick. `missing-slots.md` repair chooses from the same photo inputs; "filled from the assignment manifest" and the template "write nothing" rule are deleted. What a photo shows and where it came from has one home: `media/photos/README.md`, the file the components and mockup steps already read, kept by the operator at intake; no script derives origin from folder names. One leaf `composer-picks-photos`.
Gallery: the four-trade `Set` in `verify-local-business-coverage.ts` and the contract table's trade trigger are deleted for `comp-section-client-gallery` only, so every PLB/SAB site with a SERVICE page gets the gallery; the service-area-grid row is unchanged. The gallery's canonical feed is `images[]`, as Buffalo verified: `mediaSource` is deleted from `client-gallery.md`, the compositions contract, `verify-canonical-section-coherence-fixtures.js` and the `client-gallery` `allows_absent_when` text in `section-shape-contract.ts`, which reads "absent when the pool holds no client photo". One leaf `gallery-any-trade`, unpaid, no dependency.
Cut at handoff (N5 denied): the paid re-capture of `.claude/hooks/tests/fixtures/image-slot-assignment/recordings/repair` (its inputs carry a pool pick); it stays as a `by: standing` re-record recorded in the leaf's Open questions for the operator.

2a. No new form. A template `images[]` entry whose `by_page` names one path for every member is the family image; Buffalo's data shares by pest, not by template, so a family default would hand a new member the most common image with no gap. `template-composition.md` drops the condition "when the writer pages name per-member images". The `FILENAME_CONFLICT` prose is deleted (`media-asset-integration.md` Step 3B item 3, its table row and checkbox, `whole-skill-default.md` 2B, `_shared/schemas/media-manifest.md` ban line), and `content-extraction.md` "no single photo can fan out to every entity" is reworded to the C3 rule it means. One leaf `family-image-prose`, no dependency.

Rejected: `shared_by_family` (C: a second form inside the same entry, silent default for a new member, reverses 89e0990946 in effect); scalar `media_path` fan-out; a script flagging "generated image while a matching client photo exists" (keyword or folder proxy); `check --evidence` unused-pool list (never empty on the approved site, invites filling slots to shrink a count, B D4); intake-derived `origin` (folder-name proxy, regenerated each run, B D5); deleting the service-area-grid trigger (halts Buffalo's verified library, all slots agreed after rebuttal).
Not taken: a check that each wired `src` equals its own manifest image via `site-media-map.json` (B K5, C D3). One right answer, but no observed defect in this chart's seeds; recorded as a question for page-data-by-script (#835, image wiring).
Standing dissent (C): `by_page`-only repeats one path per member and needs a member added by hand when `pages[]` grows. Kept as dissent: the new member's `missing` gap is the wanted review.

Correction 2026-11-23 (A, after slots/image-source-final-check-B.md and -C.md; consumer additions, no further check):
- 1a photo inputs: "can open the image files" is struck; the batch worker reads only `work.items` paths in two turns (`design-compose-batch/SKILL.md`, `pretool-read.ts` business-path guard). The composer's content source is the photo notes file named on the unit plus the map's paths and sizes. Repair units get the same two paths from the slot audit (`composition-slot-audit.md` "A mapped `missing_slots` finding carries", which already resolves `pool_map_path`), and `design-compose-batch` `batch.reads.create` and `batch.reads.repair` list them, with `batch-size-fit.test.ts` `WORKER_UNITS` updated.
- 1a proofs: `media-intake-spine.test.ts` Stage 3b and its `fixtures/image-slot-assignment/pack` move to reviewed fills (synthetic, unpaid); `dev-build-astro/kit/contracts.md` recheck text loses `shared_identity`.
- Gallery trigger is per row: the gallery row reads no `industry` and applies to every PLB/SAB site with a SERVICE page; the service-area-grid row keeps the four trades. Changed together: `verify-local-business-coverage.ts` (per-row evaluation, the shared `has(industry)` precondition removed, no `industry` read for the gallery row), `kit/contracts.md` table, `gap-analysis.md` Step 3.7 early exit, the `industry` input text in `design-create-components/SKILL.md`, and `write-content/subroutines/prep/extract-unit-specs.md` Step 2.6c so the writer emits `client-gallery` framing for every PLB/SAB site.
- `mediaSource` removal also covers `composition-validator.md` path-safety scan and `CANONICAL_MEDIA_MANIFEST_EMPTY`, `composition-slot-audit.md` path-safety finding, `_shared/schemas/section-shape-contract.md`, and the `canonical-section-coherence` fixtures `media-empty-negative`, the three `unsafe-manifest-*` and `positive-local-business`.

Correction 2026-11-23 (A, after the leaf review): the `template-composition.md` `by_page` line ("may name one path for every member") moves from 2a's leaf to 1a's `composer-picks-photos`, which already rewrites that line and supplies the photo input batch templates need; `family-image-prose` keeps the four prose deletions (B F1).

Exclusions: The gallery trigger and `mediaSource` removal belong to gallery-any-trade. 2a belongs to family-image-prose. The wired-`src` check (B K5) is not taken.

### Standing design

/home/ivan/.akrogon/releases/14774a0ecf72de2e2b12c6bb0ae94e25f7b1098d/skills/chart-issues/assets/standing-design.md

Interpretation for this leaf: The choice of which photo fits a slot is the composer's (model-choice line); the record is the composition's reviewed fill and rationale. `assign` and `check` keep only one-right-answer work (byte hashes, missing fills). The deleted pick was a script standing in for a model choice. Proofs are own tests on synthetic packs; no paid launch. What stays unproven: that a batch composer given a pool writes fitting reviewed fills with a rationale; that needs a paid recorded run, cut at handoff while N5 is denied. (B,C)

## Leaf architecture

- Owned surfaces: `design-create-compositions/subroutines/prep/page-planner.md` (unit fields), `subroutines/build/page-composition.md` (inputs table, Step 3, Step 5), `subroutines/build/template-composition.md` (variant default), `subroutines/targeted/missing-slots.md`; `design-compose-batch/SKILL.md` `batch.reads`; `_shared/scripts/image-slot-assignment.ts` (`assignImageSlots`, `checkComposition`, `checkWired`, `sharedIdentityGaps`); `dev-build-astro/scripts/lib/composition/image-prop-wiring.js` and `image-prop-wiring.md` (`IMAGE_SLOT_SHARED_IDENTITY`); `dev-build-astro/kit/contracts.md` recheck text; `test-audit-design-impeccable/subroutines/phases/composition-slot-audit.md` repair unit fields.
- The batch worker reads only `work.items` paths in two turns, and `pretool-read.ts` guards business-folder reads (B, C final checks); the worker cannot open image files, so its content source is the photo notes file plus map paths and sizes.
- Tests and fixtures to update: `.claude/hooks/tests/image-slot-assignment.test.ts` pool-pick cases, `media-intake-spine.test.ts` Stage 3b with `fixtures/image-slot-assignment/pack` moved to reviewed fills, `batch-size-fit.test.ts` `WORKER_UNITS`, the `slot-recheck-shared-identity` fixture.
- `recordings/audit` replays `check` only and stays green; `recordings/repair` inputs carry a pool pick and go stale in content. Its paid re-capture is cut at handoff (N5 denied) and recorded for the operator.
- `empty_pool` stays (one right answer from the map).
- The photo map is `.spec/shared/business/media/web/photo-map.json` (`photo-intake-optimizer.ts` `PHOTO_MAP_REL`); `pretool-read.ts` blocks a subagent read of a business file no live window declares (`business-read-undeclared`). Open for the plan: how the unit declares both paths so the guard admits the read (B C3).
- Open for the plan: who runs `assign` when a walk skips the slot audit (B K4).
