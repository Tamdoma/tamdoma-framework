# implement pass — network-text-gates (slot A)

HEAD: f85c50a94b on branch network-text-gates, 20 commits over base 1a3c6108f2.

## Units

- U1 (worker-1, ca0245d027→25600518f0): collector `requiredSiteIds` + alt locator, `checkPackageCssContent`, `design-review-request.ts`, `network-text/gate.ts`, rules text.
- U2 (worker-2, 042178b70b→405236d6ea): gate seated in `renderSites` after `assertBodyBindings`; SKILL.md + runbook rows.
- U3 (worker-3, →a13c38c234): gate seated in `prepareRenderedReview` after `affectedSites`; halt doc.
- U4a (worker-4a, 3c29311e0e→1b010c57ad + fix 8d58c32ee9): `--network` on `gateNetworkText` with `workedSiteIds = writable modes`; `checkNetworkPackageSentences`/`packageSentences`/local request merge deleted.
- U4b (worker-4b, 0e4e4d373e→6754e6f62e): design-prep G7 — lazy gate memo drops dead `SITE_PACKAGE_*` reasons byte-equal; `designReasonsForSite` emits the site-relative entry file so live reasons can match.
- U5 (worker-5, 7ca6ebea66→f85c50a94b): homepage-chain seed de-duplicated (site-2 headings/nav/404/sitemap title, site-1 `/` label), weave body hashes rebased, audit evidence re-captured.

## Mismatches resolved by slot-A repair

- M1 gate required-set: worker added `writable` modes; corrected to D3/D10 `worked ∪ builtSiteIds` (e79eb1488e + commit inside 1b010c57ad chain).
- M2 test fixture returns: per-site `return_link`, packaged surface on all default sites, full sitemap parents (`page_kind`-keyed parent/depth), schema-valid page kinds (`about` not `info`), single home row in the ordering case.
- M3 `--network` scaffold: full required surface per site, schema-complete build records for the sub-floor pin, real chrome-vs-package pair in net-d.
- M4 reason formats: TEXT_REPEAT reasons carry the site-relative `entry.file` (site-9/05-design-system/site-design/chrome.html); CSS reasons carry `siteId/` prefix; planted fixture strings updated.
- M5 design-lane staging: directions rows for all 10 sites with spread arrangements; blocked assertion scoped to the carrier's handoffs; G7 repair drop verified end-to-end in `final-build` (7/7 green).

## Evidence (implementation/check-*.log)

- `check-final-build-*` 7/7 (build gate + design lane end-to-end)
- `check-final-suites-*` network-check 6/6, collector 34/34 (16+17+? per file), site-design, design-prep 57/57, skills:typecheck
- `check-final-prep-suite-*` full prep fixture file (incl. 4 text-gate cases)
- `check-u5-chain-*` fixture-network chain pass incl. gated render step
- `check-merge-gate-v2-*` `framework:verify:cheap` exit 0 (merge_covers: cheap)

No paid runs; no env/grant lines.
