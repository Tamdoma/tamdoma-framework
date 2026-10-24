# Test-staged draw fixtures leak into sibling sites' seeded redraws

## Case

`update-cycle-seed` check review, 2026-10-24 (nit N1 companion): while proving `PLAN_UPDATE_INPUT_REFUSED`, the implement test staged `neighborhoods/chicago-illinois.json` and `qa-geo-scopes/chicago-illinois.json` for a moved site, then found the revert-and-rerun arm drifting site-1's sitemap (`default-about-0` → `default-about-3`) even though site-1 never drew from the Chicago pools.

## Evidence

`generate-sitemap.ts` `buildPages` reads the shared pool file unconditionally and consumes `drawWithoutReplacement(random, neighborhoods, Math.min(neighborhoods.length, count))` per page kind — a non-empty pool shifts every later pick's prng state for any site whose geography hashes to that file's geoKey, and the drift surfaced only inside the later `PLAN_DRIFT` comparison, far from the fixture write. The fix was reverting every staged pool byte before the rerun arm.

## Learning

Seeded draws read pool files by geography key regardless of which site drew them: a test that stages pool bytes for one site's arm must restore them before asserting on another site's redraw, or the second site legitimately drifts and the failure reads as a product bug. This also applies to slug-pools, neighborhoods and qa-geo-scopes files shared across cities.
