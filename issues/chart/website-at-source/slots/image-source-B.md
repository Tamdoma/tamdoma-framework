# image-source blind notes, slot B

Read 2026-11-23. `FW/` = `.claude/skills/`, `T/` = `.claude/hooks/tests/`, `BUF/` = the Buffalo walk root, `C/` = `BUF/.spec/workspaces/website/deliverables/design/compositions/buffalo-exterminators/`, `LOG/` = `BUF/.spec/workspaces/website/logs/`. Tiers: `op` operator, `pr` practitioner (Buffalo record), `btt` better-than-training (HEAD read), `mk` model-knowledge.

The brief's "Sources of this fork" line names #840 to #846. I read #838 and #839, which the fork names.

## System view

- #838 maker: batch composition. The composer is told to skip media in batch and falls back to the base variant, so no image slot is declared.
- #838 late sensor: the operator's client review (item 6). The slot audit checks declared slots only, so a section with no slot is invisible to it.
- #839 maker at HEAD: none in code. The remaining makers are stale prose that bans photo reuse, and a composer rule that writes `by_page` only when writer pages name images.
- #839 late sensor: operator review (item 10), and `shared_identity` at the dev-build gate for pool picks.

## Q1 (#838)

### Pick

- P1. The composer chooses photos. The compositions planner writes the photo map path into every unit, so the batch worker may read it. Delete the "skipped in batch" clauses in `page-composition.md` (inputs table, Step 3, Step 5) and `template-composition.md` (variant default). The composer writes reviewed fills: `media_path` on custom pages, `by_page` on templates, with pool `output_path` values. This is the form Buffalo verified.
- P2. Delete the pool pick in `image-slot-assignment.ts assign` (see "Pool pick" below). `assign` then only records reviewed fills with their byte hash.
- P3. `missing-slots.md` repair: the model chooses from the same photo inputs and writes `media_path` or `by_page`. Delete "filled from the assignment manifest" and the template "write nothing" rule.
- P4. Four-trade list: delete the `Set` in `verify-local-business-coverage.ts` and its `has(industry)` condition. The contract table stays the one home of the trigger (1a). The client-gallery row applies to any industry. The service-area-grid row stays as it is.

Reason: the fix sits at the step that makes the defect, and the fragile part (a path-order pick, a skipped media read) is removed instead of guarded.

Cost: prose edits in four files, one planner unit field, a smaller `assign`, about ten rewritten or deleted tests, and two paid re-records (listed under "Pool pick").

### Rejected

- X1. Compositions read `photo-map.json` and the pool pick stays. Two choosers remain, and the script one wins on every slot the model leaves empty.
- X2. A script in the slot audit flags a generated image when a matching client photo exists (seed "Expected"). "Matching" has no named source (E6), and "generated" has no field. It would be a folder-name or keyword proxy.
- X3. A model-judged audit row for the same thing. It is a second judge of the composer's choice, and the Buffalo plan's version has no run record (E11).
- X4. Delete the trade condition for both table rows. Buffalo's verified library has no `comp-section-service-area-grid` (E8), so the verified state would halt.
- X5. A count gate such as "client photos assigned to zero pages" (`BUF/.temp/fixes15-neon.md:88`). It is a count proxy for fit.

### Evidence

- E1 `btt`. `FW/design-create-compositions/subroutines/build/page-composition.md:54,85,115-118`: "direct only; skipped in batch", "If no suitable photo exists, use base variant instead". `template-composition.md:123`: "in batch, media checks are skipped".
- E2 `btt`. `FW/design-compose-batch/SKILL.md:22-24,57`: `work.items` has no media field, and the worker may not read the business folder unless a field names it. Planner unit shape: `FW/design-create-compositions/subroutines/prep/page-planner.md:238-269`.
- E3 `pr`. `BUF/.temp/fixes15-fable.md:88`: before the walk the manifest had 4 slots, all on the homepage.
- E4 `pr`. Verified fix: plan `LOG/administration/admin-design-mini-blueprint/2026-11-21-dd2d7d81-...md:117` (objective b), composition log `LOG/design/design-create-compositions/2026-11-21-5d8fa6a5-...md:45-46`, `C/custom/services.json:35`, `C/custom/contact.json:34` (Q7 b, log `2026-11-22-55dd8461-...md:26-27`), `C/custom/about-us.json:171-188`, `C/templates/home.json:234,405`.
- E5 `pr`, own count. `C/assignment-manifest.json`: 283 slots, all `pool_revision: reviewed`, zero pool picks.
- E6 `btt`. `FW/_shared/scripts/photo-intake-optimizer.ts:36-45`: a map entry holds paths, hashes, size and `kind` (`photo` or `logo`). Nothing says what a photo shows. Buffalo's map has 93 entries, 54 under `generated/`.
- E7 `btt`. `FW/test-audit-design-impeccable/subroutines/phases/composition-slot-audit.md:71,79,103`: the audit runs `assign`, then reports only the gaps `check` prints.
- E8 `pr`. `BUF/.spec/workspaces/website/deliverables/design/components/buffalo-exterminators/_component-map.json:940-954` holds the gallery. A grep of all ids finds no service-area-grid.
- E9 `btt`. `FW/design-create-components/scripts/verify-local-business-coverage.ts:58,136-143`, `kit/contracts.md:118,125-126`.
- E10 `pr`. QA report `2026-11-22-dev-build-astro.md:37` (104 of 134 routes use client photos) and `:59-63` (the two client heroes are 660 px wide and look soft at 1440).
- E11 `pr`. The plan's model-judged audit (`...dd2d7d81...md:130`) has no log in the walk.
- E12 `btt`. `FW/design-create-compositions/subroutines/targeted/missing-slots.md`: image items "are filled from the assignment manifest, never from `suggestion` text".
- E13 `op`. `BUF/.temp/brief-fixes15.md:20` (item 6). `forks/seed-838.md` operator decision.

### Pitfalls

- R1. The composer has no record of what a photo shows. Two skills read `media/photos/README.md` "Best For" (`FW/design-create-components/subroutines/phases/whole-skill-default.md` Step 0.7, `FW/design-create-mockup/subroutines/prep/page-planner.md` Step 4.5). No step writes it and Buffalo has none. Buffalo used `media/photo-notes.md`, which no framework file names. Removed by: K1 decided at charting. Until then the composer opens the image files.
- R2. A small client photo lands in a wide hero (E10). Removed by: part of the option. The map's `width` and `height` reach the composer. No script threshold.
- R3. A generated image gets captioned as real. Removed by: K1 (the record carries where a photo came from).
- R4. Deleting the pool pick before the composer has photo inputs leaves every template slot `missing` with nothing to choose from. Removed by: P1 to P3 in one leaf.
- R5. The gallery becomes required, but its canonical feed `mediaSource.manifest_path` has no writer (`FW/design-create-components/libraries/canonical-sections/client-gallery.md:61` is the only mention). Buffalo fed it with `images[]` (`C/_composition-notes.md:51`). Removed by: K2.
- R6. Hand-written fixture `kit/fixtures/local-business-coverage/plb-cleaning-negative-industry` flips. Removed by: leaf done-criterion. No paid launch.

Done-criterion proofs, unpaid: `assign` then `check --data` over a copy of `C/` and `BUF/website/src/data` gives 283 reviewed slots and `[]`. The coverage verifier requires the gallery for a trade outside the old list. Paid, operator step (N5): one recorded batch composition with a pool shows reviewed fills.

### Questions the fork does not ask

- K1. Where is the one home for what a photo shows and where it came from: the README two skills name, or the `photo-notes.md` record Buffalo used?
- K2. Which gallery feed is canonical: `mediaSource` (no writer) or the verified `images[]`?
- K3. Should the service-area-grid row keep a trade trigger at all? Buffalo ships without the grid.
- K4. `assign` has one production caller, a model following audit prose (E7). A walk that skips the audit has no manifest. Who should own that run?

### Leaf

P1 to P3 in one leaf (`composer-picks-photos`). P4 in its own leaf (`gallery-any-trade`). Neither depends on a Q2 leaf.

## Pool pick: is it a script standing in for a model's choice?

Yes.

- The pick is `eligible.find` over entries in `source_path` order, claimed by slot name alone (`assignImageSlots`, `btt`). The map says nothing about content (E6). The first entry in Buffalo's map is `company/branded-car.webp`, so the first unfilled `image` slot would get the car on any page.
- On templates the pick is the binding. `checkComposition` treats the manifest entry as the fill, and `FW/dev-build-astro/scripts/extract-template-family.ts:505-527` wires it. No model looks at it. On custom pages a repair model copies it (E12).
- `shared_identity` exists to police the script's own picks. Reviewed fills are exempt.

Cost of keeping: every slot the composer leaves empty is filled by path order, and the audit then reports no gap, so the late sensor is the operator again.

Cost of removing:
- Code: the pick branch, `eligible` and `claimed` in `assign`. `shared_identity` becomes unreachable in the composition domain. I would delete it in both domains with `IMAGE_SLOT_SHARED_IDENTITY` (`FW/dev-build-astro/subroutines/phases/image-prop-wiring.md:165`). Medium confidence on the wired domain, see R8.
- Tests: `T/image-slot-assignment.test.ts` at 223, 305, 363, 384, 650, 692, 853. `T/media-intake-spine.test.ts` at 232, 267, 341, 687.
- Recorded fixtures made stale: `T/fixtures/image-slot-assignment/recordings/audit` and `/repair`. Both need a paid `claude -p` capture (`scripts/capture.ts`), an operator step under N5. `T/fixtures/composition-spine/recordings/page-planner` and `design-compose-batch/dispatch-1` go stale in content when the unit shape and composer text change.
- Verified state: none. Buffalo has zero pool picks (E5).

`empty_pool` stays. It has one right answer from the map.

## Q2 (#839)

### Pick

P5. No new form. A `by_page` entry that names one path for every member is the family image. Buffalo verified it and HEAD already accepts it.

Canonical parts:
- `template-composition.md:124`: drop the condition "When the writer pages name per-member images". The composer chooses each member's image and may name one path for all members.
- Delete the `FILENAME_CONFLICT` prose: `FW/dev-build-astro/subroutines/phases/media-asset-integration.md` Step 3B item 3, its table row and checkbox, `whole-skill-default.md` step 2B's rejection line, and `FW/_shared/schemas/media-manifest.md:329`.
- Reword `FW/dev-build-astro/subroutines/phases/content-extraction.md:208` ("no single photo can fan out to every entity"), which reads as a ban.

Cost: `by_page` repeats the path and alt per member (265 entries on Buffalo). A new family member reports `missing` until the composer adds it, which is the wanted review.

### Rejected

- X6. `shared_by_family` (seed "Expected"). It is not the verified fix. It adds a third image form with these consumers: `kit/contracts.md:86,361`, `composition-validator.md:157,166,181-182`, `compositionDecls`, `assignImageSlots`, `checkComposition`, `checkWired`, `extract-template-family.ts:554-574`, `composition-slot-audit.md:86-87`, `missing-slots.md`, both test files, and paid re-records of composition-spine and apply-change-routes.
- X7. A scalar `media_path` on a template section fills every member. This reverses "C3: no sample fan-out" (`checkComposition` comment, `extract-template-family.ts:506-508`, `T/media-intake-spine.test.ts:292`). A stale sample path would fill a whole family with no model naming it.
- X8. Keep `shared_identity` and add a family exemption. It guards a guard, and the pick it polices goes away under P2.

### Evidence

- E14 `op`. `BUF/.temp/brief-fixes15.md` item 10. Plan D6 (`...dd2d7d81...md:30`): "Each page gets its own reviewed fill, so the site needs no contract change."
- E15 `pr`. `C/templates/location.json:121-147` (four towns share `truck-at-house`). `C/templates/service-location-bed-bugs.json:129` (17 members, one path). Own count: 28 slot and image pairs fill more than one page, the largest 28 pages. `check` printed `[]` in both domains (`LOG/design/design-create-compositions/2026-11-22-55dd8461-...md:51-52`).
- E16 `btt`. Commits `88f0cf61ff` (2026-10-28, `by_page` reviewed fills) and `b73c23412c` (2026-11-21, family key by file stem). The second fixes the walk's 209 missing slots (`...5d8fa6a5...md:7,85`). Buffalo's local script differs from HEAD only in how it lists members (own `diff`).
- E17 `btt`. `FILENAME_CONFLICT` is prose only. No script holds the string.
- E18 `pr`. `LOG/development/dev-build-astro/2026-11-22-a68425c9-...md:33`: a session wrote that hero reuse "must avoid IMAGE_SLOT_SHARED_IDENTITY". Stale rules steer models away from the reuse the operator asked for.

### Pitfalls

- R7. A recording may read the edited dev-build prose. Low confidence that none does. Removed by: charting probe (grep the recordings' inputs for the three files).
- R8. A wiring bug gives every member one member's image. Today only `shared_identity` hints at it, and it is already blind on reviewed fills, which is all 283 on Buffalo. `checkWired` compares slot keys, never the wired `src` against the manifest identity. Removed by: charting probe K5.

### Questions the fork does not ask

- K5. Which check proves a wired member's `src` is its own manifest image? It has one right answer from `assignment-manifest.json` and `site-media-map.json`.

### Leaf

One small leaf (`family-image-prose`). It depends on no other leaf. Deleting `shared_identity` belongs to the Q1 leaf, because that code guards the pool pick.
