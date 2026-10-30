# Fork notes, slot A: nav-contract (written before reading B or C)

## Q1
- Pick 1a. Reason: one renderer-owned list hook (`nav.site-nav`) gives packages a desktop form that works in every browser with no script, measures find it by contract, and phones keep the proven disclosure plus its Escape script. Cost: a new frozen renderer version; links appear twice in the DOM (the hidden copy is display:none, so out of the tab order and accessibility tree); a package can show both at once, which review must catch.
- 1b rejected: browser-gated (::details-content is Baseline 2025: Chrome 131, Safari 18.4, Firefox 143), older browsers keep the box; links of a closed details forced visible is an unusual AT state; no contract hook, so the variety still rests on CSS tricks the lane is not told about.
- 1c rejected: package-written disclosures lose the renderer's Escape/focus-leave behaviour and give the measures no stable toggle hook (the #497 failure class).
- Evidence: better-than-training, site-package-render.ts packageMenuHtml/expandPackageBindings, site-design.ts checkPackageRender (HEAD 654f303d19, 2026-10-29); practitioner, NN/g Pernice and Budiu 2016 "Hamburger Menus and Hidden Navigation Hurt UX Metrics" (179 users, hidden nav worse on desktop than on phones, via smartinsights.com summary 2026-10-29) and Adrian Roselli 2016 "Avoid the Hamburger Menu for Desktop Layouts" (adrianroselli.com, read 2026-10-29); better-than-training, web-features explorer details-content (Firefox 143 2025-09-16, Safari 18.4 2025-03-31).
- Pitfalls: both forms visible at desktop (measure reports it, Q2); nav_links on phone hiding the toggle (existing toggle_visible rule fails it); older pinned sites (unchanged output, old hooks still matched).
- Extra question: none.

## Q2
- Pick 2a. Reason: measures the defect directly (a wrapped bar, a broken label, overflow, no visible nav) instead of a row count that conflates rails and wraps; removes the rows-0 empty pass by naming `collapsed` vs `none`. Cost: new measured fields and a verifier change; measurement identity moves, so captures re-run once.
- 2b rejected: keeps rows 0 as a pass and misses the mid-word label break.
- 2c rejected: the #497 site-2 defect shows screenshot-only judgment misses real wraps at volume.
- Evidence: better-than-training, page-measure.mjs EXPR_HEADER_FIT, verify-rendered-review.ts measuredStateFailures rows>1 (B's run in the map: `["rows is 4"]`), rubric line 74.
- Pitfalls: rubric and verifier drift (one rule, verifier is the code copy, rubric quotes it); old captures carrying `rows` (measurement identity forces recapture).
- Extra question: none.

## Q3
- Pick 3a. Reason: things not drawn per site come out identical by construction (map, C); a three-value field with one mixed-network check is the smallest draw a checker can see. Cost: a directions schema field and one checker rule.
- 3b rejected: models converge on one default without a draw (#500 itself: 10 of 10 the same).
- 3c rejected: same as 3b, weaker.
- Pitfalls: a two-site network forced to differ is fine; a form the package ignores (rendered review cannot see the assignment) — the save check can confirm `{{{nav_links}}}` presence for top-bar/side-rail and absence-or-hidden is CSS, so only presence is checkable.
- Extra question: should the side rail be a distinct form at all, or just styling of the inline list (it is styling; the field names the intent for the design model).
