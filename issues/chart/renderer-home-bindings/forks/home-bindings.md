# Home bindings and card default

## Question

1. (#547) Where does the home title come from? 1a (rec) the renderer takes `<title>`, og:title and the `page.title` h1 for the home source from the `home-display.json` headline; 1b planner retitle.
2. (#548) How does display copy reach the hero? 2a (rec) one home-only renderer collection `{{{display.lines}}}` (0-3 lines) plus `{{page.title}}` as the visible cover headline; no `display.headline` binding; 2b numbered line slots; 2c headline and line bindings.
3. (#548) How do existing literal heroes move to bindings? 3a deterministic exact-text migration in design-prep; 3b (rec) one design-lane rebind repair per old home template, not counted against `DESIGN_REPAIR_ALLOWANCE`; 3c reader-side conversion of literal text.
4. (#550) Card padding? 4a (rec) zero-specificity default for the photo section's inner card.
5. Which built sites adopt the new version? 5a (rec) design prep admits every built package site of its network below `RENDERER_VERSION`; 5b explicit per-site entries only.
6. Split? 6a (rec) renderer leaf first, design leaf blocked by it.

### Carries

Signposts (forks/signposts.md, Taken): 2a reading-layer fix, repair route only where none exists and a named network is stuck; 5a frozen bundles never edited, no client `.spec` edits by leaves; 6a one new renderer version; never widen what passes.

## Findings

Merged: slots/map-merged.md; rebuttals slots/map-rebuttal-B.md, slots/map-rebuttal-C.md.

- (A,B,C) `site-package-render.ts` `packageHead`, `renderPackagePage`, `expandPackageBindings`: title and h1 come from `source.title`; text bindings are `site.name|page.title`; leftovers halt. `site-dist.ts` `collectSources` never reads the sidecar; `home-display.ts` `parseHomeDisplay` is the boundary parse (headline, up to 3 lines). better-than-training, 2026-11-04.
- (B,C) `network-plan.ts` keeps recorded titles (`snapTitles`, `checkDrift`), so a planner fix never reaches pre-#504 networks.
- (B F1) Numbered slots need a template edit when the line count changes; a collection does not.
- (C R3) After 1a, `{{page.title}}` already prints the headline; a `display.headline` binding would exist only to bind an old literal without a second h1, and `checkPackageRender` refuses two `page.title`.
- (B F2, F3) An exact-text migration fails once the sidecar has changed (the #548 workflow) and text equality is no host contract (nested markup, repeated lines); (C R2) a collection replacing several sibling lines is a structural rewrite, not a text swap. (A) A design-lane rebind repair handles changed sidecars and paraphrase with the existing repair machinery; `design-prep.ts` blocks repairs at `DESIGN_REPAIR_ALLOWANCE = 1`, which this repair kind must not consume.
- (B F7) `renderPackagePage` may reuse the home template for the 404; display bindings must not leak home copy there or stay unresolved.
- (B D5, C F6) `styles.ts` `packageStylesheetLines` has one wrapper default and no card rule; package CSS is appended after defaults.
- (B F4) widening admits unrelated later renderer changes; (C R5) no reader breaks under a wider pin; pooled sites must stay excluded (`SITE_PACKAGE_INVALID`).
- (C R1) The homepage-chain seed must stay sidecar-free (`record-homepage-chain.ts` W2 needs prep to emit display-copy handoffs); package-mode expectations take the sidecar from `test/fixtures/renderer-expectations/seed-pins/` (`record-expectations.ts` `seedPackageSites`).
- (B F5) freeze refuses an already frozen version (`freeze-renderer.ts`), so the renderer leaf proves its bindings on old-shape and new-shape packages before freezing.
- (B F6) JSON-LD WebPage `name` was not inspected; not changed.
- No external operation (B,C).

## Taken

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
