# Execution Plan — grouped-site-nav

Leaf root: `issues/open/nav-hierarchy/grouped-site-nav/`
Inputs read: `brief.md`, `design.md`, `docs/reference-index.md`, `learnings/LESSONS.md`, `issues/chart/nav-hierarchy/forks/nav-groups.md`, every live surface named in `## Grounding Anchors`.

## Inherited Intent Snapshot

- Requested change: `{{{nav_links}}}` emits the writer's `chrome.nav_routes` selection grouped by sitemap `parent_url_path` as renderer-owned `<details class="site-nav-group">` disclosures (summary = parent label; panel = parent link then child links; Escape closes and refocuses the summary; focus leaving the nav closes it; one group open at a time; a sanctioned script carries the behaviour only when a group exists). `{{{nav}}}` shows the same tree as plain nested lists. The desktop header measure counts top-level items only and drops nested lists; a new `nav-groups` capture opens each group at desktop width and reports panel overflow and hidden links. Design and writer instructions name groups. One new frozen renderer version.
- Outcome sought (criteria 1–9): grouped emit at the frozen new version on homepage-chain site-1; home never groups; nearest selected non-home top-level ancestor, one level deep, `nav_routes` order; flat selection renders identical lists to 1.13.5; headless-browser group behaviours with no package script; top-level-only header measure (9 routes → 5 items, `inline` at 1024, no `both` from a closed group); open-panel capture fails overflow/hidden-link and passes fit; save check accepts `details.site-nav-group` styling and the rules name the hooks verbatim; 1.13.5 pinned sites stay flat and the new version is frozen.

## Locked Design Decisions (verbatim anchors, nav-groups.md Taken 1a/2a/3a)

1. Grouping comes from `chrome.nav_routes` × sitemap `parent_url_path`: home never holds a group; a route nests under its nearest selected non-home ancestor; two levels at most; order from `nav_routes`.
2. Markup is renderer-owned disclosure per group in `{{{nav_links}}}`: `<li><details class="site-nav-group"><summary>` parent label `</summary><ul>` parent link, child links `</ul></details></li>`; links keep `class="text-role-link"`. `{{{nav}}}` is plain nested lists. Escape/focus-leave/one-open via the renderer's sanctioned script; the package carries no script.
3. Same leaf ships measure + capture + instructions: header measure takes top-level items only (`:scope > li`, a group counted by its summary) and drops nested lists; the open-group capture opens each `details.site-nav-group` at desktop width, reports panel overflow past the viewport and hidden links; stub emits a passing instance; verifier and rubric judge it.
4. Carried nav-contract locks: `{{{nav}}}` required exactly once, `{{{nav_links}}}` at most once, forms stay `inline|collapsed|none|both`, nav treatment varies in prose (no enum), change ships only in a new frozen version.
5. Exclusions: no cross-site nav-form quota or similarity detector; no migration of sites pinned ≤1.13.5; no new chrome.json field; no `parseChromeJson` change; `SITE_PACKAGE_CLIENT_LINK` lines belong to open leaf `footer-link-block` (same files, independent outcome — rebase over it, no blocked-by).

## Plan Decisions

- **D1 — One tree, two emitters.** `NavEntry` gains `children: NavEntry[]` (`context.ts`; `depth` 0/1 kept for shape). `packageNav(loaded)` becomes the tree builder and is exported for unit tests: it maps `chrome.nav_routes` to entries, resolves each route's anchor as its farthest selected non-home ancestor (the farthest selected ancestor is always the top-level-eligible one — a route that itself has a selected non-home ancestor is a child, so it can never anchor a group), then emits top-level `NavEntry`s in `nav_routes` order with their children attached in `nav_routes` order. `/` is skipped when collecting ancestors, so home can never hold a group or anchor one.
- **D2 — Emitters.** `packageMenuHtml` emits each top-level entry as `<li><a>…</a>` plus a nested `<ul>` of child `<li><a>` when `children.length > 0` — plain lists only, never `<details>`. `packageNavLinksHtml` emits the same top-level `<li>`s but a group entry becomes `<details class="site-nav-group"><summary>` + `<ul>` holding the parent link first, then child links. One shared `navLinkHtml(entry)` keeps every `<a class="text-role-link">` string identical.
- **D3 — Group script rides inside `nav.site-nav`.** When any group exists, `packageNavLinksHtml` appends `<script>` inside the `<nav>` (before `</nav>`), self-locating via `document.currentScript.parentElement`: (a) `toggle` listener on the nav closes every other open `details.site-nav-group` when one opens; (b) document `keydown` Escape closes every open group and focuses that group's summary; (c) `focusout` on the nav closes open groups when `relatedTarget` leaves the nav. No script emits when the selection has no group (criterion 4 byte-identity keeps the `<nav>` element byte-equal to 1.13.5). `expandPackageBindings` is untouched — the existing `navLinks` binding path already splices the string.
- **D4 — Measure counts top-level items.** `EXPR_HEADER_FIT` (`page-measure.mjs`): candidate lists drop any `ul` with a `ul` ancestor (new: `u.parentElement?.closest('ul')` test on every hooked candidate). Links become items: for each visible top-level list, `u.querySelectorAll(':scope > li')` contributes `li.querySelector(':scope > details.site-nav-group > summary') ?? li.querySelector(':scope > a')`, each counted once in `links`, its rect feeding rows/overflow, its text nodes feeding `broken_labels`. `both`, `form`, `navBound`, width split unchanged. Field name `links` stays (schema is already deployed in captures); its meaning is "top-level items" per the criterion.
- **D5 — `nav-groups` capture state.** New `captureNavGroupsOpen(browser, url, width, height, pngPath)` in `page-measure.mjs`: opens each `details.site-nav-group` sequentially (`.open = true`, then reads that panel's `ul`), reports `{ groups, overflow_px, hidden_links }` — `overflow_px` = max panel overflow past the viewport (all four edges), `hidden_links` = panel links failing `checkVisibility({checkVisibilityCSS:true})` or with zero-size rect. `NavGroupsMeasure` in `page-measure.d.mts`. `satellite-site-capture.ts`: `CaptureState` gains `"nav-groups"`, `STATE_FIELD["nav-groups"] = "nav_groups"`, `STUB_STATE_MEASURE["nav-groups"] = { groups: 2, overflow_px: 0, hidden_links: 0 }`, and `stateCaptureJobs` pushes home at widths 1024 and 1440 (same desktop set the header state runs; height 800).
- **D6 — Verifier + records + rubric.** `satellite-review-records.ts` p1 `state` enum gains `"nav-groups"` (both the accepted set and its error message). `verify-rendered-review.ts`: `measuredStateFailures`' state union gains `"nav-groups"` with a branch — `groups` required (number ≥ 0), `overflow_px` zero, `hidden_links` zero — and `requireMeasuredJudged` adds `isNavGroups` to the judged set with `value = measuredJson.nav_groups` beside `menu_open`/`header_fit`. `rendered-satellite-review.md` gains a `nav-groups` bullet naming the three fields and its width set; `rendered-review-verify.md` lists `nav-groups` among parsed states and judged captures; `rendered-satellite-variety.md` `desktop-chrome` sentence names grouped menus (dropdown, mega panel, rail flyout) as treatments. No `VarietyPair`/coverage change — `nav-groups` is judged per site, never compared.
- **D7 — Rule text + instructions.** `sitePackageRules()` gains, in the `SITE_PACKAGE_HEADER` line or a new sentence beside it, the hooks sentence: the renderer also emits `details.site-nav-group` disclosures with a `summary` per group in `{{{nav_links}}}` — both are renderer-owned hooks a package may style. `site-design.md`/`site-design-repair.md` re-paste `SITE_PACKAGE_RULES` verbatim; `site-design.md`'s nav-treatment paragraph and Renderer-owned hooks bullet name groups (dropdown, mega panel, rail flyout); `network-plan.md` item 5 names grouped menus among desktop nav treatments; `chrome-copy-instruction.md` selection contract adds: a selected route whose sitemap parent is also selected shows inside that parent's group.
- **D8 — Version 1.14.0.** `RENDERER_VERSION` bumps 1.13.5 → 1.14.0 (feature addition, same cadence as 1.12.0 → package cutover and 1.13.x feature bumps). `freeze-renderer.ts` writes `renderers/1.14.0/` + `test/fixtures/renderer-expectations/1.14.0.json`. Committed criterion tests pin the literal `'1.14.0'` where version identity matters (criterion 4 and criterion 9's existence half); everything else stays `RENDERER_VERSION`-parametric.
- **D9 — Chain audit evidence re-capture.** `test:satellite-network`'s `chain-evidence.test.ts` recomputes `chainEvidenceInputs` over the live `RENDERER_VERSION` and the rendered `00-network/renderer-upgrade.json` — a renderer bump makes the committed `audit-evidence/manifest.json` keys stale. `bun run chain-evidence:capture` re-records (live lighthouse + blepsis run inside the testbed network, no paid API). This is the leaf's restart boundary: the capture is one long-running step; if interrupted, rerun `bun run chain-evidence:capture` — `planChainCapture` re-records only states whose recomputed key differs, so a partial run resumes safely.

## Open Questions Resolved

- Other selectors over `nav.site-nav ul`/`details.site-menu a` (design's first open question): `EXPR_MENU_STATE`/`EXPR_LAST_LINK_*` (menu-open capture) intentionally count all menu links including nested — nested links stay tab-reachable in the phone menu. `EXPR_PHONE_HEADER` only excludes text *inside* the details (unchanged). `evaluateSiteReachability` counts all `a[href]` — nested anchors still count (unchanged). `EXPR_DESIGN_PROFILE`, `EXPR_CONTRAST`, `EXPR_STRUCTURE`: untouched. `satellite-review-records.ts` has no DOM selectors. No other consumer found.
- Group script placement (design's second open question): inside `nav.site-nav`, per D3 — keeps the behaviour beside the markup it drives and out of the chrome's text surface (phone `brand_text` still excludes script text via the script/style/template/noscript holder filter).
- `nav-groups` capture widths: 1024 and 1440 (the desktop header set), per D5 — the variety unit's `desktop-chrome` sentence names both header captures; the new state rides the same width pair for symmetric PNGs.
- `links` field semantics: top-level items (link or group summary), per D4; rubric wording already calls it "the rendered nav links" — updated to "top-level items".

## Missing Resources / Operator Blockers

None. `akrogon status grouped-site-nav` shows `env_names: []`, no `Missing:` lines, `readiness.yaml` empty. No grants needed: `chain-evidence:capture` runs local lighthouse/Chromium inside the testbed, no paid model or external call. Lighthouse (`lighthouse` package) and Playwright Chromium are dev dependencies already used by `chain-evidence.test.ts` on this machine.

## Condition Trace (decision × criterion conditions)

For each plan decision, the conditions its done-criterion states that the decision can reachably break, and the case or traced reason:

- **D1 (grouping rules) → criteria 2, 3, 4**: home grouping; orphan-anchor resolution; depth cap; flat-output identity. Cases: unit tests in `package-nav-groups.test.ts` per criterion (home-selected-with-children, grandchild anchoring, no-pair selection, flat-sitemap selection). Red at synthesis: `packageNav` export missing (module shape), and `packageNav` currently emits flat `depth:0` — every grouping assertion fails on the committed run.
- **D2/D3 (emit + script) → criteria 1, 5**: group markup shape; script emitted iff groups exist; script behaviours. Cases: frozen-render DOM asserts in `package-nav-groups.test.ts` (group presence/order/panel order/no `details` in `details.site-menu`/script content), Playwright fragment drive (Escape, focus-leave, one-open) in `package-nav-groups.test.ts`; script-only-when-grouped asserted by criterion-4's byte-diff (a script would break byte identity). Red at synthesis: `packageNavLinksHtml` unexported + flat emit.
- **D4 (measure semantics) → criterion 6**: "counts each top-level item once" and "ignores nested lists" and "closed group links count neither as rows nor as a second list (`both`)". Cases: closed-group page expecting `links:5` (current code counts the 3 anchors — summaries uncounted — so red); open-group page expecting `form:'inline', links:5, rows` over top-level only (current code counts the open nested `ul` as a second list → `form:'both'`, `links:8` — red); wrapped/overflow group items measured by their summary rect (synthetic cases). Deliberate-break red recorded from the current code — the current code *is* the break for each condition; no further temporary edit needed.
- **D5/D6 (capture + verdict) → criterion 7**: "an open panel extending past the viewport fails with its overflow reported", "a link hidden by package CSS fails", "a panel that fits passes". Cases: `captureNavGroupsOpen` fit/overflow/hidden-link served pages in `page-measure.test.ts`; `measuredStateFailures` `nav-groups` rows in `verify-rendered-review.test.ts`; stub emit in `satellite-site-capture.test.ts`. Red: export missing (op), verdict branch missing (verifier), `nav-groups` absent from `STUB_STATE_MEASURE`/jobs (stub arrays mismatch), `state` enum rejects `nav-groups` (records).
- **D7 (rules/instructions) → criterion 8**: "the save check accepts a chrome that styles `details.site-nav-group`" (a condition: the save check must not refuse group styling) and "rule text names the group hooks; verbatim copies carry it". Cases: `check-site-design.test.ts` — staged site-1 package + `details.site-nav-group` CSS appended → exit 0 (traced green today: `checkSafety` has no selector allowlist; a deliberately-wrong-hook CSS also passes the check, so the acceptance case alone cannot prove the hook is *styled-able* — the condition case is the *negative* leg: a `details.site-nav-group` rule that also carries a forbidden external `url()` must fail `SITE_PACKAGE_EXTERNAL` naming the file, proving the save check actually reads site.css selectors); `site-design.test.ts` — `SITE_PACKAGE_RULES` must contain `details.site-nav-group`; `design-instructions.test.ts` — `site-design.md`/`site-design-repair.md` must each contain the hook text verbatim. Reds recorded.
- **D8 (version) → criteria 1, 4, 9**: "new frozen renderer version" and "1.13.5 stays flat". Cases: criterion-4 literal-version compare test red at synthesis (`renderers/1.14.0` absent → `frozenRender` throws); criterion-9 existence half red (literal `'1.14.0'` bundle missing); criterion-9 flat half passes immediately at 1.13.5 — its red is the missing-freeze leg, same test.
- **D9 (evidence)**: not a brief criterion — coverage for the merge lane's `chain-evidence` check only; recorded as required work, no criterion test.

## Synthesis-Produced Tests

Criterion tests written and committed on the leaf branch before product code, per the plan.synthesis contract. `akrogon run-check` logs cited beside each criterion in `## Criterion → Proof Map`.

New file: `.claude/skills/dev-render-satellite/test/package-nav-groups.test.ts` (runs under `test:render-satellite`).
Edited test files: `page-measure.test.ts`, `satellite-site-capture.test.ts`, `verify-rendered-review.test.ts`, `check-site-design.test.ts`, `site-design.test.ts`, `design-instructions.test.ts`, `site-package-render.test.ts`, `package-freeze.test.ts`, `package-menu.test.ts`, `package-desktop-nav.test.ts`.

## Red Evidence Recorded (akrogon run-check on the leaf worktree)

- `check red-verify-nav-groups: 1` — `measuredStateFailures` misjudges `nav-groups` rows (desktop branch reports `missing field: form`); the rubric lacks `nav-groups`/`hidden_links`/`groups` tokens.
- `check red-design-rules: 1` — `SITE_PACKAGE_RULES` names no `site-nav-group`; `site-design.md`/`network-plan.md`/`chrome-copy-instruction.md` name no groups.
- `check red-save-check-nav-groups: 0` — acceptance + condition legs pass at baseline (traced: `checkSafety` has no selector gate; group CSS is already styleable). Note: `site.css` is outside `safetyFiles` — its `url()`s go unscanned today; the planned negative leg was dropped to a companion-rule case for honesty.
- `check red-capture-nav-groups: 1` — stub `captureSite` emits no `nav-groups` entries (10 missing across the fixture manifest).
- `check red-page-measure-nav-groups: 1` — `links` counts 3 (summaries uncounted) not 5; `captureNavGroupsOpen is not a function`.
- `check red-package-nav-groups: 1` — `packageNav`/`packageNavLinksHtml` unexported (load error; the emitter export is part of the criterion-2/3 unit surface).
- `check red-package-menu: 0` — literals updated for `children: []`; flat emit still passes (expected).
- `check red-frozen-nav-groups: 1` — frozen 1.13.5 emits no `details.site-nav-group`; the `NAV_SITE_RE` diff-isolation case stays green (R6 verified).
- `check red-site-package-render: 1` — live render emits 0 groups on site-1.
- `check red-desktop-nav: 1` — flattened anchor-set equality holds but 0 groups; `fit.links` leg not reached.
- Criterion 5's deliberate break is the missing group emitter (script cannot exist to drive). Criterion 6's deliberate break is the committed measure itself (`links:3`, `both` on open groups) — recorded above. Criterion 8's `checkSafety` has no hook gate to break; the condition case is the companion-rule leg in `check red-save-check-nav-groups`.
- `chain-evidence` stays green until the version bump (D9 recapture recorded as W3 work, not a criterion test).

## Grounding Anchors (read-first list)

- `.claude/skills/dev-render-satellite/scripts/site-package-render.ts` — `packageNav` (:576-580), `packageNavItemsHtml` (:147-158), `packageNavLinksHtml` (:161-164), `packageMenuHtml` (:167-188), `expandPackageBindings` (:134-144).
- `.claude/skills/dev-render-satellite/templates/context.ts` — `NavEntry` (:6-10).
- `.claude/skills/dev-render-satellite/scripts/render-sites.ts` — `RENDERER_VERSION` (:81), `PACKAGE_MIN_RENDERER` (:84), `versionLt` (:96).
- `.claude/skills/dev-render-satellite/scripts/freeze-renderer.ts` — whole file; writes `renderers/<v>/` + records expectations.
- `.claude/skills/dev-render-satellite/test/record-expectations.ts` — package-mode seed (`seedPackageSites`, `preparePackageRoot`).
- `.claude/skills/_shared/libraries/page-measure.mjs` — `EXPR_HEADER_FIT` (:1019-1090), `JS_CHROME_ROOT` (:366), `captureMenuOpen` (:1232-1293), `measureHeaderFit` (:1365-1372), `launchIsolatedBrowser`/`openPage`/`evalOnPage`/`evalVoid`.
- `.claude/skills/_shared/libraries/page-measure.d.mts` — `HeaderFitMeasure` (:73-80), op signatures (:85-90).
- `.claude/skills/_shared/libraries/satellite-site-capture.ts` — `CaptureState` (:51-57), `STUB_STATE_MEASURE` (:308-331), `STATE_FIELD` (:294-299), `stateCaptureJobs` (:341-384), live dispatch (:510-521).
- `.claude/skills/_shared/libraries/satellite-review-records.ts` — p1 `state` enum (:290-301).
- `.claude/skills/test-audit-satellite-network/scripts/verify-rendered-review.ts` — `measuredStateFailures` (:220-271), `requireMeasuredJudged` (:279-365).
- `.claude/skills/_shared/libraries/site-design.ts` — `sitePackageRules` (:107-138), `PAGE_KIND_BINDINGS` (:64-78), `checkPackageRender` (:675-720).
- `.claude/skills/_shared/scripts/check-site-design.ts` — save-check CLI.
- `.claude/skills/design-satellite-homepage/subroutines/units/site-design.md` (:66 nav paragraph, :113 hooks bullet), `units/network-plan.md` (:38 item 5), `repairs/site-design-repair.md` (verbatim block).
- `.claude/skills/design-satellite-homepage/scripts/check-design-instructions.ts` — verbatim-block check (:52-57).
- `.claude/skills/test-audit-design-impeccable/subroutines/phases/rendered-satellite-review.md` (:55, :71-78 rubric bullets), `rendered-satellite-variety.md` (:51, :62), `test-audit-satellite-network/subroutines/phases/rendered-review-verify.md` (:43, :68-70).
- `.claude/skills/write-satellite-content/subroutines/shared/chrome-copy-instruction.md` (:11-19 selection contract).
- `.claude/workspaces/seo/satellite-network/test/fixture-network/homepage-chain/seed/sites/site-1/{03-ia/sitemap.json,04-content/chrome.json}` — 9 selected routes, 2 parent-child pairs.
- `…/seed/sites/site-2/…` — flat 6-route selection (criterion 4); sitemap's four topn parents each hold 3 children (criterion 6's nine→five selection source).
- `.claude/workspaces/seo/satellite-network/test/chain-evidence.ts` + `chain-evidence.test.ts` + `.claude/workflow/scripts/capture-chain-evidence.ts` — evidence binding (`chainEvidenceInputs`, `versions.renderer_version`, `chain.renderer_upgrade`).
- Fixture/staging helpers: `dev-render-satellite/test/fixture-ctx.ts` (`makeRunRoot`, `seedChain`, `copyTree`, `linkOrSandboxClaude`, `activateRunRoot`), `run-fixture-network.ts` (`chainRoot`, `CHAIN_NETWORK_ID`), `package-desktop-nav.test.ts` (`renderSite1`, `variantServer` patterns), `package-menu.test.ts` (`launchTestBrowser` + `serveStatic` + Playwright drive).
- Learnings applied: `2026-10-24-test-change-trailer-single-line` (one-line `Test-Change:` trailers, cite added test paths too); `2026-09-29-new-kind-frozen-mirror-sync` (a renderer bump strands fixtures/evidence until mirrors re-record — D9 covers it); `2026-10-28-live-tool-repair-in-merge-gate` (record once, replay bound to inputs — the evidence manifest's `evidence_key` mechanism).

## Execution Units

`checks: cheap=framework:verify:cheap` (akrogon.yaml). Per-unit proof commands name the narrowest runnable scope; the implement-end sweep is in `## Sweep`.

### Wave 1 (3 units, disjoint paths)

#### W1-U1 — Renderer tree + emitters + script (criteria 1, 2, 3, 4, 5 product half)

Files: `.claude/skills/dev-render-satellite/scripts/site-package-render.ts`, `.claude/skills/dev-render-satellite/templates/context.ts`.

Steps:
1. `context.ts`: `NavEntry` gains `children: NavEntry[]`.
2. `site-package-render.ts`: `packageNav` → exported tree builder (D1). Split `packageNavItemsHtml` into `navLinkHtml` (one `<li><a>` string) + `packageMenuItemsHtml` (nested `<ul>` per entry) + `packageNavLinksItemsHtml` (groups per D2). `packageMenuHtml` keeps signature; `packageNavLinksHtml` gains the conditional script (D3) and is exported alongside `packageNav` (the committed unit tests import both).
3. Update `package-menu.test.ts` literals for `children: []`.

Red evidence: `check red-package-nav-groups` — import of `packageNav`/`packageNavLinksHtml` fails on the current module shape; all grouping/markup/browser assertions red.

Acceptance: `bun test --isolate ./.claude/skills/dev-render-satellite/test/package-menu.test.ts` green + the unit-level grouping cases of `package-nav-groups.test.ts` green (frozen-render cases remain red until W3).

#### W1-U2 — Measure + capture (criteria 6, 7 product half)

Files: `.claude/skills/_shared/libraries/page-measure.mjs`, `.claude/skills/_shared/libraries/page-measure.d.mts`, `.claude/skills/_shared/libraries/satellite-site-capture.ts`.

Steps:
1. `EXPR_HEADER_FIT` rewrite per D4 (top-level filter, item selection, summary-inclusive link metrics).
2. `captureNavGroupsOpen` per D5 + `NavGroupsMeasure` in `.d.mts`.
3. `satellite-site-capture.ts`: `CaptureState` + `STATE_FIELD` + `STUB_STATE_MEASURE` + `stateCaptureJobs` home 1024/1440 jobs + live dispatch branch.

Red evidence: `check red-page-measure-nav-groups` — new `nav-group` describe cases fail (top-level count missing; `captureNavGroupsOpen` missing; stub arrays mismatch in `satellite-site-capture.test.ts`).

Acceptance: `bun test --isolate --timeout=240000 ./.claude/skills/_shared/libraries/page-measure.test.ts ./.claude/skills/_shared/libraries/satellite-site-capture.test.ts` green; `skills:typecheck` consumers compile.

#### W1-U3 — Contract rules + writer/design instructions (criterion 8 product half)

Files: `.claude/skills/_shared/libraries/site-design.ts`, `.claude/skills/design-satellite-homepage/subroutines/units/site-design.md`, `units/network-plan.md`, `repairs/site-design-repair.md`, `.claude/skills/write-satellite-content/subroutines/shared/chrome-copy-instruction.md`.

Steps:
1. `sitePackageRules()`: add the group-hooks sentence (D7).
2. Re-paste `SITE_PACKAGE_RULES` verbatim into both `.md` blocks; extend `site-design.md` nav-treatment paragraph + hooks bullet; `network-plan.md` item 5; `chrome-copy-instruction.md` selection contract line.

Red evidence: `check red-design-rules` — `sitePackageRules` lacks `site-nav-group`; `check red-save-check-nav-groups` — staged save check is already green on the acceptance leg (traced: no selector gate), so its condition leg is the new negative case (group CSS + external `url()` must fail `SITE_PACKAGE_EXTERNAL`) plus the rules-name assert, both recorded.

Acceptance: `bun test --isolate ./.claude/skills/_shared/libraries/site-design.test.ts ./.claude/skills/_shared/scripts/check-site-design.test.ts ./.claude/skills/design-satellite-homepage/test/` green.

### Wave 2 (2 units, depend on W1)

#### W2-U4 — Verifier + records + review rubric (criterion 7 verdict half)

Files: `.claude/skills/_shared/libraries/satellite-review-records.ts`, `.claude/skills/test-audit-satellite-network/scripts/verify-rendered-review.ts`, `.claude/skills/test-audit-design-impeccable/subroutines/phases/rendered-satellite-review.md`, `rendered-satellite-variety.md`, `.claude/skills/test-audit-satellite-network/subroutines/phases/rendered-review-verify.md`.

Depends on: W1-U2 (`CaptureState` union member `nav-groups` — `satellite-review-records.ts` imports the type; landing first would fail `skills:typecheck`).

Steps:
1. p1 `state` enum + `measuredStateFailures` `nav-groups` branch + `requireMeasuredJudged` judged-state set per D6.
2. Rubric `nav-groups` bullet; verify doc state list; variety `desktop-chrome` sentence.

Red evidence: `check red-verify-nav-groups` — `measuredStateFailures` misjudges `nav-groups` rows (falls into the desktop-header branch → `missing field: form`); records enum rejects the state.

Acceptance: `bun test --isolate ./.claude/skills/test-audit-satellite-network/test/verify-rendered-review.test.ts` green.

#### W2-U5 — Version bump + freeze (criteria 1, 4, 9 product half)

Files: `.claude/skills/dev-render-satellite/scripts/render-sites.ts` (`RENDERER_VERSION`), `dev-render-satellite/SKILL.md` (:72, :141), `kit/quickref.md` (:13), `renderers/1.14.0/**` (generated), `test/fixtures/renderer-expectations/1.14.0.json` (generated).

Depends on: W1-U1 (bundle must contain the new emitter), W1-U3 (frozen `site-design.ts` must carry the final rules text — a later rule-text change would not re-freeze and would strand the bundle's copy).

Steps:
1. Bump `RENDERER_VERSION` to `"1.14.0"`; SKILL.md/quickref doc lines.
2. `bun .claude/skills/dev-render-satellite/scripts/freeze-renderer.ts` — writes bundle + closure + runtimes and records `1.14.0.json` expectations.

Red evidence: `check red-frozen-nav-groups` — `renderers/1.14.0/render.js` does not exist; flat emit under 1.13.5.

Acceptance: `bun test --isolate ./.claude/skills/dev-render-satellite/test/package-freeze.test.ts ./.claude/skills/dev-render-satellite/test/package-nav-groups.test.ts ./.claude/skills/dev-render-satellite/test/package-desktop-nav.test.ts ./.claude/skills/dev-render-satellite/test/site-package-render.test.ts` green; `bun run test:render-satellite` in the sweep.

### Wave 3 (1 unit, depends on W2-U5)

#### W3-U6 — Chain evidence re-capture (merge lane)

Files: `.claude/workspaces/seo/satellite-network/test/fixture-network/homepage-chain/audit-evidence/**` (generated).

Depends on: W2-U5 (the upgrade pin and `versions.renderer_version` must hash the new version).

Steps:
1. `bun run chain-evidence:capture` — re-records `audit-evidence/manifest.json` + per-state passes whose key moved.

Restart boundary: the capture is the leaf's one long-running live step (two audited passes × lighthouse + blepsis). Interrupted → rerun the same command; `planChainCapture` skips key-equal states.

Acceptance: `bun test --isolate ./.claude/workspaces/seo/satellite-network/test/chain-evidence.test.ts` green (and `chain-recorded-audit.test.ts`, `chain-evidence-replay.test.ts`, `chain-capture-refresh.test.ts` in the sweep).

## Criterion → Proof Map

| # | Observation (boundary, before→after, failure caught) | Proof command | Size | Rerun trigger |
|---|---|---|---|---|
| 1 | Frozen `renderers/1.14.0/render.js` on seeded site-1 with `{{{nav_links}}}` injected: `index.html` before = flat `<li>`s; after = `details.site-nav-group` per pair in `nav_routes` order, panel = parent then children; `details.site-menu` holds nested `<ul>`s, no nested `details`. Catches: flat emit, wrong anchor, wrong order, script in package. | `bun test --isolate ./.claude/skills/dev-render-satellite/test/package-nav-groups.test.ts` (`criterion-1` case) | minutes | re-run on renderer/emit change |
| 2 | `packageNav` on synthetic inputs: home selected with selected children → home stays a top-level entry with no children. Catches: home-as-group-anchor. | same file (`criterion-2` cases) | seconds | on grouping change |
| 3 | `packageNav`: `/a/b/c` selected beside `/a` and `/a/b` nests under `/a` (one level); `/a/b/c` selected with no selected ancestor stays top-level. Catches: >1 level nesting, wrong anchor. | same file (`criterion-3` cases) | seconds | on grouping change |
| 4 | Frozen 1.13.5 vs 1.14.0 render of site-2 (flat selection, `{{{nav_links}}}` injected both sides): `nav.site-nav` and `details.site-menu` fragments byte-identical, no `site-nav-group`, no script. Catches: emit drift on flat selections (script leak). | same file (`criterion-4` case) | minutes | on emitter/version change |
| 5 | `launchTestBrowser` + `serveStatic` on `packageNavLinksHtml` output: summary click opens; Escape closes + focus on summary; focus outside nav closes; second summary click closes first. No `<script>` in the package fixture (script is renderer-emitted). Catches: missing/again-wrong handler wiring. | same file (`criterion-5` case, Playwright) | minutes | on script change |
| 6 | `measureHeaderFit` on served grouped markup: 9-route/5-item nav at 1024 → `form:'inline'`, `wrapped:false`, `links:5`; open-group → `form:'inline'`, `links:5`, nested list not counted (would-be `both`). Catches: nested lists entering candidates, summaries uncounted. | `bun test --isolate --timeout=240000 ./.claude/skills/_shared/libraries/page-measure.test.ts` (`nav-group` describe) | minutes | on measure change |
| 7 | `captureNavGroupsOpen` on three served pages → `{groups, overflow_px, hidden_links}`; stub `captureSite` emits a passing `nav-groups` entry at 1024+1440; `measuredStateFailures` judges the verdicts; records parse the state. Catches: unmeasured panel defects, missing field, unparsed state. | `page-measure.test.ts` (`nav-groups` cases) + `satellite-site-capture.test.ts` + `verify-rendered-review.test.ts` | minutes | on capture/verdict change |
| 8 | `check-site-design.ts` on staged site-1 + `details.site-nav-group` CSS → exit 0; same CSS + external `url()` → exit 1 `SITE_PACKAGE_EXTERNAL`; `SITE_PACKAGE_RULES` contains `site-nav-group`; both `.md` blocks carry the text (instruction check). Catches: rule text drift, selector-level false refusal. | `bun test --isolate ./.claude/skills/_shared/scripts/check-site-design.test.ts ./.claude/skills/_shared/libraries/site-design.test.ts ./.claude/skills/design-satellite-homepage/test/` | seconds–minutes | on contract/instruction change |
| 9 | Frozen `renderers/1.13.5/render.js` on site-1 → flat nav, no `site-nav-group`; `renderers/1.14.0/render.js` + `closure.json` + `runtimes.json` + `renderer-expectations/1.14.0.json` exist. Catches: silent drift on pinned sites, unfrozen bump. | `package-nav-groups.test.ts` (`criterion-9` case) | minutes | on version/freeze change |

## Doc Checklist (every affected agent/human doc, one line each)

- `.claude/skills/dev-render-satellite/SKILL.md` — version line + group behaviour in the `{{{nav}}}`/`{{{nav_links}}}` description (W2-U5).
- `.claude/skills/dev-render-satellite/kit/quickref.md` — nav hooks line gains groups (W2-U5).
- `.claude/skills/design-satellite-homepage/subroutines/units/site-design.md` — verbatim rules block + nav-treatment paragraph + hooks bullet (W1-U3).
- `.claude/skills/design-satellite-homepage/subroutines/units/network-plan.md` — item 5 names grouped menus (W1-U3).
- `.claude/skills/design-satellite-homepage/subroutines/repairs/site-design-repair.md` — verbatim rules block (W1-U3).
- `.claude/skills/write-satellite-content/subroutines/shared/chrome-copy-instruction.md` — selection contract gains the group rule (W1-U3).
- `.claude/skills/test-audit-design-impeccable/subroutines/phases/rendered-satellite-review.md` — new `nav-groups` rubric bullet (W2-U4).
- `.claude/skills/test-audit-design-impeccable/subroutines/phases/rendered-satellite-variety.md` — `desktop-chrome` names grouped treatments (W2-U4).
- `.claude/skills/test-audit-satellite-network/subroutines/phases/rendered-review-verify.md` — state list gains `nav-groups` (W2-U4).
- Generated docs/data: `renderers/1.14.0/**`, `test/fixtures/renderer-expectations/1.14.0.json`, `audit-evidence/**` — generated artifacts, not docs.
- No other doc is affected: `.claude/skills/AREA.md`, hooks `AREA.md`, guides, and READMEs name no nav contract.

## Sweep

Configured cheap check `bun run framework:verify:cheap` covers `skills:typecheck` (all edited `.ts` listed) + `lint` + scans. The leaf's implement-end proof runs, in order:

1. `bun run framework:verify:cheap`
2. `bun run test:render-satellite` (includes `package-nav-groups`, `package-desktop-nav`, `package-freeze`, `site-package-render`, `run-render-sites`)
3. `bun run test:audit-satellite-network` (`run-fixtures.ts` + test dir incl. `verify-rendered-review.test.ts`)
4. `bun run test:homepage-design` (instructions + `site-design.test.ts` + `check-site-design.test.ts`)
5. `bun test --isolate --timeout=240000 ./.claude/skills/_shared/libraries/page-measure.test.ts ./.claude/skills/_shared/libraries/satellite-site-capture.test.ts ./.claude/skills/_shared/libraries/satellite-site-capture.test.ts`
6. `bun run test:satellite-network` (chain evidence + spine replay of the new capture states)

Browser cases need the Playwright-managed Chromium (`@playwright/test` installed); `page-measure` resolves it automatically — no env setup needed on this machine (`chain-evidence.test.ts` already runs it in cheap).

## Risks

- **R1 — `nav-groups` judged-state changes p1 coverage.** The spine replay synthesizes pass entries for any captured tuple the recording predates — verified it tolerates the new state once the records enum accepts it (`satellite-review-spine.test.ts` lines replay `capturedTuples`). Watch `test:satellite-network` for any other committed review whose manifests are regenerated under the stub.
- **R2 — Group script lands inside `nav.site-nav` elements the header measure reads.** Text inside `script` is already excluded from `brand_text` (holder filter); `navBound` lookups use `closest('nav.site-nav')` — script placement inside the nav keeps the bound.
- **R3 — `EXPR_HEADER_FIT` item selection.** `:scope > li` + `li > details > summary` requires a real `<ul>`-owning-`<li>` shape; pooled/packaged flat navs have no `details` so the `a` fallback preserves old numbers for existing tests (`page-measure.test.ts` rail/wrapped/both cases stay green).
- **R4 — `footer-link-block` leaf edits the same `site-design.ts` rule lines.** Rebase over it per design; the verbatim `.md` blocks must re-paste whatever `SITE_PACKAGE_RULES` is current at that point (its `SITE_PACKAGE_CLIENT_LINK` line).
- **R5 — `chain-evidence:capture` duration.** Live two-pass audited run with lighthouse; keep it last (W3) so a rerun only replays changed states; `planChainCapture` makes it idempotent.
- **R6 — `package-freeze.test.ts` "adds only nav.site-nav" regex.** `NAV_SITE_RE` `.*?</nav>` still strips nav+script (script emits inside the nav) — verified the case stays valid; only its group-presence was checked, unchanged.
- **R7 — `NavEntry.children` required.** All `NavEntry` literals (only `package-menu.test.ts` outside the pipeline) gain `children: []` — compile error elsewhere is impossible since `packageNav` is the sole constructor.
