# Fork notes C: menu-behavior

## Q1 · What replaces the two fixed renderer scripts, and which behavior survives?

### Pick: b (native plus the one renderer CSS rule)

Reason: it removes both fixed executable strings (476 + 1,122 bytes) and keeps the one keyboard behavior with a standards claim on its purpose: an open overlay panel never covers the item keyboard focus has moved to (WCAG 2.2 2.4.11, map M8). One-open survives natively through `details name`. Escape-close and outside-click close are given up: every user still has a close path that needs no script (summary by click, tap, Enter or Space, reachable by Shift+Tab), and Escape is an APG pattern, not a WCAG requirement for an activation-opened disclosure (M8). The rule fails safe: a browser without `:has()` or `:focus-visible` gets option a, never a broken menu.

Costs given up: Escape dismiss and its focus return; outside-click dismiss for mouse and touch; close state on focus leave (the panel hides visually while `[open]` remains, and reappears when focus returns to the summary). Net part count still drops: two scripts out, one ~140-byte rule in.

Exact rule I tested (leaf writes and proves its final form):

```css
body:has(:focus-visible) :is(details.site-menu[open]:not(:focus-within) > ul, details.site-nav-group[open]:not(:focus-within) > ul) { display: none; }
```

### Rejected

- a Native only. Rejected for one gap: a keyboard user who tabs out of an open overlay panel leaves it painted over the newly focused item, the 2.4.11 failure shape (M7, M8). Option b closes exactly that gap for one rule, so a's extra simplicity buys little. a remains the built-in fallback of b on older browsers.
- c Keep both scripts. Rejected: it keeps the exact strings #623 reports and overrules the operator holding a network at its approval gate, for no gain.
- d Local script file per site. Rejected: identical bytes under an identical content-hashed name, and source-code search indexes JS files as well as inline text (M10). It pays a new asset pipeline and a new request to keep the reported harm.
- e Popover. Rejected: it buys back Escape and outside-click, but still does not close on Tab-out, so the 2.4.11 gap needs b's rule or acceptance anyway; it replaces the `details.site-menu > summary` hooks every package stylesheet, the measure and the rubric bind to, and built networks cannot take it without new packages (M9). Largest cost, partial gain.

### Evidence

- Tier 1, direct local run by C, 2026-11-14. Playwright Chromium 153.0.8010.12 via `launchTestBrowser` (`_shared/libraries/browser-owner/index.mjs`) and loopback `serveStatic`, scratch pages under `/tmp/claude-1000/` (deleted after), menu-only and groups-only pages carrying the exact rule above and script-free markup in the emitted shapes. Results: mouse click on the summary opens, panel visible (summary focused, not `:focus-visible`, rule dormant); mouse reopen still visible; Escape and a click on plain paragraph text leave it open and visible (both stated losses confirmed); Enter on a Tab-focused summary opens; Tab through both links keeps the panel visible; Tab past the last link to the first main link leaves `open=true` with panel `display:none`, and `elementFromPoint` at the main link's centre returns the link itself (not covered); Shift+Tab back lands on the summary (hidden links are out of the tab order, same landing as today's script, which closes on focus-out) and the panel shows again; Tab forward re-enters the first link. Groups behaved the same, and opening the second named group closed the first (`name` exclusivity, no script).
- Tier 2, inspected repo source, 2026-11-13 to 14: `templates/styles.ts` `packageStylesheetLines` already carries renderer CSS lines (`.site-menu > summary`, the `:focus-visible` outline) with the package stylesheet last; `packageMenuHtml` and `packageNavLinksHtml` both emit the panel as a direct `> ul`, so one selector reaches both; the renderer is the only script source on a package site (`SITE_PACKAGE_SCRIPT`, map M2).
- Tier 3, named outside sources via map-merged (read 2026-11-13): `<details name>` one-open and its browser floor (MDN, caniuse, about 93% global); APG disclosure navigation and APG issue #2261 (Matt King) on Escape not being WCAG-required for that example; WCAG 2.2 Understanding 2.4.11 on focus obscured by content that stays after focus moves.
- Tier 4, model knowledge (no source read): `display:none` removes the hidden panel's links from tab order and the accessibility tree, so the hidden state reads as closed to keyboard and AT navigation while `[open]` and the summary's expanded state still say open. This mismatch is asserted from platform behavior, not observed with AT.
- What the Chromium run cannot prove: Safari (tap does not reliably focus a summary, and its `:focus-visible` heuristic for touch and external keyboards is unobserved here), Firefox (`:has()` and `name` are documented as supported, not run), and any screen reader's reading of the `[open]` plus `display:none` state. In each unproven browser the failure direction is toward option a, not toward a stuck or unusable menu.

### Pitfalls, and what removes each

- P1 Package CSS fights or overrides the rule. The package stylesheet ships last (`packageStylesheetLines`), and desktop forms style `.site-menu > ul` as a visible inline bar. The tested selector is high-specificity and `[open]`-guarded, but only real packages prove it. Removed by: leaf browser tests against fixture packages in both shapes (phone overlay menu, desktop inline form, grouped dropdown), reusing the existing `package-menu.test.ts`, `package-nav-groups.test.ts` and desktop-nav harnesses. A package that defeats the rule degrades to a, except a desktop form that renders its list from an open menu, which is the case those tests must name explicitly.
- P2 Rendered-review capture interplay. `captureNavGroupsOpen` sets `open` itself and `captureMenuOpen` Tab-walks; if a `:focus-visible` element outside the nav lingers during a capture, the rule hides the panel being measured (M6). Removed by: running the `page-measure` suites in the leaf and, if a capture does trip it, clearing focus in the capture setup, recorded as a measure change rather than discovered later as false `hidden_links`.
- P3 Shift+Tab cannot re-enter the last panel link directly (observed, Tier 1): from page content it lands on the summary, then Tab re-enters forward. Not a regression against today, where the script closes the panel on focus-out and reverse tab also lands on the summary. Removed by: recording it in the leaf's flipped browser tests so it is the named contract, not a later surprise.
- P4 State mismatch, `[open]` while invisible (Tier 4). Removed by: nothing fully inside CSS; accepted as the cost line. If the operator wants an AT pass (VoiceOver or NVDA) before accepting, that is an extra proof nobody can run in this repo's harness today, and handoff should say unproven rather than imply tested.
- P5 The rule is itself one shared CSS string in every site's stylesheet. Its marginal findability is small: the selector names only hooks (`site-menu`, `site-nav-group`) already printed in every page's HTML and renderer CSS lines already shared (M11, Tier 2). Removed by: keeping the rule to one generic selector with no comment and no invented class or variable name.
- P6 Mixed input: a user tabs out (panel hides), then reaches with the mouse for where a panel link was. Removed by: nothing; refocusing the summary restores the panel. Rare, self-recovering, accepted.

### Questions the fork does not ask

- XQ1 Which hiding property is the contract: `display:none` (tested), `visibility:hidden`, or hiding `::details-content`, given some package stylesheets animate panels and use `::details-content` desktop tricks (M7)? The leaf should pick one and prove it on packages that animate the open panel, since an animated panel reappearing on refocus may replay its animation.
- XQ2 Is one screen-reader pass (any named AT plus browser pair) required before the `[open]`-hidden state ships, or is it accepted unproven by name? The fork silently assumes visual behavior is the whole contract.
- XQ3 When a stylesheet already ships a site's own focus-leave handling in future (packages cannot carry script, but a package could copy this CSS trick with other selectors), does the renderer rule stay the single owner, or do packages learn they may replace it? Signpost 7a wants one named record per internal fact; the design instructions should state the rule is renderer-owned like the scripts were.

## Q2 · Same answer for the phone menu and the desktop nav groups?

### Pick: a (same answer)

Reason: the harm, the mechanism and the proof are one. Both scripts are fixed strings from the same file, both panels are a direct `> ul` under a `<details>`, both can paint as overlays over focused content (phone drawer or sheet, desktop dropdown), and my Tier 1 run showed the one tested rule behaving identically on both shapes. The only asymmetry is inherent to option b's wording, not a different answer: groups additionally get the shared `name`, because a single menu has no one-open behavior to replace.

Cost: groups lose Escape even though desktop keyboard users are the more likely Escape users. Accepted under Q1 for both, for one contract a package author and the measure only learn once.

### Rejected

- b Different answers. Rejected in each split I can name: popover for desktop groups only re-imports Q1e's hook break for half the chrome and still lacks Tab-out close; keeping a script (inline or file) for either surface keeps a fixed executable string and fails #623 on that subset; native-only for groups with the rule only on the phone menu leaves the smaller, but identical, 2.4.11 shape on desktop dropdowns (my group leg: tabbing from the last group link lands on the next group's summary, exactly where the previous panel can cover it). Two contracts double the test matrix over one rule.

### Evidence

- Tier 1, same C run as Q1 (2026-11-14): groups page, opening G2 closed G1 by `name` alone; keyboard open, Tab through G1's links with the panel visible, Tab out to G2's summary hid G1's panel (`display:none`, `open` still true), Shift+Tab returned to G1's summary with the panel visible.
- Tier 2, map M7 (2026-11-13): packages style both hook sets, and the design brief invites dropdown, mega-panel and flyout forms for groups; overlay geometry is not phone-only.
- Tier 2, map M6: neither capture distinguishes the surfaces' close behavior today (`captureMenuOpen`, `captureNavGroupsOpen` both drive the native toggle), so one answer keeps one capture contract.

### Pitfalls, and what removes each

- P1 Some pages carry both surfaces in one DOM with one hidden per width; the tested rule cross-hides: focusing inside the visible nav hides the other surface's open panel. Harmless while the other surface is `display:none` by breakpoint, and the rubric already fails a desktop `form: both`. Removed by: the leaf's captu
...[truncated 497 chars]