# Design: scriptless-menu

## Binding decisions, verbatim

### menu-behavior (issues/chart/menu-script/forks/menu-behavior.md, Taken)

A's pick under full autopilot, 2026-11-14, not operator words: **Q1 b, Q2 a**, with corrections C1-C6 from slots/menu-behavior-final-shape.md as narrowed by the focused checks (B 1-2, C F1-F3, D D1-D5). Decided by the operator's 2026-11-12 line ("the functionality shouldn't be sacrificed, only if it's redundant") and signpost 3a (one simpler part doing the same job): b removes both fixed executable strings and keeps the one behavior with a conformance claim (focus never left under an open panel, WCAG 2.2 2.4.11) for one CSS line, with every package hook unchanged.

Binding decisions:

1. Both renderer scripts are removed from the next frozen renderer version: the menu script in `packageMenuHtml` and the grouped nav script in `packageNavLinksHtml`. New-version output carries no `<script>` other than JSON-LD.
2. `details.site-nav-group` elements share one short generic `name` value, so one group is open at a time without script. The package rules text names the value as reserved for the renderer.
3. The renderer stylesheet (`templates/styles.ts` `packageStylesheetLines`) gains one rule that hides an open menu or group list panel (`> ul`) with `visibility: hidden` while keyboard focus (`:focus-visible`) sits on an element outside that panel's own `details` (scope per `details`, `:not(:focus-within)`). Binding property, for a package whose covering styles sit on the list: after a keyboard user tabs out of the open panel, the focused element is the top element at its own centre (`elementFromPoint`), and the hidden panel's links are out of the tab order. Exact selector text: Open for the plan, inside this property.
4. `design-satellite-homepage/subroutines/units/site-design.md` gains one sentence: an open menu or group panel's covering styles (position, inset, background) sit on the panel list (`> ul`), not on `details[open]` or a sibling backdrop; the phone menu stays open until its toggle is used, and a group stays open until its toggle is used or another group in the same nav opens; the menu behavior and its CSS rule are renderer-owned. Text only, no check.
5. Stated losses, carried into the leaf design and the handoff review: Escape close and outside-click close are lost on both surfaces; the panel is hidden while `[open]` stays true (assistive-technology reading unobserved); after Tab-out, a mouse click on blank content shows the panel again; on a package that paints its covering styles on `details[open]` itself, focus stays covered as under option a and the panel shows as an empty shell with only the toggle until focus returns to the toggle. How many built packages paint on the list vs the root is unknown; built networks gain the focus protection only where their package already paints on the list, or after a package update this chart does not make (fix forward, signpost 6a).
6. Proof in the leaf, local and free: the leaf writes its own small test packages (none exists in the repo) and runs browser tests through the existing `launchTestBrowser` harness in three shapes: phone menu with the overlay on the list, desktop inline menu, grouped dropdown; JS-off open and close unchanged; the `page-measure` suites pass, with focus cleared in capture setup if a capture trips the rule. No test asserts the root-overlay state. Safari, Firefox and assistive technology are not run: a browser without `:has()` or `:focus-visible` support ignores the rule and gives option a; supported-but-unmeasured focus timing and AT reading are unknown.
7. Tests asserting the current-version scripts' presence, text or behavior (`package-menu.test.ts`, `package-nav-groups.test.ts`, `package-freeze.test.ts`, `site-package-render.test.ts`, `run-render-sites.test.ts`) change with the fix; frozen-version tests stay; `run-render-sites.test.ts` asserts zero non-JSON-LD scripts in new-version output. `dev-render-satellite/SKILL.md`, `kit/quickref.md`, the rubric line naming the renderer menu script and the `page-measure.test.ts` `PKG_MENU` hand copy are updated in the same leaf.
8. Delivery: `RENDERER_VERSION` bump, `freeze-renderer.ts`, re-recorded expectations; built networks take the new version through `00-network/renderer-upgrade.json` + `run-sites.ts --upgrade`, proven on a built fixture site; republish and deploy stay the existing lanes, with a fresh rendered review after an upgrade.

Corrections after leaf review (A under full autopilot, 2026-11-14, slots/leaf-review-{B,C,D}.md; recorded in the fork's Taken):

- LR-1 (C D2, A's reading): the rendered-review rubric is not edited. Its only script line (`rendered-satellite-review.md` line 69, "a defect owned by anything else (the renderer menu script, a measurement)") stays true: the rubric reviews sites at every renderer version, and built sites at 1.12.0 to 1.17.2 keep the script until upgraded. Editing it would also trip the `rubric_blob` pin on all four rendered-review recordings for no judgment change. Decision 7's "the rubric line naming the renderer menu script" is dropped.
- LR-2 (C D3, D4; D L3): the reserved group `name` value is one exported constant in `_shared/libraries/site-design.ts`, read by both `packageNavLinksItemsHtml` and the package rules text (signpost 7a). Criterion 8 covers the rules text.
- LR-3 (D L6): added to decision 5's stated losses: an inline desktop menu whose `details` is open (opened at phone width, then the window widens or rotates) hides its whole list once keyboard focus moves into page content; a mouse click or focus back on the summary shows it again.
- LR-4 (D L3, L4): decision 6's capture clause is closed at charting. `captureMenuOpen` focuses the menu's own summary and tabs only until its last link, so focus stays inside the menu `details`; `captureNavGroupsOpen` sets `open` by eval and focuses nothing; each state is its own page load. Criterion 9 states the observable result; `page-measure.mjs` is not owned and not changed.
- LR-5 (D L7): the `page-measure.test.ts` `PKG_MENU` hand copy is replaced by a call to `packageMenuHtml` (standing design: a test reads the source, never keeps a hand copy).
- LR-6 (D L8, A's reading): decision 4's sentence stays in `site-design.md`, beside its existing renderer-owned hooks lines (88 and 89), which already describe hooks the package may style. The reserved `name` is a rule and joins the `SITE_PACKAGE_HEADER` line of the rules text, which already names `details.site-nav-group`. Each fact has one home.

Drawing (chosen option):

```text
1b
+--------------------------------+
| [Menu v]   header              |
| +-------------+                |
| | link A      |  <- panel shown |
| | link B      |     while focus |
| +-------------+     is inside   |
| Tab past B -> focus in content: |
| panel hidden, focused link seen |
+--------------------------------+
```

Rejected: a (drops focus protection, a non-redundant loss under the operator's line; D's pick, D dissent stands: b adds a shared CSS string and an open-but-invisible state); c (keeps the reported string); d (identical file bytes and name on every site); e (package redesign for every site and still no Tab-out close; B's pick, B dissent stands: e keeps Escape and outside-click close). Q2 b rejected: a split keeps a fixed script on grouped sites (A, B, C, D).

### Session signposts that bind this leaf (issues/chart/menu-script/forks/signposts.md, Taken, A's picks under full autopilot)

- 3a: replace a fragile or duplicated part with one simpler part that does the same job; a doc, test or check that encodes the defect is changed with the fix, not kept as a proof.
- 4a: fix the producer; every change to what blocks is the operator's. This leaf adds no blocking check and changes no rubric pass rule.
- 6a: fix forward; no leaf migrates live networks; the leaf names and proves on a fixture the path that carries its fix to a built network.
- 7a: for an internal fact, one named record wins and every other place derives from it (the reserved group `name`, LR-2). <!-- leaf review C D4 -->
- N6: anonymize any client name or domain in fixtures (the leaf's test packages are synthetic).

### Exclusions

- Fixed chrome hook markup (`site-menu`, `menu-icon`, `menu-label`, `site-nav`, `site-nav-group`) stays unchanged (issues/chart/menu-script/CHART.md Off route).
- The #503 kept list (head order, robots.txt, loc-only sitemap, skip link, breadcrumbs, carriers, token names, 16-hex hashes, declared faces) stays unchanged.
- Pooled renderer versions 1.5.0 to 1.11.3 and their older menu script variant stay frozen; pooled sites are not package sites.
- No live network, consumer repo or deployed site is touched; republish and deploy stay the existing lanes.

## Standing design

Installed path: /home/ivan/.claude/skills/chart-issues/assets/standing-design.md

Interpretation for this leaf:

- Every test is the proof of a numbered done-criterion. Criteria 2 to 5 are browser behavior no smaller test shows, so they run in headless Chromium through the existing `launchTestBrowser` harness and loopback static serving that `package-menu.test.ts` and `package-nav-groups.test.ts` already use; no new runner or fixture factory. Small synthetic test packages written inside the tests (or as committed fixtures beside the existing `test/fixtures/site-nav`) are test input, not machinery.
- New behavior shows one deliberate break turning its test red: the leaf removes the new stylesheet rule once and sees criterion 3's check fail. <!-- leaf review B LR1 -->
- Criterion 5's test package shows the closed menu's list in the flow with `.site-menu::details-content { content-visibility: visible; display: block }`; `.site-menu:not([open]) > ul { display: block }` alone does not show the links in Chromium 153 (readiness proof 5). <!-- leaf review D L5 -->
- Criterion 7 is observed with `bun .claude/skills/dev-render-satellite/test/record-expectations.ts` (no drift between source and the new frozen version) and a diff of existing `renderers/<version>/` and `test/fixtures/renderer-expectations/<version>.json` against the base. <!-- leaf review B LR1, C D1, D L1 -->
- Tests that assert the removed scripts' presence, text or Escape/focus-leave behavior for the current version are outdated expectations: they are changed with the reason "scripts removed by #623, menu-behavior Taken". Tests pinned to frozen versions keep their expectations.
- No model runs in this leaf and nothing paid runs. Two model-facing texts change: the `site-design.md` Constraints sentence (decision 4) and `SITE_PACKAGE_RULES` (reserved `name`, printed by `_shared/scripts/context-build.ts`). No recording pins either text: the only content pin is `rubric_blob` on the rendered-review rubric, which this leaf does not edit (LR-1), and `record-homepage-chain.ts` copies `site-design.md` into a run-local consumer without a hash. Both edits add renderer facts and change no pass rule or output contract, so existing recordings stay valid and none is redone. <!-- leaf review D L2 -->

## Leaf architecture

Owned surfaces:

- `.claude/skills/dev-render-satellite/scripts/site-package-render.ts`: `packageMenuHtml` returns only the `details.site-menu` markup; `packageNavLinksHtml` returns only the `nav.site-nav` markup; `packageNavLinksItemsHtml` adds the shared `name` attribute to each `details.site-nav-group`. The JSDoc of both functions states the markup is script-free and why.
- `.claude/skills/dev-render-satellite/templates/styles.ts`: `packageStylesheetLines` adds the one rule of binding decision 3, next to the existing `.site-menu > summary` lines.
- `.claude/skills/dev-render-satellite/scripts/render-sites.ts`: `RENDERER_VERSION` bump; then `bun .claude/skills/dev-render-satellite/scripts/freeze-renderer.ts` writes `renderers/<new>/` and `test/fixtures/renderer-expectations/<new>.json` (observed working at charting in a throwaway worktree).
- `.claude/skills/_shared/libraries/site-design.ts`: one exported constant holds the reserved group `name` value; `site-package-render.ts` reads it, and the `SITE_PACKAGE_HEADER` line of the package rules text names it as reserved for the renderer. <!-- leaf review C D4, D L8 -->
- Docs: `dev-render-satellite/SKILL.md` (overview, `{{{nav_links}}}` paragraph, checklist line), `dev-render-satellite/kit/quickref.md` Chrome line, `design-satellite-homepage/subroutines/units/site-design.md` Constraints (decision 4 sentence beside the renderer-owned hooks lines). The rendered-review rubric stays unchanged (LR-1). <!-- leaf review C D2 -->
- Tests: `test/package-menu.test.ts`, `test/package-nav-groups.test.ts`, `test/package-freeze.test.ts`, `test/site-package-render.test.ts`, `test/run-render-sites.test.ts`, `_shared/libraries/page-measure.test.ts` (`PKG_MENU` built by calling `packageMenuHtml`, LR-5). <!-- leaf review D L7 -->

State the change alters, and who relies on it:

- Menu and group markup without script: `_shared/libraries/page-measure.mjs` `captureMenuOpen` (opens and closes by the summary, Tab-walks inside the open menu, JS-off leg) and `captureNavGroupsOpen` (sets `open` itself) rely only on native toggling, which stays. Neither capture leaves a `:focus-visible` element outside the panel's `details` while it measures an open panel (LR-4, read 2026-11-14: `page-measure.mjs` lines 1472 to 1477 focus the summary and Tab until the last menu link; `captureNavGroupsOpen` sets `open` by eval). Criterion 9 proves it on new-version output. <!-- leaf review D L4 -->
- `test-audit-satellite-network/scripts/verify-rendered-review.ts` `measuredStateFailures` enforces tap-close, toggle focus and the JS-off pair; unchanged behavior.
- `checkPackagePagesRender` uses the same emitters, so its output follows automatically.
- Built sites: `render-sites.ts` `resolveRendererVersion` keeps a site's recorded version unless a `renderer_upgrade` intent names it; criterion 6 proves that path for the new version on a fixture.
- Open for the plan: `test/render-frozen-nav.test.ts` and `test/package-desktop-nav.test.ts` may assert current-version script output; check each against criterion 1 and change only current-version expectations.
- Known test-runner interaction (charting, 2026-11-14): run in one `bun test` call together with `run-render-sites.test.ts`, the Playwright files fail with `ENOENT … uv_cwd` because a run-render-sites test removes its working folder; each passes alone. Run the browser test files on their own when proving criteria; do not change unrelated tests for it.

Interfaces (literal):

- Group name: one short generic lowercase word on every `details.site-nav-group`, the same on every site, held in one exported constant in `site-design.ts`; Open for the plan: the exact word.
- Rule: hides `details.site-menu[open] > ul` and `details.site-nav-group[open] > ul` with `visibility: hidden` when `:focus-visible` is on an element outside that `details`; exact selector text Open for the plan inside decision 3's property.
