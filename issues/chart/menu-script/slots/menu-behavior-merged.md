# Merged notes: menu-behavior

A, 2026-11-14, after menu-behavior-A/B/C/D.md. Tags name the slots whose own notes hold the line.

## Q1 options

- a Native only, shared `name` on groups (D pick; fallback for b in unsupported browsers (C)). Fewest parts, hooks unchanged, built networks take it by upgrade, matches the report's own expected behavior text (D). Cost: Escape, outside-click and focus-leave close all lost; a keyboard user tabbing past an overlay panel has focus under it, the WCAG 2.2 2.4.11 shape (A,B,C,D). D: state that loss to the operator.
- b Native plus one renderer CSS line (A, C pick; D fallback). Removes both scripts, keeps "panel never covers the focused item" for panels styled on the `> ul`, hooks unchanged, built networks take it by upgrade. Cost: Escape and outside-click close lost (A,B,C,D); panel is hidden while `[open]` stays true (B,C,D), an AT mismatch asserted from platform behavior, not observed (C); after Tab-out a mouse click on blank content shows the panel again (A,D); it hides only the `> ul`, so a package that paints the overlay on `details[open]` itself or a sibling backdrop still covers focus (B measured a constructed counterexample, D); it is one more fixed renderer CSS line, small marginal findability because it names hooks already in the HTML (C) vs a rarer selector than the script it replaces (D).
- c Keep both scripts (rejected A,B,C,D): keeps the reported exact-snippet findability.
- d Local script file (rejected A,B,C,D): identical bytes and content-hashed name on every site.
- e Popover (B pick; rejected A,C,D). Keeps Escape and outside-click close natively, invoker focus return, one-open for siblings, works with JS off (B measured, Chromium). Cost: Tab-out does not close (A,B,C,D); new hooks, so every package stylesheet, both captures, the rubric and the design brief change, and built sites cannot take it without a package redesign, so the reported 172 sites keep the string (A,C,D; B: a deliberate package update before opting in); needs Firefox, Safari/iOS and AT observations (B).

## Q2

- a Same answer for both surfaces (A,B,C,D). Any split keeps one fixed script on grouped sites or doubles contracts.

## Evidence

- Local Chromium 153.0.8010.12 via `launchTestBrowser`, 2026-11-13/14, scratch pages deleted: four independent runs of b-shaped rules (A `visibility`, B `display`, C `display` with `:not(:focus-within)`, D `visibility` with `html:has`): mouse open visible; keyboard Tab through links visible; Tab past last link hides, `open` true, focused item not covered (`elementFromPoint`, B,C); Shift+Tab lands on the summary and shows the panel; mouse click on summary in the hidden state closes it (B,D); Escape and outside click leave it open (A,C,D). B2: overlay on `.site-menu[open]` itself still covers focus. B3: popover behavior as listed under e. Not proven by any run: Safari tap focus, Firefox, AT, real package CSS (A,B,C,D).
- W3C Understanding 2.4.11 (updated 2026-06-15): persistent content risks hiding focus; passes when it collapses on focus leave or a key hides it; fails only when the focused item is entirely hidden (B,D).
- APG disclosure navigation calls Escape necessary under 1.4.13; normative 1.4.13 covers hover/focus triggers; APG issue #2261 records Escape not WCAG-required there (B,C,D). So Escape is convention; 2.4.11 is the conformance point (D).
- Practitioners: Roselli (2019, updated 2024): JS still required beyond show/hide (D); Scott O'Hara (2025-03-14): popover has no focus-out dismissal by design (B,D); Knowbility, Alicia Evans (2020-03-26): panels covering controls after focus moves behind them are the problem, keep keyboard dismissal (B).
- `templates/styles.ts` `packageStylesheetLines` already ships fixed renderer CSS lines with the package stylesheet after them (C,D).

## Pitfalls and what removes each

- Tests encoding Escape/focus-leave flip with the fix; `run-render-sites.test.ts` asserts zero non-JSON-LD scripts in new-version output, stopping a later re-add (A,C,D).
- `name` value collides with a package's own `details`: a short generic value plus a line in the package rules text (D).
- Docs and `PKG_MENU` hand copy go stale: changed in the same leaf (C,D).
- New version without upgrade leaves built sites unchanged: leaf names `renderer-upgrade.json` + `run-sites.ts --upgrade` and proves it on a built fixture site (B,C,D).
- Under b, package CSS out-ranks or bypasses the rule: browser tests on fixture packages in phone overlay, desktop inline and grouped dropdown shapes (A,C).
- Under b, overlay painted outside the `> ul`: one sentence in the design brief (`design-satellite-homepage/subroutines/units/site-design.md`) that the open panel's covering styles sit on the panel list, and that a panel stays open until its toggle is used (D X1, applied to b's gap by A). Text only, no check.
- Under b, captures may trip the rule if a `:focus-visible` element outside the nav lingers: run the `page-measure` suites in the leaf; clear focus in capture setup if needed (C).
- Under e, new markup breaks CSS and captures; Chromium-only evidence misses Safari/AT (B).

## Open questions raised

- Hiding property: `display:none` vs `visibility:hidden` vs `::details-content`, including animated panels (C XQ1).
- Is an AT pass required, or is the `[open]`-hidden state accepted unproven by name (C XQ2, B R7)?
- Renderer stays the single owner of the rule; design text says so (C XQ3).
- Does "functionality preserved" require the exact focus-leave trigger (B U1)? Is the 2.4.11 loss under a accepted (D X2)?

## Where slots differ

- A, C: b. D: a, because b adds a distinctive CSS string and an open-but-invisible state. B: e, because a and b lose working dismissal routes; e's package redesign is the price.
