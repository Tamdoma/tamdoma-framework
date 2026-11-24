# image-source rebuttal, slot B

Read 2026-11-23. `FW/` = `.claude/skills/`, `T/` = `.claude/hooks/tests/`, `BUF/` = the Buffalo walk root, `C/` = Buffalo's compositions folder. Counts are my own, over Buffalo's records.

## D1 Family image: `by_page` only. O4 does not fit Buffalo's data

- The group that shares an image on Buffalo is the pest, not the template. `C/templates/service-location.json` hero: 29 members, 11 paths. Of 22 `by_page` slots (265 fills), 13 name one path (126 fills) and 9 name several (139 fills). O4 keeps `by_page` for more than half the fills and adds a second form inside the same entry.
- C's "breaks when `pages[]` changes" is a stop, not a break. A new member reports `missing` (`checkComposition`), and a stale key is a shape finding (`composition-validator.md`, images structure gate). A model then chooses.
- Under O4 a new member takes the family default with no gap. In `service-location` the most used hero is `hero-cockroaches` (17 of 29), so a new tick page would ship a cockroach hero. This is the fan-out that commit `89e0990946` removed.
- The seed's reason does not hold at HEAD. `BUF/.temp/seeds/final/M4.md:14` says the check treats any repeat as `shared_identity`. Reviewed fills are exempt since `88f0cf61ff`, and Buffalo's `check` printed `[]` with 28 reused slot and image pairs.

Consequence of O4: a third form, the consumer list in my X6, and a silent default where HEAD has a gap.

## D2 Service-area grid: keep its trade row

No Buffalo component consumes `service-area-grid`. `comp-section-local-area` consumes `body-prose`, and `comp-section-service-area-map` consumes `related-links` and `child-listing` (`BUF/.spec/workspaces/website/deliverables/design/components/buffalo-exterminators/_component-map.json`). The verifier compares component ids (`localBusinessCoverageHalt`).

Consequence of "any trade": the next components run on a Buffalo-like site halts `LOCAL_BUSINESS_COVERAGE_FAILED: comp-section-service-area-grid`, or builds a component no page binds. #838 asks for the gallery only.

## D3 `shared_identity`: A's "unchanged for pool picks" keeps dead code

- After O1, `assign` writes only `pool_revision: reviewed`. `checkComposition` adds a fill to the shared check only when the manifest entry is not reviewed. Nothing reaches that branch except a hand-seeded manifest (`T/image-slot-assignment.test.ts`, the tests at 363 and 853).
- Wired domain, probed on a scratch copy of the checker: Buffalo has 566 wired slots and 0 fills outside reviewed keys.
- What remains could fire only on a wired image that no composition slot declares. A script cannot call that repeat a defect (operator item 10).

Consequence of keeping: an unreachable gap code plus the halt `IMAGE_SLOT_SHARED_IDENTITY`, which already steered one session away from the wanted reuse (`BUF/.spec/workspaces/website/logs/development/dev-build-astro/2026-11-22-a68425c9-...md:33`). My R8 and K5 stand either way.

## D4 O2 evidence list: never empty on the approved site

Run on Buffalo's verified state:
- 37 of 83 non-logo map entries are unclaimed by path match: 25 generated, 5 services, 4 tv, 1 each for hero, stock and graphics.
- 52 of 181 sections sit on an image-eligible component with no image.
- The homepage's 4 fills are mockup-bundle paths, so the homepage skyline hero counts as unclaimed.
- The `-wide` and `-original` files are two crops of one photo (`BUF/.spec/shared/business/media/photo-notes.md`), so one of each pair is always unclaimed.

Consequence: about 89 lines on a site the operator approved. A reader either ignores the list, or fills slots to shrink it, which is the count proxy all three slots rejected.

## D5 Origin written by intake is a folder proxy

- `photo-intake-optimizer.ts` rebuilds every entry from file bytes on each run. Its one non-byte field, `kind: 'logo'`, comes from `logos` in the path. Intake can write origin only from a folder name.
- `generated/` is not a framework folder. No skill owns generation (Buffalo plan R50). On Buffalo `services/` holds stock crops the client chose and `stock/` holds one stock photo, so the folder does not say who made the photo.
- A model-written or operator-written origin cannot live in a file a script regenerates.
- Origin does not tell the composer what a photo shows, which is the input the fit choice needs.

Consequence: K1 stands. The record's home must be chosen first.

## D7 Trade list: own leaf

O1 needs a paid re-capture, an operator step under N5. The trade list needs none. In one leaf the unpaid fix waits on the paid one. There is no real dependency: a library with an unbound gallery works.

## Correction to my own note: `recordings/audit`

The merge adopts my claim that both recordings need paid re-capture. C is right that only `repair` must.

- `T/fixtures/image-slot-assignment/recordings/audit/inputs/compositions/assignment-manifest.json` already holds 2 pool-picked entries (`isa-pool-r1`).
- The replay test (`T/media-intake-spine.test.ts`, "stage 3a audit") runs `check` over those inputs. P2 changes `assign`, not `check`, so the test stays green.
- The audit recording needs re-capture only if the leaf drops `assignment_manifest_path` from repair units, which that test asserts. Its inputs still go stale in content, because HEAD could no longer write that manifest.
