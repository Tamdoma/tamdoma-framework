# Map D: menu-script

Slot D, blind. HEAD `1ad01e58c0` (2026-11-13). Paths are under `.claude/skills/` unless they start with `issues/`. `R` = `dev-render-satellite`. Facts gathered by three read-only lookups, with the lines my conclusions rest on re-read by me. Outside sources were fetched 2026-11-14.

## Findings

### 1. Reproduction and failure class

- F1. Reproduces at HEAD. `R/scripts/site-package-render.ts` `packageMenuHtml` appends a constant script with no per-site input. Only the label and list items vary. Callers: `renderSitePackage` and `checkPackagePagesRender` in the same file.
- F2. New sites render through the frozen bundle of `RENDERER_VERSION` = 1.17.2 (`R/scripts/render-sites.ts`, `resolveRendererVersion`, `renderSiteRecorded`), and `R/renderers/1.17.2/render.js` holds the same literal (grep count 1). So a source edit alone changes no site.
- F3. Script variant per frozen version (grep over all 48 bundles):
  - 1.0.0 to 1.4.0: no menu script.
  - 1.5.0 to 1.11.3: `document.querySelector("details.site-menu")` variant.
  - 1.12.0 to 1.13.5: the reported `currentScript.previousElementSibling` literal.
  - 1.14.0 to 1.17.2: the same plus the nav-group script.
  This explains the report's "30 sites with no script, 10 with other variants".
- F4. Measured here: the committed fixture `.claude/hooks/tests/fixtures/unit-outcome/rendered-review/distinct-15` (renderer 1.10.2) carries one script md5 on 15 of 15 home pages. The older variant has the same defect.
- F5. Same class, same file: `packageNavLinksHtml` emits a second constant script (about 1.1 KB) inside `nav.site-nav` whenever any nav entry has children. It is byte-identical on every site with a grouped menu. It belongs in this chart: same file, same cause, same fix.
- F6. Same class, not a script: the fixed markup `<details class="site-menu"><summary><span class="menu-icon"></span><span class="menu-label">` is on every page of every package site, and `nav.site-nav` / `details.site-nav-group` on sites with `{{{nav_links}}}`. These hook names are in neither the #503 observation list nor its kept list. See Q3.
- F7. No other fixed executable is emitted. The only other `<script` is JSON-LD (`R/scripts/render-page.ts` `jsonLdBlock`), which differs per page. Package templates may not carry scripts (`_shared/libraries/site-design.ts` `SITE_PACKAGE_SCRIPT`, `SITE_PACKAGE_HANDLER`). No form or third-party JS is emitted.
- F8. No audit catches a shared script. `test-audit-satellite-network/scripts/audit-core.ts` `stripHtml` removes scripts before the overlap check, the structural check hashes tag names only, and the only byte-hash halts are `FAVICON_HASH_SHARED` and `PHOTO_HASH_SHARED`. Low confidence on completeness: the per-check scripts were grepped, not read in full.

### 2. What the scripts add over native `<details>`

- F9. Menu script: Escape closes and refocuses the summary; focus leaving closes. Because a click on non-focusable content fires `focusout` with a null `relatedTarget`, it also closes on click outside (`R/test/package-menu.test.ts` clicks `main` to prove it).
- F10. Nav-group script: one group open at a time, Escape closes and refocuses, focus leaving (and click outside) closes.
- F11. Measured here, Chromium 153, markup without any script: the menu opens by click, then stays open after Escape, after a click outside and after focus moves on. Two `details.site-nav-group` sharing a `name` attribute are exclusive with no script. So `name` replaces one of the nav script's three jobs. The other behaviours have no native `<details>` equivalent.
- F12. `<details name>` support: Chrome 120, Safari 17.2, Firefox 130 (MDN browser-compat-data, `html/elements/details.json`, https://github.com/mdn/browser-compat-data/blob/main/html/elements/details.json). Older browsers ignore the attribute and groups stop being exclusive, nothing else breaks.

### 3. Who relies on the scripts

- F13. Browser tests of the behaviour (fail on removal): `R/test/package-menu.test.ts` (Escape, focus leave), `R/test/package-nav-groups.test.ts` criterion 5. `R/test/menu-photo-release.test.ts` runs the frozen 1.13.1 bundle and is unaffected by a new version.
- F14. Tests of presence or text: `R/test/run-render-sites.test.ts` ("renders all sites...": exactly one non-JSON-LD script containing `menu.open = false`), `package-nav-groups.test.ts` criterion 3 (script inside `nav.site-nav`), `R/test/package-freeze.test.ts` (nav script present; a byte-equality test that strips `<nav class="site-nav">...</nav>`).
- F15. `_shared/libraries/page-measure.test.ts` holds a hand copy of the menu output with the script (`PKG_MENU`). Its assertions are on measure results only.
- F16. The capture and review path does not rely on the scripts. `_shared/libraries/page-measure.mjs` `captureMenuOpen` opens by clicking the summary, closes by tapping it, and repeats with JavaScript off. It never presses Escape. `captureNavGroupsOpen` sets `open` by eval. The rubric (`test-audit-design-impeccable/subroutines/phases/rendered-satellite-review.md`, `menu-open` entry) fails only on tap-close, focus on toggle and the JS-off pair, and says "An open menu may cover page content; that overlap never fails a state entry." Fixtures with no script pass these checks.
- F17. Text that describes the scripts: `R/SKILL.md` (overview, the `{{{nav_links}}}` paragraph, the checklist line), `R/kit/quickref.md`, `design-satellite-homepage/subroutines/units/site-design.md` ("No `<script>` anywhere — menu behavior is renderer-owned"), and the rubric line naming "the renderer menu script" as a defect owner. `R/SKILL.md` already contradicts itself (one handler in two places, two in two others).
- F18. Packages: the design brief tells the model it may build "a dropdown, mega-panel or rail flyout" from `details.site-nav-group`, and a test accepts `details.site-nav-group[open] > ul { position: absolute; z-index: 30; }`. No text says a package may rely on focus-leave closing, but overlay panels are where its absence shows: a panel stays over the page until its toggle is used again.
- F19. No satellite site ships a CSP (no `_headers` or policy in `R` or the satellite deploy path). Low confidence on zone-level headers set outside the repo.

### 4. Accessibility sources

- F20. W3C APG, Disclosure Navigation Menu example (https://www.w3.org/WAI/ARIA/apg/patterns/disclosure/examples/disclosure-navigation/): "Implementing this Esc behavior is necessary to meet the WCAG 2.1 1.4.13: Content on Hover or Focus criterion", and "Moving focus out of the navigation region also closes an open dropdown."
- F21. W3C Understanding 2.4.11 (https://www.w3.org/WAI/WCAG22/Understanding/focus-not-obscured-minimum.html): a component that persists after focus moved away "is at risk of failing this criterion by obscuring the item with focus". It passes when the content collapses on focus leave "or the content can be hidden or collapsed by use of a dedicated keyboard command (for example, the Escape key.)". The normative text of 1.4.13 names only hover and focus triggers, so APG's claim in F20 is stricter than the criterion. Needs judgment, not settled by a source.
- F22. Adrian Roselli, "Details / Summary Are Not [insert control here]" (2019-04-30, updated 2024-10-02, https://adrianroselli.com/2019/04/details-summary-are-not-insert-control-here.html): "JavaScript will still be required for any interactions or uses beyond hiding or showing content." He and Scott O'Hara (2022-09-12, https://www.scottohara.me/blog/2022/09/12/details-summary.html) both warn that find-in-page opens a details menu.
- F23. Popover API: `popover=auto` closes on Escape and click outside with no JS and returns focus to the invoker (MDN, https://developer.mozilla.org/en-US/docs/Web/HTML/Reference/Global_attributes/popover). It does not close when focus leaves (Scott O'Hara, 2025-03-14, https://www.scottohara.me/blog/2025/03/14/popovers.html). Support: Chrome 114, Firefox 125, Safari 17. Its Baseline status was pulled back over an iOS Safari touch-dismiss bug (https://github.com/web-platform-dx/web-features/blob/main/features/popover.yml).

### 5. Footprint sources

- F24. Source-code search engines index inline script text, so the literal is findable by anyone: PublicWWW ("any alphanumeric snippet ... within the HTML, JavaScript, and CSS code", https://publicwww.com/) and NerdyData ("a search engine for website source code", https://www.nerdydata.com/).
- F25. No Google statement names shared code as a detection signal. The spam policies (https://developers.google.com/search/docs/essentials/spam-policies) and the December 2022 link spam post name no signals. No John Mueller or Gary Illyes statement was found: search engines blocked most queries (queries run: "PBN footprints shared code HTML analytics ID theme footprint", "John Mueller PBN same code footprint Google detect network of sites", and five more that returned nothing). The search-engine harm stays an assumption, as the report says. The findability in F24 is real.

### 6. How a renderer change reaches sites

- F26. New sites: bump `RENDERER_VERSION`, run `bun R/scripts/freeze-renderer.ts` (refuses to overwrite a frozen version). `R/test/record-expectations.ts` `verifySourceDrift` fails the merge check when source output differs from the frozen version without a bump. Consumers receive frozen bundles through `framework:update` (inferred from the path rules of `admin-factory-update`, not run).
- F27. Built sites: the pin is per site in `07-build/build-record.json` `renderer_version`. A plain rebuild keeps the old bundle. Only `run-sites.ts --upgrade <file>` (`{to_version, site_ids}`, skill input `renderer_upgrade_path`) moves a site. The satellite runbook says "renderer fixes ride that pin, never a rebuild-only rerun". `design-satellite-homepage/scripts/design-prep.ts` writes an upgrade file by itself, but only when homepage-design prep runs.
- F28. Live sites: `/satellite-republish <network> <site> --confirm`, then the upgrade build, then audit and approval, then deploy through the live cycle branch. `admin-satellite-republish/scripts/republish.ts` does not change the version, so republish without the upgrade file re-renders on the old bundle.
- F29. A renderer version change does not make a build stale (`_shared/libraries/build-record.ts` `INPUT_HASH_KEYS` has no renderer key). Nothing prompts an operator to upgrade.
- F30. Proof state: the upgrade step is tested (`R/test/run-render-sites.test.ts` "renderer_upgrade intent is recorded and applied"), republish is tested, and redeploy of a changed dist is tested. No test runs upgrade, republish and deploy together. The earlier chart claim "Proven on the fixture network" (`issues/chart/form-delivery/forks/satellite-form.md`) belongs to a leaf that was later dropped, and nothing in the tree backs it. Treat the full path as unproven. Whether a republished site must pass approval again was not traced.
- F31. An upgrade from 1.16.1 or older to a new version carries every renderer change in between, not only the script. The earlier chart `satellite-render-defects` required a fresh rendered review after an upgrade for that reason.

## Forks

- Q1. What replaces the two fixed inline scripts?
  - O1. Remove both. Native `<details>` only, with a shared `name` on the nav groups. Zero executable bytes on the page. Same markup hooks, so existing packages keep working and built networks can take it by upgrade. Loses Escape close, close on focus leave and close on click outside (F11). The repo's own review does not require these (F16), but APG and the 2.4.11 guidance do treat them as needed for overlays (F20, F21).
  - O2. Keep the behaviour in one external file per site. The file bytes and the content-hashed file name stay identical across sites, so the footprint moves into a URL. Does not fix the report.
  - O3. Keep the behaviour and vary the script text per site from a seed. More parts, still matchable by structure, and every test of the text becomes a test of the variation.
  - O4. Hand the behaviour to the package: lift `SITE_PACKAGE_SCRIPT` so each site's model writes its own menu script. Bytes differ per site. Adds model-written executable code to every site, a new review surface, and a change to what blocks, which is the operator's.
  - O5. Replace `<details>` with the Popover API (`button[popovertarget]` plus a `popover` list). Keeps Escape, click outside and one-open-at-a-time with no JS (F23). Changes the renderer-owned hooks, so every existing package stylesheet, `captureMenuOpen`, `captureNavGroupsOpen`, the rubric and the design brief change, and a built site cannot take it without a new package. Panels move to the top layer, which constrains dropdown positioning (model knowledge: CSS anchor positioning is not yet in every browser). iOS touch dismiss has a bug history.
  - My pick: O1. It is the only option that removes the string, removes parts instead of adding them, and reaches built networks without touching packages. The cost is a real loss, not a redundant one, so under the operator's "functionality shouldn't be sacrificed" line this fork should be stated to the operator with the loss named. If the loss is refused, O5 for new sites is the option that keeps function with no script.
- Q2. If O1: does the mobile menu and the desktop nav get the same answer? One answer for both (my pick), or keep the nav-group script because overlay panels on desktop are where the loss is most visible (F18). A split answer leaves one fixed script on every grouped site.
- Q3. Are the fixed hook names (F6) in this chart?
  - O1. Out, recorded as a known item next to the #503 kept list. They are short, generic-shaped names and the package contract, the measure selectors and the rubric all bind to them (my pick).
  - O2. In, as a second leaf that makes hook names per-site. Large: it changes the package rules, the measure and every existing package.
  - Either way the chart should say that removing the scripts does not make the chrome markup unique.
- Q4. Do the tests that prove Escape and focus leave get deleted or inverted? Under O1, `package-menu.test.ts` keeps its JS-off test and gains "no script element is emitted", and `run-render-sites.test.ts` asserts zero non-JSON-LD scripts. That turns the fix into a standing rule a later change cannot quietly undo (my pick). No rubric or gate change is needed, so nothing here changes what blocks.
- Q5. Which path does the leaf name for built networks, and how far is it proven? Options: name `--upgrade` plus republish and prove only the upgrade step on a fixture (cheap, matches signpost 6a's wording), or also add the missing combined test of upgrade, republish and changed-dist deploy (F30). My pick: the first inside this leaf, and record the missing combined test as new intake, because it is not specific to this fix.

## Practitioner questions

- Accessibility: does any shipped package cover page content with an open panel? If yes, O1 leaves keyboard users with focus under the panel until they go back to the toggle (F21).
- Find-in-page opens a closed `<details>` menu (F22). With O1 nothing closes it again except its toggle. With the script today it also stays open, so this is not a new loss.
- Footprint: how distinctive is what remains? After O1 the longest shared chrome string is the hook markup in F6.
- CSP: O1 leaves pages with no executable script, so a later strict `script-src 'self'` policy needs no hash or `unsafe-inline` (MDN, https://developer.mozilla.org/en-US/docs/Web/HTTP/Guides/CSP). Model knowledge, not checked: JSON-LD blocks are data and are not executed.
- Search engines: no source ties inline script text to clustering (F25).

## Pitfalls

- P1. Editing source without a version bump and freeze changes nothing on any site (F2), and the drift check will fail the merge.
- P2. Shipping a new version without the upgrade step leaves all 172 reported sites unchanged, and nothing flags them as stale (F29). The leaf must name the upgrade and republish steps in its completion note.
- P3. An upgrade carries every intermediate renderer change (F31). A site built on 1.12 to 1.16 needs a fresh rendered review after the upgrade.
- P4. Sites below 1.12.0 are pooled, not package sites. Whether an upgrade is valid for them was not traced.
- P5. Under O1 a later contributor may re-add a script to fix an "open menu stays open" report. The zero-script test in Q4 is what stops that.
- P6. Under O1, `name` groups every `details` with that name in the whole document. The name must not collide with a package's own `details`.
- P7. Under O4 or O3, the audit has no check for shared script text (F8), so a model copying one script across sites would recreate the defect unseen.
- P8. Under O5, existing packages cannot be upgraded, which leaves the reported networks with the footprint for good.
- P9. The docs in F17 and the hand copy in F15 go stale if only code and tests change.

## External operations a leaf would call

No API, no paid call, no network call. All local:

- `bun .claude/skills/dev-render-satellite/scripts/freeze-renderer.ts` after the version bump. Proven shape: 48 frozen versions exist.
- Playwright Chromium runs inside the existing tests. Proven here: the native behaviour check in F11 ran in the repo's Chromium 153.
- `run-sites.ts --network <id> --upgrade <file>` on a fixture network. Cheapest real observation before handoff: build a fixture site on 1.17.2, upgrade it to the new version, and count non-JSON-LD `<script` in `dist` (expect 0) with the build record showing the new version.
- Not needed by the leaf, optional for the chart: one browser search of PublicWWW for the literal, to see whether live networks are already listed.

## Proposed split

One leaf, `menu-native`: remove both scripts, add the group `name`, bump and freeze the renderer version, update the tests in F13 to F15 and the text in F17, and prove the upgrade step on a fixture. Nothing else depends on it and it depends on nothing.

Separate intake, not this chart: the missing combined test of upgrade, republish and deploy (F30), and the hook-name question if Q3 goes to O2.
