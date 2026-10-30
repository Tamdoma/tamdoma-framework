# Slot B: disagreements

## B1. The freshness correction has a migration cost outside renderer upgrades

The merged cost statement is incomplete. Restoring package chrome hashing makes an existing package record stale whenever its recorded `chrome` is EMPTY_SHA256 and chrome.json now contains bytes. No file edit or renderer upgrade is needed. `staleBuildInputs` computes today's hashes and compares every slot without consulting `record.renderer_version`. Missing or empty chrome files still hash to EMPTY_SHA256, so this is not literally every existing package build.

This matters because those records stop passing freshness checks until rebuilt. It does not itself change dist or the renderer pin. Accept and state the one-time rebuild cost. Do not add a version-dependent hash exception or rewrite old records as fresh without building. Older package renderers already consume chrome for navigation, so tracking this input repairs an existing freshness omission as well as supporting the new 404 behavior. A rebuild recording the actual chrome hash removes the representation mismatch, including when the renderer stays pinned.

**Evidence:** primary code, inspected 2026-10-29, `.claude/skills/_shared/libraries/build-record.ts:74–77,98–100,174–178`; `dev-render-satellite/scripts/site-package-render.ts:412–418,577` under the same skills root. The existing `build-record.test.ts:127–141` demonstrates the analogous one-time missing-hash transition for chrome_plan. The expected effect of removing the package hash suppression follows directly from the comparison, rather than an executed implementation change.

## B2. “No test asserts … photo basenames” contradicts the inspected tests

Remove “or photo basenames” from that sentence. `site-dist-photos.test.ts` explicitly asserts source basenames and derivative names. These assertions must change with slug naming. Dist hash expectations are additional coverage, not their substitute.

**Evidence:** primary tests, inspected 2026-10-29, `.claude/skills/dev-render-satellite/test/site-dist-photos.test.ts:248–249` (`hero`, `drain`), `:271` (`wall`), `:385–405` (source and derivative basenames), `:426–429` (`small`).

## B3. Reusing the existing homepage title does not belong to the archetype-title fork

I disagree with C's reason for leaving the breadcrumb's hardcoded “Home.” The proposed change reads the homepage display title that already exists. It neither changes that title nor replans an existing network. `packageBreadcrumbs` already receives the route-title map and uses it for other breadcrumb entries. Use the same source for the root instead of retaining a separate fixed reader-facing label. No new copy generation or naming policy is required.

**Evidence:** primary code, inspected 2026-10-29, `.claude/skills/dev-render-satellite/scripts/site-package-render.ts:191–212`, particularly the hardcoded root at `:197` and existing route-title lookup at `:202`. The scope judgment is my inference from that existing data flow.

## B4. Do not add the licence collision repair to this version's leaf

The overwrite is a real independent defect. `fetch-font.ts` gives each family its own LICENSE, while `copyPackageFonts` flattens every licence path to its basename. Two distinct LICENSE files therefore target the same output path. However, removing renderer banners, consuming authored 404 copy, renaming photos and correcting share metadata neither creates nor depends on that collision.

Keep this repair outside the leaf and record it for separate work. “Required notices stay” should mean this change preserves notice delivery, not that it silently absorbs a pre-existing font-distribution repair. Do not claim that the current copier preserves every family's notice correctly. No new issue or implementation is created by this rebuttal.

**Evidence:** primary code, inspected 2026-10-29, `.claude/skills/design-satellite-homepage/scripts/fetch-font.ts:51–52,89,153,163–164`; `.claude/skills/dev-render-satellite/scripts/site-package-render.ts:481–487`. The collision follows from the two path constructions. Keeping independently deliverable work separate is my scope recommendation.
