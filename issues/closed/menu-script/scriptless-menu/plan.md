# Plan: scriptless-menu

Slot A, plan.synthesis, 2026-11-14. Source of truth: `brief.md` (9 done-criteria) + `design.md` (menu-behavior Taken, Q1 b / Q2 a, corrections LR-1..LR-6). No conflicts between brief and design found.

## Decisions

- **D1 — reserved group name value = `site-nav`.** One short generic single-token string, held in one exported constant `NAV_GROUP_NAME` in `.claude/skills/_shared/libraries/site-design.ts` (LR-2, signpost 7a). `packageNavLinksItemsHtml` emits `name="site-nav"` on every `details.site-nav-group`; the `SITE_PACKAGE_HEADER` line of `SITE_PACKAGE_RULES` names it reserved for the renderer. Resolves design "Open for the plan: the exact word". `nav` alone was rejected: a package's own accordion `details name="nav"` would join the renderer's group; `site-nav` reads as one word, stays short/generic, and was the value under which C's scratch run proved `name` exclusivity.
- **D2 — exact selector text for the focus-guard rule** (resolves design "Open for the plan" inside decision 3's binding property):
  `html:has(:focus-visible) :is(details.site-menu, details.site-nav-group)[open]:not(:focus-within) > ul { visibility: hidden; }`
  One line in `packageStylesheetLines` beside the `.site-menu > summary` lines, exported once as `PANEL_FOCUS_GUARD_RULE` in `templates/styles.ts` so criterion tests read the source, never a hand copy (standing-design rule, same mechanism as LR-2/LR-5). `visibility` (not `display`) so an in-flow panel does not shift layout; per-`details` `:not(:focus-within)` so tabbing into a sibling group's summary hides the previous panel; `html:has(:focus-visible)` gate so a mouse user who opened a panel and clicked blank content keeps it visible, and browsers without `:has()`/`:focus-visible` degrade to option a.
- **D3 — script removal.** `packageMenuHtml` returns only `<details class="site-menu">…</details>` markup; `packageNavLinksHtml` returns only `<nav class="site-nav"><ul>…</ul></nav>` and drops the conditional script emission entirely (not just the grouped script). JSDoc of both functions states the markup is script-free and why (#623: a fixed executable string is a network fingerprint). `checkPackagePagesRender` uses the emitters and follows automatically.
- **D4 — version bump to `1.17.3`.** `RENDERER_VERSION = "1.17.3"` in `render-sites.ts`; `bun .claude/skills/dev-render-satellite/scripts/freeze-renderer.ts` writes `renderers/1.17.3/` and `test/fixtures/renderer-expectations/1.17.3.json`.
- **D5 — chain audit-evidence manifest.** `assertChainEvidence` keys every state on `versions.renderer_version`, so a bump leaves `manifest.json` stale: run `bun run chain-evidence:capture` (local tools: lighthouse, blepsis, exiftool — the same capture the 1.17.2 release ran; free, no model). If the live capture fails on this host, the fallback is the selective form the script already implements (`planChainCapture` replays unchanged states); it is not hand-edited.
- **D6 — criterion-6 test home: `run-render-sites.test.ts`.** Stage the homepage chain in a run root (`seedChain` + committed `site-1`/`site-2` packages, the `chainRun` staging already in that file), write each site a `build-record.json` at `1.17.2`, write `00-network/renderer-upgrade.json` `{to_version: <new>, site_ids: ["site-1"]}`, and call `renderSites(CHAIN_NETWORK_ID, ["site-1","site-2"], {renderer_upgrade, frozen_time_iso, audit_evidence_dir: <homepage-chain/audit-evidence/v1>})` inside `withChainRunRoot` (in-process so `ensureDilutorLivenessStub` answers the dilutor probes — the reason a spawned `run-sites.ts` fails `NETWORK_BUILD_FAILED` on live URL probes, confirmed red at planning; `AUDIT_SATELLITE_LIGHTHOUSE_VERSION` set to the manifest's pin). Asserts: site-1 `build-record.json` shows the new version and every `*.html` in its dist holds no non-JSON-LD `<script>`; site-2's record stays `1.17.2` and its index still contains `menu.open = false`. No new runner flag and no `render-fixture-run.ts` edit.
- **D7 — new browser test file `package-scriptless-menu.test.ts`** for criteria 2–5 (browser legs). It uses the same emitters, `launchTestBrowser(chromium)` and loopback `serveStatic` as `package-menu.test.ts`; CSS is assembled from `PANEL_FOCUS_GUARD_RULE` (lazy `await import` so a missing export is the red, not a file-level import failure). Static assertions for criteria 1 and 2's markup parts live in `package-nav-groups.test.ts` (`frozenRender` at `RENDERER_VERSION`, all dist HTML files checked, 404 included). Criterion 9 lives in `package-desktop-nav.test.ts` on the committed site-1 package rendered by the new frozen bundle.
- **D8 — doc surfaces.** `dev-render-satellite/SKILL.md` (frontmatter description + the `{{{nav_links}}}` paragraph), `dev-render-satellite/kit/quickref.md` (Chrome bullet), `design-satellite-homepage/subroutines/units/site-design.md` Constraints (one sentence beside the renderer-owned hooks lines: open panel's covering styles sit on the panel list `> ul`, not on `details[open]` or a backdrop; menu stays open until its toggle is used; a group stays open until its toggle or a same-nav group opens; menu behavior and the CSS rule are renderer-owned). The rendered-review rubric is NOT edited (LR-1). `SITE_PACKAGE_HEADER` gains the reserved-`name` clause (LR-6).
- **D9 — kept-loss documentation inside the plan:** Escape close and outside-click close are given up on both surfaces (decision 5, Taken). `menu-photo-release.test.ts` (frozen 1.13.1) and every pinned-version test keep their Escape/focus-leave assertions untouched — they pin frozen bytes, not current behavior.

## Read-first paths

- `.claude/skills/dev-render-satellite/scripts/site-package-render.ts` (`packageMenuHtml` ~250, `packageNavLinksHtml`/`packageNavLinksItemsHtml` ~174-242, `packageNav` ~560)
- `.claude/skills/dev-render-satellite/templates/styles.ts` (`packageStylesheetLines` ~103-135)
- `.claude/skills/dev-render-satellite/scripts/render-sites.ts` (`RENDERER_VERSION` :88, `resolveRendererVersion` ~193, frozen-bundle render path ~439-510)
- `.claude/skills/_shared/libraries/site-design.ts` (`sitePackageRules` ~165-199, `SITE_PACKAGE_HEADER` ~186)
- `.claude/skills/dev-render-satellite/test/package-nav-groups.test.ts` (staging helpers `stageSite`/`withNavLinks`/`frozenRender`, script assertions :186-190, c5 script-behavior test)
- `.claude/skills/dev-render-satellite/test/package-menu.test.ts` (browser harness pattern)
- `.claude/skills/dev-render-satellite/test/package-desktop-nav.test.ts` (`renderSite1` staging, `pageMeasure` usage)
- `.claude/skills/dev-render-satellite/test/run-render-sites.test.ts` (`chainRun` staging ~988-1009, script assertion ~296-302)
- `.claude/skills/dev-render-satellite/test/package-freeze.test.ts` (script assertion ~186-188), `site-package-render.test.ts` (~252-256)
- `.claude/skills/_shared/libraries/page-measure.test.ts` (`PKG_MENU` ~1268), `.claude/skills/_shared/libraries/page-measure.mjs` (`captureMenuOpen` :1450, `captureNavGroupsOpen` :1542)
- `.claude/skills/design-satellite-homepage/test/site-package-rules-context.test.ts`
- `.claude/workspaces/seo/satellite-network/test/run-fixture-network.ts` (`withChainRunRoot` :845, `chainRunBuild` :894, `assertChainEvidence` :1017), `chain-evidence.ts` (`evidenceKeyForSite` :139)
- `.claude/skills/dev-render-satellite/scripts/freeze-renderer.ts`, `test/record-expectations.ts` (default run = verify all versions + source drift)
- `docs/reference-index.md`, `learnings/LESSONS.md` (read; no lesson matches this leaf's mechanism)

## Interfaces

- `NAV_GROUP_NAME: "site-nav"` — exported const, `.claude/skills/_shared/libraries/site-design.ts`; read by `site-package-render.ts` (emitted attribute) and `sitePackageRules` (rules text).
- `PANEL_FOCUS_GUARD_RULE` — exported const string, `.claude/skills/dev-render-satellite/templates/styles.ts`, value per D2; pushed into `packageStylesheetLines` output and read by the criterion tests.
- `details.site-nav-group[name]` — emitted attribute, identical on every group and every site.
- No new runner, fixture factory, schema, or CLI flag.

## Checklist (waves, ≤3 units)

| Unit | Wave | Owned paths | Needs first | Proves |
|------|------|-------------|-------------|--------|
| U1 emitters + reserved name | 1 | `site-package-render.ts`, `_shared/libraries/site-design.ts` | — | criteria 1, 2, 8 |
| U2 focus-guard rule | 1 | `templates/styles.ts` | — | criteria 3, 4, 5 |
| U3 version bump + freeze | 2 | `scripts/render-sites.ts`, `renderers/1.17.3/`, `test/fixtures/renderer-expectations/1.17.3.json` | U1, U2 | criteria 1, 6, 7, 9 |
| U4 docs | 2 | `dev-render-satellite/SKILL.md`, `kit/quickref.md`, `design-satellite-homepage/subroutines/units/site-design.md` | — | criterion 8 |
| U5 chain evidence manifest re-capture | 3 | `homepage-chain/audit-evidence/manifest.json` (+ pass dirs if keys move) | U3 | keeps `assertChainEvidence` green for every chain-recorded consumer |

Shared test resources: U3 writes generated files (`freeze-renderer.ts` output) and U5 reads the bumped `RENDERER_VERSION`; disjoint from U4's doc paths. No live/paid resources in any unit.

Doc checklist (criterion 8, one line each): SKILL.md overview/`{{{nav_links}}}` paragraph loses "script keeping groups exclusive" and the menu-script sentence; quickref.md Chrome bullet loses "Escape/focus-leave handler"; site-design.md gains the panel-styling sentence; rendered-review rubric unchanged (LR-1). No agent or other human doc names the menu/nav script — verified by `grep -rn "menu script\|nav script\|Escape" .claude/skills/dev-render-satellite/ .claude/skills/design-satellite-homepage/ --include='*.md'`.

## Criteria → tests → observations

### Criterion 1 — no non-JSON-LD `<script>` on any page of new-version dist, 404 included

- **Test:** `package-nav-groups.test.ts`, replaced c1 script assertions + new `run-render-sites.test.ts` zero-script check (D5's decision-7 edit) — static walk over every `*.html` in `renderers/<new>`-rendered dist (site-1 with `{{{nav_links}}}`): `/<script(?![^>]*ld\+json)[^>]*>/` count is 0 on index, every page, `404.html`.
- **Boundary:** frozen `renderers/1.17.3/render.js` output on disk. **Before:** every index + 404 carries `menu.open = false` script (476 bytes); grouped pages also the 1,122-byte nav script. **After:** zero. **Catches:** re-introduced inline script / script left in a sibling emitter (e.g. JSON-LD template). **Command:** `akrogon run-check --name c1-scripts -- bun test --timeout=120000 ./.claude/skills/dev-render-satellite/test/package-nav-groups.test.ts` plus the run-render-sites check under criterion 6's run. **Size:** minutes (fixture renders). **Rerun trigger:** emitter or template change.

### Criterion 2 — shared `name`; opening a second group closes the first; JS-off toggles

- **Markup part:** `package-nav-groups.test.ts` c1 — every `details.site-nav-group` in rendered dist carries `name="site-nav"` (asserted equal to `NAV_GROUP_NAME`).
- **Browser part:** `package-scriptless-menu.test.ts` — two groups on a synthetic page from `packageNavLinksHtml(packageNav(...))`; open group 2 by click → group 1 `[open]` removed natively; new context `javaScriptEnabled: false` → menu summary and each group open/close by click.
- **Boundary:** Chromium 153 `launchTestBrowser`, loopback. **Before:** exclusivity came from the removed toggle listener; JS-off native toggling already worked. **After:** exclusivity native via `name`. **Catches:** name absent/wrong/duplicated (groups go independent), emitted `details` broken (JS-off click fails). **Command:** `akrogon run-check --name c2-groups -- bun test --timeout=120000 ./.claude/skills/dev-render-satellite/test/package-scriptless-menu.test.ts`. **Size:** minutes. **Rerun trigger:** emitter change.
- **Condition check:** condition "one group open at a time" — violation `name` absent/different per group → groups independent → red shown by the natural missing-name state (pre-fix emitters carry no `name`). Red output recorded below under run logs.

### Criterion 3 — phone menu, overlay on the list: Tab-out hides panel, focus stays topmost, Shift+Tab restores, mouse open visible

- **Test:** `package-scriptless-menu.test.ts` c3 at 390px — page = `packageMenuHtml` output + `PANEL_FOCUS_GUARD_RULE` + package CSS `.site-menu{position:relative} .site-menu>ul{position:fixed;inset:0;background:#fff;z-index:10}`; Enter on the keyboard-focused summary opens; Tab to each link keeps panel visible; Tab past last link to a content link → `elementFromPoint` at the focused element's centre returns it, panel `visibility:hidden`, `[open]` still true, menu links out of the tab order (Tab lands outside); Shift+Tab → summary focused and panel visible again; fresh state, mouse click on summary → opens visibly.
- **Catches:** selector wrong (panel stays up covering focus — WCAG 2.4.11 regression), rule too broad (summary unreachable), `display:none` swap (layout shift not checked here but `visibility` pinned by D2). **Command:** same `c2-groups` run (one file). **Size:** seconds. **Rerun trigger:** styles/emitter change.
- **Condition check:** "hide only while keyboard focus sits outside" — violation = drop the focus guard (`details.site-menu[open] > ul { visibility:hidden; }` unconditional): panel hidden while focus is inside → the "Tab to last link keeps panel visible" assertion fails. Temporary edit shown red at planning, discarded; red output recorded below.

### Criterion 4 — grouped desktop dropdown: Tab-out hides panel; Tab to next group's summary hides the first

- **Test:** `package-scriptless-menu.test.ts` c4 at 1440px — `packageNavLinksHtml` output, group panel CSS `details.site-nav-group>ul{position:absolute;background:#fff;z-index:10}`; Enter on group-1 summary, Tab through links (panel visible), Tab past last link to a content link → focused element topmost at centre; separate leg: from group-1's last link Tab to group-2's summary → group-1's `> ul` is `visibility:hidden`.
- **Catches:** `:not(:focus-within)` scoped to `nav.site-nav` instead of each `details` (first group stays visible while focus is on the second group's summary). **Command:** same run. **Size:** seconds. **Rerun trigger:** selector change.
- **Condition check:** violation = `nav.site-nav:not(:focus-within)` scoping — temporary rule variant shown red at planning, discarded; red output recorded below.

### Criterion 5 — closed desktop inline menu keeps its in-flow list visible and tabbable

- **Test:** `package-scriptless-menu.test.ts` c5 at 1440px — page shows the closed menu's list via `.site-menu::details-content{content-visibility:visible;display:block}` (readiness proof 5: `> ul{display:block}` alone does not in Chromium 153); menu stays `[open]`-less; focus moved into page content → links still `checkVisibility` and reachable by Tab.
- **Catches:** rule losing its `[open]` bound (closed menu's links hidden). **Command:** same run. **Size:** seconds.
- **Condition check:** violation = `details.site-menu:not(:focus-within) > ul` (no `[open]`) — links hidden → Tab skips them → red, shown at planning by temporary edit, discarded; recorded below.

### Criterion 6 — `renderer_upgrade` moves a recorded site to the new version; unlisted keeps 1.17.2 + its script

- **Test:** `run-render-sites.test.ts` new case (D6). Pre-state: both chain sites `build-record.json` = 1.17.2; upgrade JSON lists only site-1. Run `run-sites.ts --upgrade` audited with the committed `audit-evidence/v1` dir.
- **Observations:** site-1 `build-record.json` = `RENDERER_VERSION` and dist script-free; site-2 `build-record.json` = `1.17.2` and its index still contains `menu.open = false` (proves the unlisted site actually re-rendered at the pin).
- **Catches:** upgrade ignored (site-1 keeps 1.17.2), blanket upgrade (site-2 moves), frozen-bundle drift. **Command:** `akrogon run-check --name c6-upgrade -- bun test --timeout=300000 ./.claude/skills/dev-render-satellite/test/run-render-sites.test.ts` (run alone — uv_cwd interaction). **Size:** minutes. **Rerun trigger:** `resolveRendererVersion`/run-sites/bundle change.
- **Restart note:** none — single test process, tmpdirs only.

### Criterion 7 — frozen versions ≤1.17.2 byte-identical; source == new frozen output

- **Existing proof (no new test):** `bun .claude/skills/dev-render-satellite/test/record-expectations.ts` (same as `bun run test:renderer-expectations`) — verifies every `renderers/<v>` against its recorded expectation incl. `verifySourceDrift` for `RENDERER_VERSION` (source output == frozen 1.17.3 recorded output). Plus `git status --porcelain .claude/skills/dev-render-satellite/renderers .claude/skills/dev-render-satellite/test/fixtures/renderer-expectations` showing only `?? 1.17.3` additions — no modified paths = byte-identical existing versions.
- **Catches:** regenerated old bundles, expectation drift, unrecorded new version. **Command:** `akrogon run-check --name c7-expectations -- bun .claude/skills/dev-render-satellite/test/record-expectations.ts`. **Size:** unknown (all-version verify; minutes-hours). **Rerun trigger:** any emitters/templates change or Bun bump.

### Criterion 8 — docs and rules text

- **Test:** `site-package-rules-context.test.ts` new case — `SITE_PACKAGE_RULES` contains `name="` + `NAV_GROUP_NAME` and `reserved`, proving the rules text names the renderer-reserved value and reads the one constant.
- **Doc lines:** D8 checklist; verified by the grep command above showing no remaining "menu/nav script" or "Escape/focus-leave" claims in SKILL.md/quickref, and the new sentence in site-design.md.
- **Command:** `akrogon run-check --name c8-rules -- bun test --timeout=60000 ./.claude/skills/design-satellite-homepage/test/site-package-rules-context.test.ts`. **Size:** seconds. **Rerun trigger:** rules text or constant change.

### Criterion 9 — rendered-review captures on new-version output

- **Test:** `package-desktop-nav.test.ts` new case — `renderSite1('review', RENDERER_VERSION, true)` (new frozen `render.js`), `serveStatic` the dist, `launchIsolatedBrowser`; `captureMenuOpen(browser, origin, 390, 844)` → `last_link_visible === true`; `captureNavGroupsOpen(browser, origin, 1440, 800)` → `hidden_links === 0`. Only the criterion's named fields are asserted.
- **Catches:** the focus-guard rule hiding a panel during a capture (focus lingering outside — LR-4 says it cannot, this proves it on real output), capture breakage from removed scripts. **Command:** `akrogon run-check --name c9-captures -- bun test --timeout=240000 ./.claude/skills/dev-render-satellite/test/package-desktop-nav.test.ts`. **Size:** minutes. **Rerun trigger:** stylesheet/emitter/capture code change.

## Existing tests changed with the fix (reason: "scripts removed by #623, menu-behavior Taken")

- `package-menu.test.ts`: rewrite — Escape-close, focus-leave-close assertions removed; kept: native open/close and the JS-off summary-toggle test. New script-free assertions.
- `package-nav-groups.test.ts`: c1 script assertions → name-attribute + zero-script assertions; c5 script-behavior test → native exclusivity + JS-off (delegated to the new file for the browser leg; keep unit legs).
- `package-freeze.test.ts` :186-188: script assertion → `NAV_GROUP_NAME` presence + no non-JSON-LD script.
- `site-package-render.test.ts` :252-256: same change.
- `run-render-sites.test.ts` :296-302: "single sanctioned inline script" block → zero non-JSON-LD scripts.
- `page-measure.test.ts` `PKG_MENU` :1268-1284: hand copy replaced by a `packageMenuHtml` call (LR-5).
- `render-frozen-nav.test.ts`: checked — asserts only nav list content of frozen versions; no change.

## Kept-loss notes for review (decision 5, unchanged scope)

Escape and outside-click close are lost on menu and groups; `[open]` stays true while the panel is hidden; after Tab-out a click on blank content re-shows the panel; root-overlay packages keep focus covered (empty-shell panel until focus returns); an open inline desktop menu hides its list once focus moves to content (LR-3).

## Run logs

Setup: `bun install --frozen-lockfile --backend=copyfile` (845 packages) — the worktree had no node_modules. No `Missing:` env in `akrogon status`; `grants`/`produces` empty.

| Check | Exit | Log |
|-------|------|-----|
| `c2-c5-scriptless` — `bun test --timeout=120000 ./.claude/skills/dev-render-satellite/test/package-scriptless-menu.test.ts` | 1 (intended) | implementation/check-c2-c5-scriptless-1794614431517-1861870.log |
| `c3-condition-no-guard` — same file, temporary rule `details.site-menu[open] > ul, details.site-nav-group[open] > ul { visibility: hidden; }` (no focus guard) | 1 | implementation/check-c3-condition-no-guard-1794614426286-1860831.log |
| `c4-condition-nav-scope` — same file, temporary rule scoping `:not(:focus-within)` to `nav.site-nav` | 1 | implementation/check-c4-condition-nav-scope-1794614422847-1860228.log |
| `c5-condition-no-open` — same file, temporary rule without `[open]` (`details.site-menu:not(:focus-within) > ul, details.site-nav-group:not(:focus-within) > ul`) | 1 | implementation/check-c5-condition-no-open-1794614415364-1859159.log |
| `c1-c2-nav-groups` — `bun test --timeout=300000 ./.claude/skills/dev-render-satellite/test/package-nav-groups.test.ts` | 1 (intended) | implementation/check-c1-c2-nav-groups-1794614435072-1862430.log |
| `c1-menu` — `bun test --timeout=120000 ./.claude/skills/dev-render-satellite/test/package-menu.test.ts` | 1 (intended) | implementation/check-c1-menu-1794614439015-1863421.log |
| `c1-freeze` — `bun test --timeout=300000 ./.claude/skills/dev-render-satellite/test/package-freeze.test.ts` | 1 (intended) | implementation/check-c1-freeze-1794614439861-1863652.log |
| `c1-site-render` — `bun test --timeout=300000 ./.claude/skills/dev-render-satellite/test/site-package-render.test.ts` | 1 (intended) | implementation/check-c1-site-render-1794614510932-1890177.log |
| `c6-upgrade` — `bun test --timeout=300000 ./.claude/skills/dev-render-satellite/test/run-render-sites.test.ts -t "renderer_upgrade intent moves a recorded site"` | 1 (intended) | implementation/check-c6-upgrade-1794614495359-1888402.log |
| `c9-captures` — `bun test --timeout=240000 ./.claude/skills/dev-render-satellite/test/package-desktop-nav.test.ts -t "criterion 9"` under a temporary `RENDERER_VERSION = "1.17.3"` (reverted) | 1 (intended: missing `renderers/1.17.3/render.js`) | implementation/check-c9-captures-1794614506088-1889882.log |
| `c8-rules` — `bun test --timeout=60000 ./.claude/skills/design-satellite-homepage/test/site-package-rules-context.test.ts` | 1 (intended) | implementation/check-c8-rules-1794614502844-1889781.log |
| `page-measure-menu` — `bun test --timeout=300000 ./.claude/skills/_shared/libraries/page-measure.test.ts` | 0 (emitter parity, expected green pre-fix) | implementation/check-page-measure-menu-1794614781054-1911848.log |

Red evidence per criterion (excerpts):

- C1: `index.html carries no non-JSON-LD script — Expected: 0, Received: 2` (package-nav-groups c1); `Expected to not contain: "<script"` (package-menu); `script` still emitted by 1.17.2 dist (run-render-sites c6: `Expected: 0, Received: 1`).
- C2: `Expected: "site-nav", Received: undefined` — `NAV_GROUP_NAME` absent and no `name` on the groups.
- C3: `Expected: "hidden", Received: "visible"` — panel stays up covering focus; condition case red: `Expected: "visible", Received: "hidden"` on open (unconditional hide).
- C4: `Expected: "hidden", Received: "visible"` — first panel stays open beside the second summary; nav-scoped violation red the same way.
- C5: no-`[open]` violation red: `Expected: "visible", Received: "hidden"` — closed menu's links hidden and skipped by Tab.
- C6: `Expected: 0, Received: 1` — listed site still carries the menu script at the recorded pin (the upgrade moved it; output unchanged).
- C7: proven post-freeze by `bun .claude/skills/dev-render-satellite/test/record-expectations.ts` + `git status` additions-only (see criterion 7 row).
- C8: `Expected to contain: "name=\"undefined\""` — rules text lacks the reserved value.
- C9: `render.js 1.17.3 failed: Module not found …/renderers/1.17.3/render.js` — the new frozen bundle does not exist yet.

Condition-case trace notes (recorded beside criteria above): D2's rule reaches three stated conditions — hide only while keyboard focus is outside (c3 violation), scope per-details so sibling group focus hides the first panel (c4 violation), keep closed details' in-flow lists visible (c5 violation). Each shown red via a temporary `PANEL_FOCUS_GUARD_RULE` export with the violating selector, discarded (`git checkout templates/styles.ts`); no other decision introduces a state the criteria name (D1's `name` value: exclusivity broken by absent/divergent values = c2's natural red; D3/D4/D8 carry no runtime conditions beyond what their criteria tests already cover).
