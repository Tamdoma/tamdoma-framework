# relevance-point

## Question

Where and how is each placed photo judged against its page topic, and how does that judgment stay fresh?

### Carries

- Signposts: forks/signposts.md (A's picks).
- Opening map: issues/chart/ended-child-launches/slots/map-merged.md, section photo-sourcing-lane.

## Findings

Merged notes: slots/relevance-point-merged.md (A: slots/relevance-point-A.md, B: slots/relevance-point-B.md), rebuttal slots/relevance-point-rebuttal-B.md.

- (A,B) better-than-training, repo source 2026-11-08: placement lane has no topic rule (`photo-gate.md` Placement agent instructions); `photo-gate.ts` buildPhotosDoc checks schema, targets and bytes only; `keep` refreshes non-inline `_content_hashes` without viewing images (`test/photo-gate.test.ts`, B).
- (A,B) `capturePageSet` captures home, one page per kind, one deep page, 404. B free probe 2026-11-08 (bun -e, in-memory): `/`, `/laser/` kept, second service page `/filler/` dropped.
- (A,B) `verify-rendered-review.ts` mergeReviewFindings halts `PHOTO_REPAIR_REQUIRED` on a failed review's photo finding, ignores photo findings on a passing review. B free test run 2026-11-08: `bun test ./.claude/skills/test-audit-satellite-network/test/verify-rendered-review.test.ts -t 'mergeReviewFindings.*photo'`, 2 pass; limits: existing routing only.
- (A) `reviewFreshness` binds build record, dist tree and capture manifest. (B F1) This binds built output, not source bytes or markdown judged; a source swap without rebuild escapes. Resolved by per-verdict source hashes (Taken).
- (A) `site-dist.ts` loadPhotos copies the source as a hashed asset and halts `PHOTO_PLACEMENT_STALE` when a page body differs from `_content_hashes`.
- (A) Consumer bytes for the #576 pair are absent on this machine (checkout `Younger You Aesthetics` has no network workspace, 2026-11-08).

## Taken

A's pick under full autopilot (operator words "Full autopilot mode (signposts autopilot, too)", door pane t3k 2026-11-08), not operator words: **1a 2a 3a**.

1a. Rendered review judges every entry of the site's current `06-images/photos.json` from the entry's image bytes (`06-images/pages/<slug>/<file>`) and its page markdown plus sitemap row, independent of the sampled captures. Signposts: 2a (smallest change), 1a/5a (enforced at the review owner that already carries photo findings). Chosen for the smaller surface and a fresh second judgment, not for a measured accuracy advantage (B F2). Off-topic is a `photo` finding on a failed review and halts through the existing `PHOTO_REPAIR_REQUIRED`; its message names the re-place route (photo gate `--reply done --placements`, rebuild, rendered review). No new repair queue.
Rejected: 1b placement-time `photo-relevance.json` with gate, build and verify checks (more parts; placer grades itself); sampled captures only; placement prose only.
Standing dissent (B): 1b; review reruns re-judge each site's photos (recurring work).

2a. One rule definition, stated by the placement lane instructions (writer) and the rendered review (judge): treatment/service page photo shows that treatment, its equipment, setting or result, a generic wellness association fails, a setting photo passes only in an identified setting/location section; home page a credible spa/business setting, never presenting stock as the actual clinic or staff; location/landmark page the named place, identity supported by what is visible plus page/provenance context; a different treatment or an implied medical result the page does not claim fails; judged from bytes, alt text or prompt is never evidence. Rejected 2b literal procedure imagery.

3a. The site review record carries one photo verdict per current photos.json entry: page, file, placement, target, result, one-line visible subject, SHA-256 of the image bytes judged and SHA-256 of the page body judged. `verify-rendered-review.ts` refuses, with a named halt, a review whose verdicts do not cover exactly the current entries or whose hashes differ from the current source files (B F1), and a fail verdict without a failed review and matching photo finding. Coverage boundary: `photos.json` entries only; imagery authored inside a site-design package is excluded (B Q2). Catch rate is unproven: the real-size acceptable/unacceptable pair is cut (no consumer bytes on this machine, no paid run under 3a) and recorded under Off route as pending consumer validation (B F3).
Rejected 3b prompt-only.

Binding drawing: none (no visual choice).

Correction 2026-11-08 (A, after B final check slots/relevance-point-final-check-B.md F1, F2), replaces the verdict binding in 3a:
each verdict carries SHA-256 of the image bytes judged, SHA-256 of the full page markdown file judged (frontmatter included), SHA-256 of the page's canonical sitemap row, and the relevance rule version taken from the single rule definition. `verify-rendered-review.ts` recomputes all four from current inputs and also requires the judged image bytes to exist byte-identical in the current `07-build/dist/assets/` (the build copies each placed source there unchanged under its content hash, `site-dist.ts` copyHashedAsset), so a source swapped after the build is refused. Any mismatch is the same named halt. Page-text drift between source and dist without a rebuild stays with the existing build freshness owner (`site-dist.ts` loadPhotos `PHOTO_PLACEMENT_STALE` at the next build).

Correction 2026-11-08 (A, after B round 2 check slots/relevance-point-final-check-2-B.md F1, F2), replaces both earlier verdict bindings: the reviewer judges what ships. For each current photos.json entry it judges the built page (the dist HTML at the entry's url_path) and the dist asset that page references for that entry. Each verdict records entry index, page url_path, the asset href judged, the relevance rule version, result and visible subject. `verify-rendered-review.ts` refuses, with one named halt: verdicts not covering exactly the current entries; an asset href absent from that entry's built page HTML; asset bytes whose SHA-256 differs from the entry's current source file (the build copies the source unchanged, `site-dist.ts` copyHashedAsset), which also refuses a source swapped after build; a rule version other than the current one. Built page text and assets are bound by the existing review freshness over the dist tree, so no source markdown or sitemap hashes are recorded.

Scope clarification 2026-11-08 (A, from signpost 4a and the existing affected/peer split in `verify-rendered-review.ts`, where peers are exempt from the affected-only checks `requireMenuOpenEvidence` and `requireMeasuredJudged`): photo verdict coverage is required of affected sites' reviews only; peer reviews keep their existing freshness and pass checks, so a network's untouched peers are not forced to re-review. Fix forward: an affected site gets verdicts on its next rendered review.

Free observation 2026-11-08 (A, terminal t3k, repo cbc1a8d3ba, Bun 1.4.4, no credential): `bun -e` calling `copyHashedAsset(<scratch>/src.jpg, <scratch>/assets, "co2-laser", "probe", "jpg")` on 4096 random bytes → href `/assets/co2-laser.436155777c0cfbd5.jpg`, dist bytes identical to source (SHA-256 equal), href carries the first 16 hex of the source hash. Cleanup: scratch dir removed. Limits: proves the copy function only, not that every build lane routes placed photos through it.

Free observation 2026-11-08 (A, t3k, read-only): every frozen renderer from 1.2.0 (photo floor) to 1.16.0 calls `copyHashedAsset(filePath, ...)` for placed photos, and the bodies read in 1.2.0, 1.9.2 and 1.16.0 write the source bytes unchanged under `<base>.<sha256[0:16]>.<ext>`; `site-package-render.ts` reaches photos through `site-dist.ts` loadPhotos. Limits: static inspection; WebP srcset derivatives are separate files and are not the judged asset.
