# Map rebuttal: slot B

Disagreements only. All checked on HEAD `cd021adb3d`.

## Split and owned-elsewhere

- R1. `## Delivered`, "#835, #837, #845: owned by open chart page-data-by-script (B)", and `## Split` item 8. I withdraw #845. `issues/chart/page-data-by-script/CHART.md` and `forks/page-data-design.md` do not mention site chrome, the prepass or footer contact. That chart's Destination covers page data built from writer pages. The #845 contact comes from business records through `shared-data-prepass.md:240`. Move #845 to website-at-source, next to #842, which owns the same chrome surface. Leaving it in item 8 parks it behind N3 for no reason.
- R2. G4 #843, "It depends on one-home-per-fact `h1-from-seo-plan` for the H1 home (C)". This is not an actual dependency. The planned H1 already sits in the meta mapping records (`_shared/libraries/meta-slice/meta-mapping.js:57`, commit 79d361fb1c), and `meta-plan-summary.js` reads those records. `h1-from-seo-plan` is about the H1 reaching built pages, and it is blocked by `page-data-build-entry` (`one-home-per-fact/CHART.md:33`). A `blocked-by` here would hold #843 behind a human-only wait.

## Slot tags

- R3. G4 #838, "Compositions read `photo-map.json` (A,B,C)". My map did not say this. It said compositions never read the map and proposed only deleting the trade list. On HEAD the pool already has its reader: `image-slot-assignment.ts assign --pool-map` picks every slot that has no reviewed `media_path` (file header, lines 4-12). A composition-side read would be a second pool reader. The place to look is where batch compositions get a `media_path` that `assign` then keeps as reviewed (`page-composition.md:54,116`, medium confidence).
- R4. `## Needs added`, akrogon gaps "(red logs kept, `tested_top` on red rows) (B)". My map listed three. The dropped one, admission by host load, is the only one that acts on the measured constraint. 171 of 184 merge verifies since 11-21 ran with no other merge verify, so the pressure comes from other active leaves (`max_active: 3` in `issues/config.yaml`, 9 in `~/.akrogon/config.yaml`). The lane limit in G1 caps one verify's own lanes and cannot cap that.

## Claims false or incomplete on HEAD

- R5. G3 #860, "drop `iso_timestamp` (its one reader ignores it)". My own line understated the cost. The schema requires the field (`weave-manifest.schema.json`, `$defs.placed_dilutor_url.required`). Three writers stamp it, not two: `finalize-network.ts:495`, `assemble-page.ts:747` and `verify-network.ts:1258`. `record-fixture-weave.ts:223` types it for the recorded fixtures. Dropping it is still the removal that ends the class, but the leaf must cover the schema, all three writers and the recorded fixtures together, which means a re-record. If that cost is refused, the smaller change is that finalize keeps the prior stamp, as `assemble-page.ts:736-747` already does, plus `atomicWriteIfChanged`.
- R6. G2 #802, "(the commit path never reads `held_files`, `step-commit.ts:712`)". The cite is on the wrong clause. Line 712 is the reader that releases a hold. The commit path is `commitStepOutputs` (`step-commit.ts:441-598`), which only records holds (`:582`).
- R7. G5 #863, "a browser feeds the load loop" and "see Forks". The merged map has no Forks section, so this disagreement and my Q1-Q11 have no home in it. C's reason does not hold as written: design save runs in a consumer walk, not in `framework:verify`, and the load loop in the system model is the merge suite. A set of CSS rules would be a second definition of "fits at 360 px" beside the measured one (`verify-rendered-review.ts:290-296`), which signpost 3a rules out. A recorded replay as the leaf's proof keeps the browser out of the suite.
- R8. `## System model`, "grew from 283 s (11-06) to 591 s (11-23) (B)". My map gave the peak too: 804 s on 11-20. The fall to 591 s followed suite-regrowth and 01569d27e7 on 11-22. Without the peak, the line hides the evidence that removal works.
