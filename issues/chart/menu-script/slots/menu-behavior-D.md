# Fork notes D: menu-behavior

Slot D, blind, 2026-11-14. HEAD `1ad01e58c0`. My own position. I read the fork's Question and Carries only.

## Q1 · What replaces the two scripts, and which behavior survives?

### Pick: a (native only, shared `name` on the nav groups)

Reason:

- It is the only option that leaves no renderer-owned behavior string on the page and adds no part. Both emitters shrink to markup.
- The Carries line defines "the same job" as the reported expected behavior and the live outside behavior. The report's expected behavior names this option: "the menu keeps working through native `<details>` with no script".
- The hooks do not change, so existing packages keep working and a built site can take the fix by renderer upgrade.
- What survives: open and close by the toggle, with JavaScript on or off, which is all the rendered review checks (map M6). One group open at a time survives through `name`.

Cost, stated in full because it is a real loss and not a redundant one:

- Escape no longer closes either menu.
- A click outside no longer closes either menu. A desktop dropdown stays open until its own toggle is used or another group is opened.
- Focus leaving no longer closes. A keyboard user who opens a full-screen phone menu and tabs past its last link has focus under the panel. They must Shift+Tab back to the toggle. This is the WCAG 2.2 2.4.11 risk (E4). It also reaches desktop keyboard users at high zoom, who get the phone layout.
- This loss should be stated to the operator in the handoff, since their line is "functionality shouldn't be sacrificed, only if it's redundant".

### Rejected

- b (native plus a renderer CSS rule). It works in Chromium for the one job it targets (E1), and it is my fallback if the 2.4.11 loss is refused. I reject it as the first pick for four reasons.
  - It adds a new fixed, distinctive string to every site's stylesheet, in a chart whose purpose is to remove one. The selector is far rarer on the web than the script it replaces.
  - It creates an "open but invisible" state. The toggle still reports open while nothing shows.
  - Measured side effect: after tabbing out, a mouse click on blank page content makes the panel reappear over the page, because no element is `:focus-visible` any more (E1).
  - It hides only the `> ul`. Anything else a package styles on `[open]` (a backdrop, a changed header) stays visible with no panel. It also has to out-rank every package's own rule.
- c (keep both, close #623). Leaves the string that lets anyone holding one site list the others across clients (map M10). The operator is holding a network approval over it.
- d (one local script file per site). Same bytes on every site, and the content-hashed file name becomes identical too, so the match moves into a URL (map M10). It also adds a file and a request per site.
- e (Popover API). Keeps Escape and outside-click close with no script, but it is a different project: new hooks, every package stylesheet, both capture functions, the rubric and the design brief change. A built site cannot take it without a new package, so the 172 reported sites would keep the string. Tab-out still does not close (map M9).

### Evidence

- E1. better-than-training, measured 2026-11-14 in the repo's Playwright Chromium 153.0.8010.12 through `launchTestBrowser`, viewport 390x844, scratch page with a fixed-position menu panel and an absolute group panel. Rule tested, exactly:
  `html:has(:focus-visible) details.site-menu[open]:not(:focus-within) > ul, html:has(:focus-visible) nav.site-nav:not(:focus-within) details.site-nav-group[open] > ul { visibility: hidden; }`
  - Mouse click on the summary: opens, panel visible, summary focused without `:focus-visible`. A following click on blank content leaves it open and visible.
  - Keyboard (Tab to the summary, Enter): opens, panel visible. Tab reaches both menu links with the panel visible.
  - Tab past the last menu link: panel hidden at once, `open` still true. Same result when the menu was opened by mouse and left by Tab. Same result for a nav group.
  - Mouse click on the summary while hidden: the menu closes (`open` false).
  - Shift+Tab back from page content: focus skips the hidden menu links and lands on the summary, where the panel shows again, still open.
  - Tab out, then a mouse click on blank content: the panel reappears over the page (`open` true, visible, focus on `body`).
  - Not proven by this run: Safari, where a tap or click may not focus the summary; Firefox; any screen reader; real package CSS; touch input. `:has()` support in older browsers is model knowledge (Chrome 105, Safari 15.4, Firefox 121), and a browser without it simply never hides the panel.
- E2. better-than-training, measured 2026-11-14 for my map, same Chromium, no script: Escape, outside click and focus leaving all leave the menu open. Two groups sharing `name` are exclusive.
- E3. better-than-training, MDN browser-compat-data `html/elements/details.json` (https://github.com/mdn/browser-compat-data/blob/main/html/elements/details.json), read 2026-11-14: `name` in Chrome 120, Safari 17.2, Firefox 130.
- E4. better-than-training, W3C Understanding 2.4.11 (https://www.w3.org/WAI/WCAG22/Understanding/focus-not-obscured-minimum.html), read 2026-11-14: content that persists after focus moved away "is at risk of failing this criterion by obscuring the item with focus". It passes when the content collapses on focus leave or by a key such as Escape. The criterion fails only when the focused item is "entirely hidden".
- E5. practitioner, W3C APG task force, Disclosure Navigation Menu example (https://www.w3.org/WAI/ARIA/apg/patterns/disclosure/examples/disclosure-navigation/), read 2026-11-14: calls Escape "necessary" under 1.4.13. The normative 1.4.13 text covers hover and focus triggers only, and the map (M8, slot B) records APG issue #2261 saying Escape is not WCAG-required there. So Escape is convention, and 2.4.11 is the one conformance point.
- E6. practitioner, Adrian Roselli (2019-04-30, updated 2024-10-02, https://adrianroselli.com/2019/04/details-summary-are-not-insert-control-here.html), read 2026-11-14: "JavaScript will still be required for any interactions or uses beyond hiding or showing content." Confirms no native route keeps Escape on `<details>`.
- E7. better-than-training, inspected code: `dev-render-satellite/templates/styles.ts` `packageStylesheetLines` already writes fixed renderer lines into every package stylesheet (for example `.site-menu > summary { list-style: none; cursor: pointer; }`). So a rule under b would have a home, and would be one more shared line there.
- E8. better-than-training, PublicWWW (https://publicwww.com/) and NerdyData (https://www.nerdydata.com/), read 2026-11-14: both search page source by exact snippet. Not checked: whether either indexes external stylesheet files, which decides how findable a rule under b would be.

### Pitfalls

- P1. A later "menu stays open" report tempts someone to add a script back. Removed by the flipped tests asserting zero non-JSON-LD scripts in new-version output (map, Tests).
- P2. `name` groups every `<details>` in the document that shares the value. Removed by a value no package would use for its own `details`, plus a line in the package rules text. Note the value is one more fixed attribute on grouped sites, so keep it short and generic.
- P3. The docs and the hand copy that describe the handlers go stale (`SKILL.md`, `kit/quickref.md`, `site-design.md`, the rubric line, `PKG_MENU`). Removed by changing them in the same leaf.
- P4. Shipping the new version without the upgrade step leaves every built site unchanged, and nothing marks them stale. Removed by the leaf naming `renderer-upgrade.json` plus `run-sites.ts --upgrade` and proving it on a built fixture site.
- P5. Under b only: the reappearing panel and the open-but-invisible state (E1). Nothing removes them short of a script.
- P6. Under b only: the Chromium run proves nothing for Safari tap focus. If Safari does not focus the summary on tap, the rule is still safe, because it hides only when something outside is `:focus-visible`, but that is reasoning, not a measurement.

### Questions the fork does not ask

- X1. Should the design brief (`design-satellite-homepage/subroutines/units/site-design.md`) tell the package author that a panel now stays open until its toggle is used? One sentence there would steer new designs toward panels that do not cover the whole page or that keep the toggle in view. It is text only and changes no check.
- X2. Is the 2.4.11 loss on a full-screen phone menu accepted by the operator, or does it need a row on the needs sheet? It is the one loss that is a conformance point and not a convenience.
- X3. If b is taken instead, who proves it in Safari and Firefox, and is that proof required before handoff?

## Q2 · Same answer for the phone menu and the desktop nav groups?

### Pick: a (same answer for both)

Reason: one rule for both emitters, and both scripts go. Any split keeps a fixed script on every site with a grouped menu, which is the report again for those sites. The desktop groups also lose the least under native only, because `name` keeps one-open and a dropdown rarely hides a focused item entirely.

Cost: the desktop dropdown is where an ordinary mouse user will notice the change, since it no longer closes on a click outside.

### Rejected

- b (different answers). The only split worth weighing is "native for the phone menu, keep the nav script for desktop dropdowns". It keeps a 1,122-byte fixed script on grouped sites and keeps a second code path and its tests. The reverse split (script on the phone menu) keeps the reported string on every site.

### Evidence

- E2 above: `name` gives one-open with no script.
- Map M2 and M7: the nav script is emitted only for grouped chrome, and the design brief invites dropdowns and mega-panels there.
- E4 above: 2.4.11 fails only when the focused item is entirely hidden, which is the full-screen phone menu case more than the dropdown case.

### Pitfalls

- P7. A mega-panel that covers most of the page behaves like the phone menu and carries the same focus loss. Removed only by the brief sentence in X1 or by option b of Q1.

### Questions the fork does not ask

- None beyond X1 to X3.
