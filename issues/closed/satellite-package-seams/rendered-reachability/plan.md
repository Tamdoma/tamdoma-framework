# Execution plan: rendered-reachability

## Context

`verify-network.ts` refuses `nav_routes` that omit section roots. Brief and design reject that as the wrong surface: what users and crawlers reach is the rendered HTML, not the menu selection. One pure evaluator in `link-payload-core.ts` turns same-site rendered anchors into route edges, walks them from home, and returns every indexable sitemap page (not `noindex`, not home, not the generated 404) it cannot reach. The save check (`checkPackagePagesRender`) and the audit (`check-reachability`) both run it; the markdown section-root check and its instruction lines are deleted.

## Read-first paths

- `.claude/skills/test-audit-satellite-network/scripts/link-payload-core.ts` — evaluator home; `evaluateClientLinkPlan` shows the module style (node-html-parser, pure, no I/O).
- `.claude/skills/test-audit-satellite-network/scripts/audit-core.ts` — `checkLinkPayload` ~1030 (adapter shape), `runNamedCheck` ~392, `perSiteCheckIds` ~1885, `SitemapDocument` ~183 (`page_kind`/`noindex`, no `not_found`), `CheckResultHalt` ~289, `parseBuildRecord`/`normalizeOrigin`.
- `.claude/skills/dev-render-satellite/scripts/site-package-render.ts` — `checkPackagePagesRender` ~757 (in-memory `htmlByRoute` incl. `/404`, `loaded.siteUrl = "https://<siteId>.check"`), `evaluateClientLinkPlan` call ~860.
- `.claude/skills/write-satellite-content/scripts/verify-network.ts` ~795–832 — `homeTargets` + omitted-section-root block (both deleted together).
- `.claude/skills/test-audit-satellite-network/test/run-fixtures.ts` — `makeSite`, `perSiteHandoff`, `runNamedCheck`, `captureCase`/`expectHalt`, `--only` filter.
- `.claude/skills/_shared/scripts/check-site-design.test.ts` — seed+package staging pattern for CLI tests.
- `.claude/workspaces/seo/satellite-network/test/run-fixture-network.ts` + `fixture-network/` — recorded audit replay; `sites/*/07-build/dist` nav coverage.
- `.claude/skills/dev-render-satellite/test/fixture-ctx.ts` — `canChrome`, `reconcileSiteContent`, `buildFixtureSites`.
- `.claude/workflow/scripts/capture-chain-evidence.ts` — bound inputs, live/replay plan.

## Needed interfaces

- `evaluateSiteReachability(input: { baseUrl: string; sitemap: { pages?: Array<{ slug: string; url_path?: string; page_kind?: string; kind?: string; pageKind?: string; noindex?: boolean }> }; htmlByRoute: ReadonlyMap<string, string> }): { unreached: string[] }` in `link-payload-core.ts`.
- `runNamedCheck('check-reachability', handoff)` → `CheckResult`, halts `CheckResultHalt('UNREACHED_PAGE', checkResult)` with `checkResult.id === 'check-reachability'` and `details` JSON `{ site_id, routes_checked, unreached }`.
- `checkPackagePagesRender` emits `SitePackageViolation('SITE_PACKAGE_REACHABILITY', route)` per unreached route.
- `check-site-design.ts` exit 1 prints `SITE_PACKAGE_REACHABILITY: <detail>` lines containing each route.

## Decisions

- D1 (brief+design, binding): `evaluateSiteReachability` in `link-payload-core.ts` per the interface above. Same-origin http(s) anchors resolved against `baseUrl + source route` are edges; pathnames normalize uniformly (`/` kept, terminal `index.html` and non-root trailing `/` removed, query/fragment ignored). BFS from `/` over every `htmlByRoute` key, noindex and `/404` routes included as intermediates. `unreached` = sitemap `url_path`s that are indexable (`noindex !== true`), not `/`, not the generated 404 (`page_kind`/`kind`/`pageKind === 'not_found'` or `url_path === '/404'`), and not in the reached set; sitemap order preserved. Links to non-sitemap routes count as edges; a sitemap page counts reached when its route is in the reached set (missing-HTML is `route_page_missing` in the link check, not reachability's job).
- D2: audit binding is a new named check `check-reachability` after `check-link-payload` in `runNamedCheck` and `perSiteCheckIds`; halt code `UNREACHED_PAGE` via `CheckResultHalt` (audit-core has no `NETWORK_BUILD_FAILED`; its codes are check-scoped — corrected from the earlier draft). Base = `normalizeOrigin(parseBuildRecord(siteRoot).site_url)`. New `scripts/check-reachability.ts` thin wrapper; SKILL.md checks-table row.
- D3: save-check binding is `evaluateSiteReachability({ baseUrl: loaded.siteUrl, sitemap: { pages: loaded.sitemapPages }, htmlByRoute })` in `checkPackagePagesRender` after the client-link loop; `loaded.siteUrl` already holds the check origin `https://<siteId>.check` (site-package-render.ts ~762) so no loader change is needed. One `SITE_PACKAGE_REACHABILITY` violation per route, matching the `SITE_PACKAGE_CLIENT_LINK` line shape.
- D4: delete `verify-network.ts` ~795–832 (`homeTargets` + the omitted-root block; `homeTargets` is that block's sole user); delete the `nav_routes` selection-contract bullet and the "verify additionally flags…" clause in `chrome-copy-instruction.md`; rewrite `site-design.md` line 57 to one sentence naming rendered reachability (`nav_routes` stays a menu-selection contract); check `write-satellite-content` skill prose for a mirrored bullet and delete it.
- D5: `run-fixtures.ts` gains `siteNav(routes)` emitting `<nav><ul><li><a href=…>` items; every generated dist builder (`siteFixturePages` consumers, `localQa` pages, `writeFabricatedHeldSite`/`At`, ad-hoc page writes in `run-fixtures.ts` and `dilutor-liveness.test.ts`) embeds it covering every sitemap route.
- D6: committed `fixture-network/sites/site-{1..4}/07-build/dist` pages are patched in place: append `<li><a href="<route>">` for every sitemap route not already href'd inside the first `<nav aria-label="Site">` of every `*.html` (404 included). Not a bound input; no evidence key moves.
- D7: `homepage-chain/seed/sites/site-1/04-content/pages/home.md` gains a markdown link list covering every indexable route absent from `nav_routes` (`/helpful-resources`, `iron-horse`, `poets-square`, both blog posts, `/awards-and-recognition`, plus `/contact` if unlinked). Bound input → U6 capture.
- D8: `fixture-ctx.ts` `canChrome` `nav_routes` = all sitemap `url_path`s except `/` and `not_found`; `reconcileSiteContent` appends a "Site pages" link list to `home.md` covering indexable routes so pooled-lane renders (nav ignores `nav_routes`) stay reachable.
- D9 (rejected per design): no any-inbound rule, no contact-only exemption, no sitemap-side edits to make fixtures pass.
- D10 (open in design, answered): audit canonical origin = `build-record.json` `site_url` via `parseBuildRecord` + `normalizeOrigin`; save-check severity = violation lines like `SITE_PACKAGE_CLIENT_LINK` (all violations collected, exit 1); deleted-block tests are rewritten to assert the omission is not refused (the `chrome_copy_invalid` parse variants stay untouched).

## Findings

1. `runPerSite` halts on the first `CheckResultHalt`; `check-reachability` must run before `check-link-payload`? No — `check-link-payload` first is fine because test pages keep the footer client link; reachability is the second check and still the halting one.
2. The audit emits no `NETWORK_BUILD_FAILED`; halt codes are check-scoped (`CLIENT_LINK_PAYLOAD_MISSING`, `DILUTOR_LIVENESS_FAILED`). `UNREACHED_PAGE` follows that family.
3. `expectHalt` returns a `CaseResult` — awaiting it inside `captureCase` without asserting swallows the failure. Criterion-2's fail side must catch the thrown `CheckResultHalt` and assert `checkResult.id === 'check-reachability'`, since nothing else can then fake the halt.
4. `framework:verify:cheap` covers `test:satellite-fixture-network` and typechecks only; `test:audit-satellite-network`, `test:homepage-design`, `test:satellite-content`, `test:render-sites` run under merge `framework:verify` (`framework:verify:core`/`rest-c`). The leaf's own criterion commands are listed per criterion below.
5. `test:homepage-design` enumerates files; `check-site-design-reachability.test.ts` is added to its list (done in the test commit). `check-site-design-content.test.ts` is unreferenced by any script — orphan, not this leaf's problem.
6. `fixture-network` dists link only nav roots: every leaf child (blog posts, service_city children, review children, contact on site-1) is unreachable today; seed site-1 `home.md` links only `/awards-and-recognition`.
7. Evidence binds `content.bodies` + `content.chrome_json`: editing `home.md` moves site-1's key only; `capture plan: live=[site-1] replay=[site-2, site-2-repair]` expected. Environment verified: lighthouse 12.8.2, chromium r1243, blepsis on PATH, `node_modules` installed.
8. Pooled renderers (<1.12.0) ignore `nav_routes` (nav = depth-0 + sectionRoots); package renders (1.12.0+) emit it verbatim. No template renders `{{{items}}}` in the committed packages, so children are unreachable unless nav or bodies link them.

## Implementation units

### Wave 1 (parallel, disjoint file sets)

**U1 — evaluator + audit wiring + audit fixtures.** Owns: `link-payload-core.ts`, `audit-core.ts`, `scripts/check-reachability.ts` (new), `test-audit-satellite-network/SKILL.md`, `test/run-fixtures.ts` (impl side only: `siteNav` + conformance), `test/dilutor-liveness.test.ts`. Implements D1, D2, D5. No prerequisite. Shared test resource: `run-fixtures.ts` dist fixtures (its own file, so internal).

**U3 — verify-network deletion + instruction.** Owns: `verify-network.ts`, `chrome-copy-instruction.md`, any write-satellite-content prose found mirroring the bullet. Implements D4's deletions. No prerequisite.

### Wave 2 (parallel)

**U2 — save-check wiring.** Owns: `site-package-render.ts`, `check-site-design.ts` (comment only), `design-satellite-homepage/subroutines/units/site-design.md`. Implements D3, D4's `site-design.md` sentence. Prerequisite: U1 — it imports `evaluateSiteReachability` (see Implementation notes).

**U4 — fixture conformance.** Owns: `fixture-network/sites/site-{1..4}/07-build/dist/**`, `fixture-network/homepage-chain/seed/sites/site-1/04-content/pages/home.md`, `fixture-ctx.ts` (`canChrome`, `reconcileSiteContent`). Implements D6–D8. Prerequisite: U1 (its proof is `test:satellite-fixture-network` + `test:homepage-design` green, which need the new checks live).

### Wave 3 (one unit)

**U5 — chain evidence capture.** Command `bun run chain-evidence:capture`; commits `audit-evidence/v*/site-1/*` + `manifest.json` separately. Prerequisite: U4 (seed bytes) and U1+U2 (capture's `execChainDesignCheck` runs the new save check).

## Tests (committed before product code; reds recorded at plan time)

- `check-site-design-reachability.test.ts` (new) — `bun test ./.claude/skills/_shared/scripts/check-site-design-reachability.test.ts`
- `run-fixtures.ts` reachability cases — `bun .claude/skills/test-audit-satellite-network/test/run-fixtures.ts --only reachability`
- `verify-network.test.ts` rewritten case — `bun test ./.claude/skills/write-satellite-content/test/verify-network.test.ts -t "nav_routes omission the home body does not link"`

## Done-criteria mapping

**C1 — save check exits 1 naming an unreached route; chrome footer link passes.** Observation: real CLI `check-site-design.ts <staged site-1>`; before: exit 0; after: exit 1 with `/helpful-resources` in output and exit 0 once `chrome.html` gains the footer link. Product failure caught: a package+content set whose rendered chrome and pages never link an indexable page saves cleanly. Command: `bun test ./.claude/skills/_shared/scripts/check-site-design-reachability.test.ts` (seconds; rerun when `site-package-render.ts`, `link-payload-core.ts`, or the seed/package fixtures change; the test strips body links itself so seed link edits cannot move it). Red recorded: `check-c1-unreached-route-1793268557840-325099.log` (Expected 1, Received 0 — the base's erroneous acceptance the criterion names). Conditions checked: severity is a violation not a halt (other violations still collected — same path as SITE_PACKAGE_CLIENT_LINK by construction, D3); `/`, thank-you and `/404` never named (asserted in the same test).

**C2 — audit reports unreached indexable page by route; passes once linked.** Observation: `runPerSite` on a real `makeSite` root with hand-controlled dist links; before: audit passes; after: `CheckResultHalt` code `UNREACHED_PAGE`, `checkResult.id === 'check-reachability'`, details naming `/page-3`; same site passes once home links it. Product failure caught: built dist with an orphan page ships a green audit. Command: `bun .claude/skills/test-audit-satellite-network/test/run-fixtures.ts --only "unlinked indexable"` (minutes in full suite; the `--only` form is seconds; rerun when `audit-core.ts`, `link-payload-core.ts`, or `run-fixtures.ts` changes). Red recorded in `check-c2-c3-audit-reachability-1793268729191-489044.log` (SyntaxError: export 'evaluateSiteReachability' not found — missing behavior).

**C3 — isolated pair reported; path spellings equivalent; other origin not an edge; noindex/404 walked not required.** Observation: `evaluateSiteReachability` on hand-written `htmlByRoute` maps (pure boundary, per standing-design) plus `runNamedCheck` on fabricated dists. Product failures caught: an any-inbound rule, a foreign-origin edge, or a required-set leak each silently ships unreachable pages. Command: `bun .claude/skills/test-audit-satellite-network/test/run-fixtures.ts --only reachability` (seconds-to-minutes). Reds recorded: missing-export run `check-c2-c3-audit-reachability-1793268729191-489044.log`; violation run `check-c3-violation-anyinbound-foreign-1793268724113-486302.log` — a temporary implementation with any-inbound + all-absolute-URLs-as-edges fails `page pair linked only to each other` (unreached: []) and `path spellings` (missed `/client-only`), proving both rejected variants. Conditions checked per decision: isolated-pair → dedicated case; `/contact` vs `/contact/` vs `?` vs `#` and relative `contact` → spellings case; client-origin same-path → `/client-only` in the spellings case; noindex/404 intermediates walked but not required → `walks noindex and 404 intermediates` case (404.html links the noindex page, the noindex page links the indexable one); home never required → `never requires` case.

**C4 — verify no longer refuses a nav_routes omission the home body does not link.** Observation: `runVerify` on a staged repo whose chrome `nav_routes` omits `/about` with no `/about` link in home.md; before: one `site-1/chrome` repair item `nav_routes:/about`; after: zero chrome repairs. Product failure caught: content verify still enforcing a deleted rule against rendered-only design space. Command: `bun test ./.claude/skills/write-satellite-content/test/verify-network.test.ts -t "nav_routes omission the home body does not link"` (seconds). Red recorded: `check-c4-nav-omission-allowed-1793268732466-489758.log` (chrome repair emitted, expected 0 got 1).

## Doc checklist

- `.claude/skills/test-audit-satellite-network/SKILL.md` — add `check-reachability` row to the checks table.
- `.claude/skills/write-satellite-content/subroutines/shared/chrome-copy-instruction.md` — delete nav_routes bullet + enforcement clause (D4).
- `.claude/skills/design-satellite-homepage/subroutines/units/site-design.md` — one sentence naming the rendered reachability rule (D4).
- `.claude/skills/write-satellite-content/SKILL.md` + subroutine prose — sweep for a mirrored `nav_routes` statement and delete if present (U3 checks).
- `docs/reference-index.md` — one line for `check-reachability`/`evaluateSiteReachability` (U1 checks the file's section format).
- `package.json` `test:homepage-design` — new test file appended (done in the test commit).

## Implementation notes

2026-10-29: check.repair adds the replacement sentence naming rendered reachability to `chrome-copy-instruction.md`, required by design.md's "writer and checker share one rule" paragraph; D4 listed the obsolete statements' deletion but omitted this replacement.

2026-10-29: Wave regrouped at implement — U2 imports `evaluateSiteReachability`, which U1 adds, so U2 cannot share a wave with U1 in detached worktrees; U2 moved to wave 2 with U4 (disjoint paths, no shared test resource; U2's test strips seed links itself so U4's `home.md` edit cannot move it). U4's proof suite reads U1's new check, so U4 cannot run before U1 lands. Refines the wave grouping only, not any decision.

## Risks

- R1 `chain-evidence:capture` runs live lighthouse + blepsis on localhost; a mid-run failure leaves partial evidence writes. Run once, Wave 3, after U4 is verified green; reruns are idempotent.
- R2 A `*.html` written under an audited dist without `siteNav` surfaces as `UNREACHED_PAGE` in `test:audit-satellite-network`; sweep rule in U1 covers every write site.
- R3 `check-reachability` halts `BuildRecordHalt`-derived codes when `build-record.json` lacks `site_url` — acceptable per design (built sites carry it; `writeRendererArtifacts` writes it for every generated site).

## Verification

- Per-criterion commands above, all green.
- `bun run chain-evidence:capture` → `live=[site-1]` only; `timeout --signal=KILL 75s bun .claude/workspaces/seo/satellite-network/test/run-fixture-network.ts` green with recorded audits passing `check-reachability`.
- `bun test --isolate ./.claude/skills/write-satellite-content/test/` green (deleted rule, T3).
- `akrogon check . --leaf rendered-reachability` — the leaf suite; `framework:verify:cheap` covers typechecks + `test:satellite-fixture-network`, so the criterion commands and `test:audit-satellite-network` / `test:homepage-design` / `test:satellite-content` runs above are the leaf's own evidence.
