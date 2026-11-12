---
unit: U3
leaf: network-text-gates
commit: none
status: mismatch
---

# Worker 3 report — U3: review-prep gate in prepareRenderedReview + doc

## Mismatch (evidence)

The gate is seated exactly per §4/D2 and the four new `text-gate prep` cases pass, but five pre-existing cases fail `HALT: NETWORK_TEXT_INPUT: input-failure site-1 site-1/03-ia/sitemap.json: unparseable`. Root cause is in locked surfaces, not product code:

- `writeReviewNetwork`/`sitemapFixture` (run-fixtures.ts:646, :2205 — locked) write non-home sitemap rows with `parent_url_path: null`. `sitemap.schema.json` (allOf home-clause) requires non-home rows to carry a non-null parent, and `validateSitemap` additionally requires a resolvable parent and url_path-consistent depth. Verified: `validateSitemap` throws `SCHEMA_VALIDATION_FAILED` at `/pages/1` on the exact row the fixture writes for `/about`; `/posts/a`, `/posts/b` would also fail as orphan parents; the 'captures / when another home-kind page precedes it' case carries two `home` rows (homeCount=2).
- The locked collector (`network-text/index.ts:739-744`) calls `loadSitemap` and emits `unparseable` for any worked/live site — intended D3 behavior, and the same correctness the new `NETWORK_TEXT_INPUT` case proves.
- The planner's red run (check-review-prep-1794413551967: 3 fail / 249 pass, "every pre-existing case stays green on the changed fixtures") is unreachable with the gate present: those 249 cases run prep without the collector ever reading their sitemaps. Once prep seats the gate per the brief, any case whose fixture sitemap has non-home rows halts `NETWORK_TEXT_INPUT` before the tested behavior. The `6bf01b9a8f` commit claim "writeReviewNetwork sitemaps now schema-complete" is false for non-home pages.
- Resolution needs either the locked test file (parent_url_path/depth/kind for non-home rows — sitemapFixture or the page-row mappers) or a collector change; neither surface is owned by U3. Any product-code change that would pass these cases would weaken the gate's sitemap input check that the new NETWORK_TEXT_INPUT case requires.

Failing cases (all `NETWORK_TEXT_INPUT site-1 sitemap.json: unparseable`): rendered-review prep captures page set and writes manifests plus handoffs; captures / when another home-kind page precedes it; halts naming site and path when sitemap page is missing from dist; writes no DONE log on halt and no log without a handoff; clears an earlier DONE log when a rerun halts.

Changed files and reasons:
- .claude/skills/test-audit-satellite-network/scripts/prepare-rendered-review.ts: gate seated after affectedSites and before planned/allSites/kindsBySite (D2, brief §4 verbatim with repo double-quote style); gateNetworkText called with artifactRoot=networkRoot, workedSiteIds=siteIds, rendererUpgrade=readRendererUpgrade(networkRoot); design requests written only when no input failures; PrepHalt NETWORK_TEXT_INPUT else NETWORK_TEXT_REPEAT with gateReport detail. New local helper readRendererUpgrade reads 00-network/renderer-upgrade.json (absent → undefined) and validates the {to_version, site_ids} shape mirroring check-site-design.ts:234-263, halting RENDERER_UPGRADE_INVALID on malformed files.
- .claude/skills/test-audit-satellite-network/subroutines/phases/rendered-review-prep.md: halt list gains NETWORK_TEXT_REPEAT and NETWORK_TEXT_INPUT with one-line meanings (§4).
- Left uncommitted: §7 is red, so no commit was made; the diff sits in the worktree for the fix-or-rebrief path.

Tests run:
- akrogon run-check --name u3-prep -- bun .claude/skills/test-audit-satellite-network/test/run-fixtures.ts → exit 1: all 4 new text-gate prep cases PASS, 5 pre-existing cases FAIL on the fixture sitemap issue above (check u3-prep: 1 /home/ivan/Work/infra/tamdoma/framework/issues/open/network-distinct-values/network-text-gates/implementation/check-u3-prep-1794414884824-1469624.log)

Known limitations:
- readRendererUpgrade reads the pinned file even when the gate would not need it; matches check-site-design's read shape.
- RENDERER_UPGRADE_INVALID halt code is not in the subroutine halt list; it mirrors the check-site-design code for the same malformed-file input rather than being a gate code.

Unverified criteria:
- "All 249 pre-existing cases stay green": 5 fail for the fixture reason above; the other 244 pass.
