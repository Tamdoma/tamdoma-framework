# Design: home-rebind-repair

## Binding decisions, verbatim

From issues/chart/renderer-home-bindings/forks/home-bindings.md, Taken:

A's pick under full autopilot, 2026-11-04, not operator words.

- 1a. For the home source only, `<title>` (`<headline> | <Brand>` as today's shape), og:title and the `page.title` h1 come from the parsed sidecar headline; a package home route without a valid sidecar halts `INPUT_MISSING`; non-home pages, nav labels, breadcrumbs and JSON-LD are unchanged. Decided by 2a. Rejected 1b.
- 2a. `PAGE_KIND_BINDINGS.home` gains one optional renderer-owned `{{{display.lines}}}` collection rendering the sidecar's 0-3 lines; new designs place `{{page.title}}` as the visible cover headline and `{{{display.lines}}}` beside it (unit text, not a save-check requirement, so shipped packages still build); on the 404 fallback the collection renders empty. Decided by B F1 and C R3 (removing the redundant headline binding). Rejected 2b, 2c.
- 3b. Design prep dispatches one rebind repair for a pinned site whose home template holds no `display.lines` binding: the designer moves the hero to `{{page.title}}` and `{{{display.lines}}}` and changes nothing else; it does not count against `DESIGN_REPAIR_ALLOWANCE`. Decided by 2a's repair-route clause (no reading-layer fix exists for literal text, B F3; sun-aesthetic is stuck now) and function over form (works after the sidecar changed). Rejected 3a (fails after a copy change, B F2), 3c (guessing hosts). Cost: one paid designer repair per old package site in the operator's walk when its network's design prep next runs.
- 4a. `:where(section[data-section][style] > .bg-surface-card)` padding plus first/last-child margin resets in `packageStylesheetLines`.
- 5a. Design prep admits every built site with a package below `RENDERER_VERSION` of the network it runs on to `renderer-upgrade.json` (pooled sites excluded). Decided by 2a (a reader fix that never reaches built networks is empty). Standing dissent (B): prefers explicit per-site entries; a later version bump is adopted the same way.
- 6a. Leaf 1 (renderer): 1a, 2a, 4a, one new version frozen after source proofs, expectations recorded with the sidecar in `seed-pins`. Leaf 2 (design): 3b, 5a, unit and repair text, blocked by leaf 1 because the rebind targets bindings only the new version expands and the save check runs that frozen bundle.

Corrections after the final-shape check and leaf review (slots/final-and-leaf-B.md, slots/final-and-leaf-C.md), A's, 2026-11-04, restating 3b and 6a with no new mechanism:
- 3b trigger is state, not a stored marker: design prep evaluates it before request routing and before the allowance block. A built, non-pooled package site whose home template lacks `{{{display.lines}}}`, or carries a text node equal to the current sidecar headline or one of its lines (read through `parseHomeDisplay`), takes one rebind unit whatever its pin, `repairs_used` or pending request; a pending review request stays unconsumed for a later repair with its normal routing and allowance (C D1, B F9, F12).
- The rebind spec carries `cycle` and `repairs_used` equal to the manifest's values and `revision` = manifest revision + 1, so the verbatim copy leaves the allowance count unchanged; ordinary repairs are unchanged (B F8, C D2). A rerun before the save emits the same unit id, not a second one. If the rebind kind needs a spec key, leaf 2 owns the `check-design-instructions.ts` key constants; otherwise it is named through `repair.reasons` (plan's choice).
- Acceptance: a rebind output that still fails the trigger is dispatched again by the next prep run; the standard save check applies like any repair; "change nothing outside the hero" is an instruction, not a new check (C D3, L1). Standing dissent (B F11): a baseline hero-scope check. Rejected: new acceptance mechanism with an undefined hero region. Accepted cost: an off-scope edit that passes the save check is not refused, and a designer that keeps failing is re-dispatched each prep run.
- Leaf 1 owns the fenced `SITE_PACKAGE_RULES` blocks in both instruction files, regenerated verbatim; leaf 2 owns only the prose around them (B F10, C L2).
- A missing sidecar halts `INPUT_MISSING` naming `04-content/home-display.json`; an invalid one surfaces `HOME_DISPLAY_INVALID` from `parseHomeDisplay` unchanged (C L3).
- No committed recording replays the changed design inputs (homepage-chain keeps only `s1-display-copy`; later stages are hand-written packages), so no paid re-capture and empty grants (B F13, C L5).

Signposts carried (issues/chart/renderer-home-bindings/forks/signposts.md, Taken): 2a reading-layer fix with the pin-bump consequence stated; 5a frozen bundles never edited, framework code, instructions and framework fixtures only, no client `.spec`; 6a one new renderer version; never widen what passes.

Standing design: /home/ivan/.claude/skills/chart-issues/assets/standing-design.md. Interpretation here: bug fixes shown failing on the base; proofs run the real renderer, freeze, expectation and design-prep code on framework fixtures; writer (unit text) and checker (binding set) share one rule; these leaves change design-model inputs, but the affected homepage-chain stages use hand-written packages and only `s1-display-copy` stays recorded, so no paid re-capture and no grant; keep the recorded display-copy stage and its inputs unchanged; hand-written rebind fixtures prove routing and checking, not a paid designer rebind.

## Leaf architecture

Owned surfaces:
- `.claude/skills/design-satellite-homepage/scripts/design-prep.ts` (upgrade block: admission of built package sites below `RENDERER_VERSION`; the rebind trigger ahead of request routing and the allowance block, reading the sidecar through `parseHomeDisplay`; `SiteUnit`/`siteHandoff` spec values for a rebind);
- `design-satellite-homepage/scripts/check-design-instructions.ts` spec key constants, only if the plan marks the rebind with a spec key instead of `repair.reasons`;
- `subroutines/units/site-design.md` and `subroutines/repairs/site-design-repair.md` (hero shape; rebind scope), outside the fenced rule block owned by `SITE_PACKAGE_RULES`;
- the existing design-prep and design-instruction tests where proof cases land, chosen by the plan; rebind outputs in tests are hand-written packages.

Consumers of the changed state: `render-sites.ts` `resolveRendererVersion` reads `renderer-upgrade.json` (site_ids membership); `verify-network.ts`, `check-chrome-set.ts`, `photo-gate.ts` resolve versions the same way (C: no break); manifests' `repairs_used`; the homepage-chain fixture and its recordings.

Exclusions: renderer code and bindings (home-display-render); client networks; the allowance value itself.

Open for the plan: whether the rebind is named by a spec key or by `repair.reasons`.
