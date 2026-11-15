# Menu behavior

## Question

### Q1 · What replaces the two fixed renderer scripts (the `site-menu` script in `packageMenuHtml` and the grouped desktop nav script in `packageNavLinksHtml`), and which current behavior survives?

Today both add, over native `<details>`: Escape closes and refocuses the summary; focus leaving closes (which also closes on a click on non-focusable content outside); the nav script also keeps one group open at a time. Options:

- a Native only. Remove both scripts; `details.site-nav-group` gets one shared `name` for one-open. Loses Escape close, focus-leave close and outside-click close on both.
- b Native plus a short renderer CSS rule. As a, plus one rule in the renderer stylesheet (`templates/styles.ts` `packageStylesheetLines`) that visually hides an open menu or group panel while keyboard focus (`:focus-visible`) sits in page content outside that nav (via `:has()`), so a panel never covers the focused item (WCAG 2.2 2.4.11). Escape and outside-click close are still lost. Needs a real browser observation.
- c Keep both scripts unchanged and close #623 as accepted.
- d Keep the behavior in one local script file the renderer emits per site instead of inline.
- e Replace the markup with the Popover API (`button[popovertarget]` + `[popover]` list): Escape and outside-click close native, Tab-out does not close, package CSS hooks change.

### Q2 · Do the phone menu and the desktop nav groups get the same answer?

- a Same answer for both.
- b Different answers (name which and why).

### Carries

- Session signposts (issues/chart/menu-script/forks/signposts.md Taken 1a-7a): remove whole failure classes; fewer parts win; replace a fragile or duplicated part with one simpler part doing the same job ("the same job" is the reported expected behavior and the live outside behavior; a doc, test or check that encodes the defect changes with the fix); fix producers before adding checks, and every change to what blocks is the operator's; fix forward, each leaf names and proves on a fixture the path that carries its fix to a built network.
- Operator 2026-11-12, whole session: "The goal is to always do more with less, even if it means removing redundant and overcomplicated part of the system that creates issues. But the functionality shouldn't be sacrificed, only if it's redundant."
- Operator 2026-11-13: "yes, run everything you need to. Chart everything you need to. I told Yalepest about the forms, don't worry about it. Find the best solution for the future."
- #503 decision (issues/chart/renderer-output-signatures/forks/output-signatures.md Taken): kept list (head order, robots.txt, loc-only sitemap, skip link, breadcrumbs, carriers, token names, 16-hex hashes, declared faces) is not reopened.
- Map: issues/chart/menu-script/slots/map-merged.md.

## Findings

Full record: slots/menu-behavior-{A,B,C,D}.md, slots/menu-behavior-merged.md, slots/menu-behavior-rebuttal-{B,C,D}.md, slots/menu-behavior-final-shape.md, slots/menu-behavior-final-check-{B,C,D}.md.

- Research, better-than-training: four independent local runs in the repo's Playwright Chromium 153.0.8010.12 via `launchTestBrowser` (A 2026-11-13; B, C, D 2026-11-14; scratch deleted). Without script, Escape, outside click and Tab-out all leave a `<details>` menu open (B, D). `<details name>` gives one-open with no script (C, D). A b-shaped CSS rule hides an open list panel after Tab-out with `open` still true; the focused item is the top element at its centre when the overlay sits on the list (B, C); Shift+Tab lands on the summary and shows the panel; a mouse click on blank content after Tab-out shows it again (A, D). When the overlay is painted on `details[open]` itself, the rule hides the list but the empty full-screen shell still covers focus and intercepts clicks (B, C measured; worse-looking than a, where the links stay visible). Popover: Escape, outside-click close and invoker focus return native, Tab-out does not close (B).
- Research, better-than-training: W3C Understanding 2.4.11 (updated 2026-06-15): content persisting after focus leaves risks hiding focus; passes when it collapses on focus leave or a dedicated key hides it; fails only when the focused item is entirely hidden (B, D). APG disclosure navigation calls Escape necessary under 1.4.13; normative 1.4.13 covers hover/focus triggers, and APG issue #2261 records Escape not WCAG-required there (B, C, D).
- Research, practitioner: Adrian Roselli (2019, updated 2024): JS is still required beyond show/hide (D). Scott O'Hara (2025-03-14): popover has no focus-out dismissal by design (B, D). Knowbility, Alicia Evans (2020-03-26): panels covering controls after focus moves behind them are the problem (B).
- Research, footprint: PublicWWW and NerdyData search page source by exact snippet (A, C, D); PublicWWW's home page (read 2026-11-14) describes "HTML, JavaScript, CSS and text in page source" and does not say linked stylesheet files are indexed, so the marginal findability of a renderer CSS line is unmeasured (D).
- Package population: the repo holds no model-written package stylesheet with a positioned menu. The four `.claude/workspaces/seo/satellite-network/test/fixture-network/sites/site-1..4` sites that paint `position: fixed; inset: 0` on `.site-menu[open]` are pooled renderer 1.11.3 output with `details > nav` markup, not packages (B, C, D). The share of built packages that paint the overlay on the list vs the root is unknown; it can be measured only on a consumer's built package stylesheets.
- Charting observations, 2026-11-14, framework HEAD 15b0555a5b, bun 1.4.4, local, no identity, no cleanup needed: `bun test --timeout=60000 ./.claude/skills/dev-render-satellite/test/run-render-sites.test.ts` 20 pass (includes "renderer_upgrade intent is recorded and applied"); `./.claude/skills/dev-render-satellite/test/package-menu.test.ts` 2 pass and `./.claude/skills/dev-render-satellite/test/package-nav-groups.test.ts` 7 pass (Playwright Chromium via `launchTestBrowser`); `bun .claude/skills/dev-render-satellite/scripts/freeze-renderer.ts` at RENDERER_VERSION 1.17.2 printed `HALT: RENDERER_VERSION_FROZEN … bump RENDERER_VERSION` and wrote nothing. Limits: run together in one `bun test` call, the two browser files fail with `ENOENT … uv_cwd` because a run-render-sites test removes its working folder before Playwright loads; each passes alone. The observations prove the existing upgrade, browser-test and freeze machinery at HEAD, not the new version's output.

## Taken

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

### Corrections after leaf review (A under full autopilot, 2026-11-14, slots/leaf-review-{B,C,D}.md; recorded in the fork's Taken):

- LR-1 (C D2, A's reading): the rendered-review rubric is not edited. Its only script line (`rendered-satellite-review.md` line 69, "a defect owned by anything else (the renderer menu script, a measurement)") stays true: the rubric reviews sites at every renderer version, and built sites at 1.12.0 to 1.17.2 keep the script until upgraded. Editing it would also trip the `rubric_blob` pin on all four rendered-review recordings for no judgment change. Decision 7's "the rubric line naming the renderer menu script" is dropped.
- LR-2 (C D3, D4; D L3): the reserved group `name` value is one exported constant in `_shared/libraries/site-design.ts`, read by both `packageNavLinksItemsHtml` and the package rules text (signpost 7a). Criterion 8 covers the rules text.
- LR-3 (D L6): added to decision 5's stated losses: an inline desktop menu whose `details` is open (opened at phone width, then the window widens or rotates) hides its whole list once keyboard focus moves into page content; a mouse click or focus back on the summary shows it again.
- LR-4 (D L3, L4): decision 6's capture clause is closed at charting. `captureMenuOpen` focuses the menu's own summary and tabs only until its last link, so focus stays inside the menu `details`; `captureNavGroupsOpen` sets `open` by eval and focuses nothing; each state is its own page load. Criterion 9 states the observable result; `page-measure.mjs` is not owned and not changed.
- LR-5 (D L7): the `page-measure.test.ts` `PKG_MENU` hand copy is replaced by a call to `packageMenuHtml` (standing design: a test reads the source, never keeps a hand copy).
- LR-6 (D L8, A's reading): decision 4's sentence stays in `site-design.md`, beside its existing renderer-owned hooks lines (88 and 89), which already describe hooks the package may style. The reserved `name` is a rule and joins the `SITE_PACKAGE_HEADER` line of the rules text, which already names `details.site-nav-group`. Each fact has one home.

### Charting observation, 2026-11-14 (A)

- `freeze-renderer.ts` success path: in a throwaway detached git worktree of framework HEAD 15b0555a5b (node_modules symlinked), `RENDERER_VERSION` set to 1.17.3, `bun .claude/skills/dev-render-satellite/scripts/freeze-renderer.ts` printed "recorded expectations for 1.17.3" and "froze renderer 1.17.3 … (5 closure files, bun 1.4.4)", exit 0, and wrote `renderers/1.17.3/{render.js,closure.json,runtimes.json,assets}` plus `test/fixtures/renderer-expectations/1.17.3.json`. Cleanup: `git worktree remove --force` and `git worktree prune`; the folder is gone and `git worktree list` shows no entry; the real checkout is unchanged. Limits: froze unchanged source; proves the freeze and expectation recording path, not the new version's output.
- Leaf review observations, 2026-11-14, HEAD 15b0555a5b, bun 1.4.4, local: `bun test --timeout=60000 ./.claude/skills/_shared/libraries/page-measure.test.ts` 47 pass; `page-measure.mjs` lines 1472 to 1477 focus the menu summary and Tab until the last menu link; rendered-review recordings pin the rubric by `rubric_blob` (`.claude/workflow/scripts/check-unit-outcome-proof.test.ts` rubric pin), and no recording pins `site-design.md` or `SITE_PACKAGE_RULES`. Slot D measured in Chromium 153 that a closed `details` shows its list only through `::details-content` (slots/leaf-review-D.md L5). Limits: no capture ran on output carrying the new rule.
- Handoff-review observation, 2026-11-14, HEAD 0d1b788387: `bun test --timeout=60000 ./.claude/skills/design-satellite-homepage/test/site-package-rules-context.test.ts` 5 pass (the rules text prints once in the designer's default and repair contexts). Limits: existing print path only.
