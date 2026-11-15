# Map A: menu-script (#623)

Written blind, 2026-11-13, before reading map-B/C/D. Framework HEAD 1ad01e58c0.

## Findings

- F1 Reproduces at HEAD. `dev-render-satellite/scripts/site-package-render.ts` `packageMenuHtml` appends a fixed `<script>` after `details.site-menu` (Escape closes and refocuses the summary, focus leaving closes). Same literal in the frozen `renderers/1.17.2/render.js` (newest frozen version; `render-sites.ts` `RENDERER_VERSION = "1.17.2"`). Tier: better-than-training, inspected code.
- F2 Same failure class, second literal: `packageNavLinksHtml` emits a longer fixed `<script>` inside `nav.site-nav` whenever a nav entry has children (one-open groups on `toggle`, Escape close, focus-leave close). This is likely part of the report's "10 sites carry other variants". It belongs in this chart: same file, same mechanism, same fix.
- F3 No per-site input reaches either literal. The only per-site part of the chrome markup is the menu label and items.
- F4 Who relies on the behavior: `dev-render-satellite/test/package-menu.test.ts` (Playwright via `launchTestBrowser`: opens natively, Escape closes and returns focus, focus leaving closes; summary clickable with script disabled); `package-nav-groups.test.ts` (asserts the script text contains `site-nav-group`, and a browser case over groups); `package-desktop-nav.test.ts`, `menu-photo-release.test.ts` (pinned 1.13.1, stays), `package-freeze.test.ts`, `site-package-render.test.ts`. Docs: `dev-render-satellite/SKILL.md` ("zero-JS except one inline menu Escape/focus-leave handler", and a line saying the menu script is the only non-JSON-LD script, which is already wrong because of F2), `kit/quickref.md` Chrome bullet. `_shared/libraries/site-design.ts` `SITE_PACKAGE_SCRIPT` forbids scripts in model-written package files only, so the model cannot take this behavior over.
- F5 Model-owned CSS targets this markup: package CSS styles `details.site-menu`, `summary`, `[open]` (quickref: "package markup and CSS own the header, footer and menu layout; `{{{nav}}}` supplies the native `<details>` menu toggle"). Any change of element or attribute names breaks every package's menu CSS.
- F6 Delivery path to built networks: a renderer change ships only as a newly frozen version (`freeze-renderer.ts` refuses an existing `renderers/<v>/render.js`). Built sites keep their recorded `renderer_version` from `07-build/build-record.json`; `resolveRendererVersion` upgrades only sites listed in `<network>/00-network/renderer-upgrade.json` (`{to_version, site_ids}`), via `run-sites.ts --upgrade`. That path exists; whether it is proven on a built-network fixture for a chrome-markup change is unchecked.
- F7 CSP: `csp/scripts/write-policy.ts` sets `script_src_inline: true` for website projects; no satellite `_headers` CSP found (low confidence). Removing scripts cannot break a CSP; adding an external script file would add a request.
- F8 Outside, accessibility: W3C APG Disclosure Navigation example (https://www.w3.org/WAI/ARIA/apg/patterns/disclosure/examples/disclosure-navigation/, read 2026-11-13) treats Escape-closes-and-refocuses and focus-leaving-closes as required, citing WCAG 1.4.13. Adrian Roselli (accessibility practitioner; "Link + Disclosure Widget Navigation", 2019, and "Disclosure Widgets", 2020) adds Esc handling to his disclosure nav and says native details/summary "mostly" do the disclosure job; Evinced's component guide says native disclosures do not close on Escape. Model knowledge, to verify: WCAG 1.4.13 text covers content shown on hover or focus, not on activation, so a click-opened `<details>` without Escape likely still passes 1.4.13 strictly; the APG treats it as needed anyway.
- F9 Outside, native replacements. `<details name="...">` gives one-open groups natively (Chrome/Edge 120, Safari 17.2, Firefox 130; Chrome developer docs "Exclusive accordion", read 2026-11-13). `popover="auto"` with a `popovertarget` button closes on Escape, light-dismisses on outside click and returns focus to the invoker on keyboard close (MDN "Using the Popover API", read 2026-11-13); MDN does not say Tab-out closes it. No native Escape for `<details>` exists.
- F10 Outside, footprint. Vendor SEO sources (Search Engine Land "Private blog networks: a great way to get your site penalized"; seojuice "template footprint") say identical cross-site code is one signal among several; Google publishes no code-matching rule (SpamBrain, Dec 2022 link spam update). Model knowledge: public source-code search engines (for example PublicWWW) index HTML and let anyone find every site containing an exact snippet, so a renderer-unique 477-byte string lets anyone holding one site list the others. A standard native pattern (`<details>`, `popovertarget`) is shared by millions of unrelated sites and does not single out this renderer. That distinction (renderer-unique vs standard-shaped) is the one #503 already used for its kept list.

## Forks

- Q1 What replaces the two scripts?
  - 1a Native only, no script: menu stays plain `<details>`; nav groups get `<details name="site-nav">` for one-open. Removes both literals, both script tests and the docs exception. Loses Escape-close and focus-leave-close on both. Smallest diff, fewest parts; CSS contract unchanged.
  - 1b Native popover menu: `<button popovertarget>` + `<ul popover>`; Escape, focus return and outside-click close become native; nav groups use `details name`. Keeps most of the behavior with zero script, but changes the markup every package's CSS targets (F5), so every package writer instruction, quickref, checks and rendered-review captures change, and Tab-out no longer closes. Needs a browser proof per engine the tests run.
  - 1c Keep a script but vary it per site (seeded identifiers or statement order). Keeps behavior, keeps an executable renderer-unique structure, adds a variation mechanism to maintain. Rejected in my view: obfuscation that a structure match still finds; more parts.
  - 1d Keep the behavior in one external hashed asset file. Same bytes on every site, so the same content hash and file name on every site; worse footprint. Rejected.
  - A leans 1a: removing over adding, CSS contract unchanged, and what is lost (Escape and focus-leave close on a click-opened menu) is a convenience that native Enter/Space on the summary covers; it is not a WCAG 1.4.13 failure strictly read (F8, model knowledge to verify). Cost: departs from the APG example. 1b is the "keep functionality" choice with a much larger blast radius.
- Q2 Does the grouped desktop nav script go too? A: yes, same class (F2); `details name` keeps its one-open behavior, so only Escape/focus-leave is lost.
- Q3 How does the fix reach the network the operator is holding at network-human-gate and others? Options: a new frozen renderer version plus the existing `renderer-upgrade.json` per-site upgrade and rebuild (A leans; proven on one built fixture network in the leaf), or new networks only.

## Practitioner questions

- Does any package CSS or rendered-review rule depend on `[open]` closing on Escape (motion-probe, page-measure capture flows press keys)? Check `test-audit-design-impeccable/kit/scripts/lib/motion-probe.mjs` and `page-measure.mjs` key presses.
- Are other renderer-unique fixed strings left after this (for example the JSON-LD shape, skip-link text)? #503 kept list is locked; anything else found is recorded only.
- Does removing JS change the rendered-review "no JS errors" probe (`page-measure.mjs` `PROBE_SNIPPET`)? It injects its own script; unaffected.

## Pitfalls

- P1 Editing the frozen 1.17.2 bundle: refused by freeze; the fix ships as a new version (1.18.0).
- P2 Tests encoding the removed behavior (`package-menu.test.ts` Escape case, `package-nav-groups.test.ts` script text) must change with the fix, not block it (signpost 3a).
- P3 SKILL.md and quickref sentences promising the handler must go in the same leaf, or the writer agents keep being told a handler exists.
- P4 Under 1b, every in-flight package's CSS silently stops styling the menu; that is why 1b needs a contract migration and a writer-instruction change.
- P5 A later "add the Escape handler back" request would reintroduce the literal; the leaf can leave a SKILL.md line saying chrome carries no script and why.

## External operations

None outside the repo. A local Playwright Chromium run through the existing `launchTestBrowser` (package-menu test machinery) proves native behavior for 1a (`details name` exclusivity) or 1b (popover Escape and focus return). Free, local.

## Proposed split

One leaf, framework: new frozen renderer version with both scripts removed (or replaced per Q1), tests and docs updated, upgrade path proven on one built fixture network. No dependency.
