# Review A: rendered-reachability

Base: `0d3236aebd` (AKROGON_BASE). Reviewed head: `a414ffe634` (empty citation commit on `edc93e52e6`).

## Verdict: nits

## Evidence

- `implementation/report.md` criterion proofs: `check c1-save-check-final: 0`, `check c2-c3-audit-final: 0`, `check c4-verify-network-final: 0`, `check final-audit-suite: 0` (294 pass), `check fixture-network-rebased: 0`, `check final-content-tests: 0` (470 pass), `check design-instructions-rerun: 0` (94 pass), `akrogon verify` green at `edc93e52e6` — head `a414ffe634` is an empty commit so the same tree is proven.
- Read the full product diff plus the committed criterion tests, fixture edits and evidence manifest (`versions.renderer` now 1.13.1, all three states recaptured 2026-10-29T11:17).

## Judgment against decisions and criteria

- D1 evaluator: edge extraction, normalization (`/` kept, terminal `index.html` and non-root trailing `/` removed, query/fragment ignored), BFS over every `htmlByRoute` key, and the required set (indexable, not `/`, not `not_found`/`/404`) all match the binding design correction verbatim. Relative `href` resolution against `baseUrl + route` matches `URL` semantics for the route spelling the codebase uses (`pageRoute`/`distRoute` never carry a trailing slash); the C3 spellings case exercises it at the real boundary.
- D2/D10 audit adapter: `check-reachability` after `check-link-payload` in `runNamedCheck` + `perSiteCheckIds`, base = `normalizeOrigin(parseBuildRecord(siteRoot).site_url)`, halt `UNREACHED_PAGE` via `CheckResultHalt` — matches the check-scoped code family. `SitemapDocument` (no `not_found` field) is the consumed shape; `page_kind`/`kind`/`pageKind` alternates mirror it.
- D3 save check: one `SITE_PACKAGE_REACHABILITY` violation per route after the client-link loop, `loaded.siteUrl` unchanged.
- D4: `homeTargets` + omitted-root block deleted with no dead helpers (`bodyLinks`, `targetPath`, `chromeRoots` all still used); both `chrome-copy-instruction.md` statements deleted; mirrored bullet in `repair-chrome.md` deleted; the rule sentence appears in `site-design.md`, `site-design-repair.md` and `site-design.ts` `SITE_PACKAGE_RULES` so the verbatim-parity test passes.
- C1: committed test stages real chain seed + package, strips body markdown links, asserts exit 1 naming `/helpful-resources` (not `/`, thank-you, `/404`), exit 0 with a chrome footer link — real CLI boundary, base red recorded.
- C2/C3: six committed cases — `runPerSite` halt with id + `/page-3` detail, isolated-pair `expectHalt`, noindex/404 intermediates, spellings/foreign-origin/isolated-pair/`never requires` evaluator cases.
- C4: rewritten case asserts zero chrome repairs for an unlinked omission — the deleted rule's exact scenario.
- Test quality: no mocks of the unit under test; the deleted rule's old expectation was rewritten with the brief's criterion 4 as cited source; `route_page_missing` staying link-check's job matches D1.
- Exclusions respected: no any-inbound rule, no contact special-casing, no renderer output changes.

## Docs check

`check-audit-satellite-network` SKILL.md checks-table row added; the deleted rule's only other statement (`repair-chrome.md`) deleted; remaining `nav_routes` prose (skill SKILL.md, prep.md, chrome-copy-instruction.md) describes the menu-selection contract only and stays true. Plan's `reference-index.md` checklist line was inapplicable — the index lists areas, not checks; no entry for any check exists. No `AREA.md` in the diff. No wrong claims found elsewhere.

## Nits

- N1 (`render-fixture-run.ts` ~1275): the photo-lane coverage re-run assumes the home page file is `${homeSlug}.md`; `reconcileSiteContent` resolves the kept filename via `kept.get("/")`. A fixture whose home file is named differently would throw in `readFileSync` instead of re-covering. Deferred: every shipped fixture home file matches the slug-derived name today (`u4-render-sites` green); promotion evidence = a fixture spec renaming home.md.
- N2 (`link-payload-core.ts`): `evaluateSiteReachability` marks a linked sitemap route reached even when `htmlByRoute` lacks its HTML — deliberate per D1 (`route_page_missing` is link-check's job), noted only because the criterion-3 ghost case pins the behavior.
- N3: `akrogon verify` receipt is at `edc93e52e6`; head `a414ffe634` is an empty commit so trees are identical — recorded for merge transparency, no action.

No Fixes.
