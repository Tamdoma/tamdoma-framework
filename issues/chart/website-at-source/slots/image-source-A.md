# image-source: slot A notes (written before reading B or C)

## Q1 client photos into page images (#838)

Makers found on HEAD:
- M1 design-create-compositions page-composition.md inputs table and Step 5: `media_path` is "direct; skipped in batch, keep `suggestion` text only". The normal path (batch) never shows the composer the photo pool, so no client photo is chosen.
- M2 `image-slot-assignment.ts assign`: every slot without a reviewed fill gets the first unclaimed pool entry in `source_path` order. Buffalo's pool (photo-map.json, 93 entries) holds `generated/` (54) beside `company/`, `services/`, `team/`, `tv/`; `generated/` sorts before `services/`, `team/`, `tv/`, so the script fills slots with generated scenes first. This is a script standing in for the model's choice of which photo fits a slot (standing design model-choice line): no named source makes sort order the right answer.
- M3 `verify-local-business-coverage.ts` `localBusinessIndustries` limits `comp-section-client-gallery` (and service-area-grid) to plumbing, hvac, electrical, roofing.
- Late sensor: operator item 6, then a manual composition round (Buffalo composition log 2026-11-21-5d8fa6a5 "Client photos (b)", "Heroes (a)").

Pick: the composer chooses every image. Batch compositions receive the pool inventory (photo-map entries with the intake README best-for notes, the same inventory `_shared/subroutines/media/resolve-assets.md` already builds) and write a reviewed `media_path` (custom) or `by_page` member fills (templates) per slot, with the choice and reason in the section `rationale`. Delete "skipped in batch". Delete the blind pool pick in `assign`: assign keeps recording reviewed fills with real byte hashes, and an unfilled slot stays a `missing` gap that routes back to the composer through the existing composition-slot-audit repair. Delete `localBusinessIndustries`, so every PLB/SAB site needs the client gallery and service-area grid.

"Prefer a client photo over a generated one when one fits" is the composer's choice; it needs to know a photo's origin. Origin is a fact recorded once at intake, never guessed from a folder name by a later step: photo-intake-optimizer writes an origin per entry from where the operator put the file (the intake README or folder the operator owns). I would ask this as its own question.

Reason: removes the script that decides fit (M2) and the step that hides the pool (M1), instead of adding a slot audit that guesses "a matching client photo exists" (the seed's expected check, which is a similarity judgment with no named source).

Cost: the batch composer's context grows by the pool inventory (93 rows on Buffalo, paths and best-for notes only); compositions must cover every slot, so a pool without a fitting photo leaves a base variant or a suggestion-only gap the operator sees. Recorded composition fixtures and `assign` tests that rely on pool picks change; `assign` callers (composition-slot-audit Step 0, image-prop-wiring recheck) keep their CLI.

Rejected: (b) keep the blind pick and add a slot audit that flags a generated image "when a matching client photo exists": a match is a model judgment; a script version is a keyword or folder match proxy. (c) Sort client folders first in the picker: still a script choosing fit, and it puts a mouse photo on the ants page.

Evidence: better-than-training. page-composition.md inputs table and "Step 5: Assign Images" 2026-11-23; image-slot-assignment.ts assign pool-pick block and header comment 2026-11-23; verify-local-business-coverage.ts `localBusinessIndustries` 2026-11-23; Buffalo photo-map.json entry counts by folder (read 2026-11-23); composition log 2026-11-21-5d8fa6a5 Deliverables (a) and (b). Operator: seed #838 decision.

Pitfalls: (1) a pool with no client photos makes the gallery requirement impossible; removed by the gallery rule applying when the pool holds client-origin photos (needs the origin fact). (2) The composer reuses one photo everywhere; per-page reuse across unrelated pages stays a `shared_identity` gap for pool picks, while reviewed fills are exempt by design, so the reviewer reads the rationale. (3) Removing the pick changes `check` gap counts in recorded fixtures; a charting probe lists which fixtures carry pool picks.

Leaf: `compositions-choose-photos` (M1, M2, M3). Depends on nothing in other forks.

## Q2 one approved image across a family (#839)

Pick: no new form. HEAD already supports it: a template `images[]` entry with `by_page` naming the same `media_path` for every member is a reviewed fill per member, claims no pool identity, and is exempt from `shared_identity` in both domains (assign by_page branch; checkWired `reviewedKeys`). Buffalo verified it (composition log: 265 `by_page` fills, "no `shared_identity`, so the D6 stop did not trigger"). Make it canonical by stating it in template-composition.md (the `by_page` line now limits it to "when the writer pages name per-member images"; it becomes the composer's way to give a family one image or each member its own) and delete the duplicate prose rule that contradicts the checker: dev-build-astro media-asset-integration.md Step 3B "Filename-conflict rejection" and whole-skill-default.md 2B (signpost 3a: the shared checker is the one rule).

Reason: the seed's `shared_by_family` form would be a second way to say what `by_page` says.

Cost: two prose deletions and one guidance line. A family of 28 members writes 28 `by_page` rows; that is generated data, not hand work.

Rejected: (b) a scalar reviewed `media_path` on a template section fans out to the family: reverses the deliberate "no sample fan-out" decision (89e0990946) that stops a sample image silently filling a family. (c) A `shared_by_family: true` flag: a second form with the same effect.

Evidence: better-than-training. image-slot-assignment.ts assign by_page branch and checkWired reviewedKeys 2026-11-23; template-composition.md `by_page` line 2026-11-23; media-asset-integration.md Step 3B 2026-11-23. Practitioner: Buffalo composition log Summary and walk plan R54.

Pitfalls: whether media-asset-integration still runs on the website path decides whether its halt ever fires; a charting grep of the local plan routing settles it.

Leaf: `family-image-by-page`, or folded into `compositions-choose-photos` since both edit template-composition.md; no dependency.
