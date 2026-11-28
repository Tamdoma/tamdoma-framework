# Merged notes: brand-break-at-save (A, C; 2026-11-25)

## Q1. How a mid-word brand break becomes known at save

- (a) phone header measure gains the word-split rule as a judged field; `measuredStateFailures` judges it, so save check and review refuse through one judge (A,C). Reason: objective defect with one right answer; phone eval already embeds `JS_LABEL_LINES` and discards the word fragments (C); save already measures all four widths through the judge (A,C); the 4c cost (paid re-record) does not exist (Q3) (A,C). Cost: `page-measure.mjs` edit changes `measurementIdentity`, live networks recapture and re-review once, as header-fit 2a accepted (A,C); one judge line, one rubric sentence (`rendered-satellite-review.md` phone header rule), one `SITE_PACKAGE_RULES` clause, one save-check fixture case (C).
- (b) keep the gap: rejected (A,C). One phase late (repair allowance spent, `design-blocked` fallout in the intake) and no written rule governs the model catch: the rubric's phone rule names only `brand_clipped`, `overflow_x_px`, `toggle_visible` (C).
- (c) CSS or renderer rule: rejected (A,C). No brand hook; a second partial definition (A); refuses one cause (renderer `overflow-wrap: anywhere` inherited by text roles, package `word-break`, soft hyphens, `<wbr>`), and a successful reset turns a break into overflow (C).

Evidence: page-measure.mjs `EXPR_PHONE_HEADER`, `isBrand`, `labelLineList`, desktop `broken_labels` walk (A,C); measured-state-failures.ts phone branch has no word-split line (A,C); pinned-renderer-check.ts measures four widths (A,C); rendered-satellite-review.md phone header rule (C); renderers/1.19.0 text-role `overflow-wrap: anywhere` (C). A's free probe: the desktop word rule on brand text of 19 committed case pages at 360/390 found 0 breaks on 36 chromed measures and found a forced break on 30 of 36 (misses: logo-only nav-wrap brand, two distinct-15 sites the injected selector did not narrow).

Pitfalls: hand-written header in the proof -> real package through the real save CLI (A); the brand's two shapes (pooled first anchor, package text outside the menu) -> reuse the brand node set the phone measure already builds for clip (A,C); renderer's inherited `overflow-wrap: anywhere` as cause the designer cannot fix -> measure the fixtures first (C) [A: the package owns header CSS and can set `overflow-wrap: normal` on its brand, so the refusal stays answerable; the rule line says so]; `hyphens: auto` / soft hyphen / `<wbr>` counted as a split -> counted, accepted for short authored strings, rule line says so (A,C); SVG-only brand measures zero, correct, stated (C); landing order -> measure, judge, rubric line and re-derived recordings in one leaf (C).

## Q2. Which phone text the rule counts

- Brand plus every shown phone chrome control, toggle label included, through the existing `labelLineList` set and its `shown` filter (A,C). Reason: one definition at every width; #863's long labels sit on the toggle (A,C). Cost: brand walk adapted from the clip walk; none on fixtures (42 phone captures record `label_lines: []`, `overflow_x_px: 0`) (A).
- Brand only: rejected (A,C), a two-tier rule for one defect.

Pitfalls: closed-menu links and visually hidden labels -> existing `shown` and size filters, reused not bypassed (C); rule wording "shown phone controls" (C).

## Q3. How recordings follow the field

- Re-derive in place, no model call (A,C). Reason: the field is zero on every committed case, so no recorded judgment can change (A,C); replay is mechanical and never re-runs the session (C); precedents a904c2db53, 641c9751a4, stub/distinct-15 `re_derived` 2026-11-25 vs photo-carry/nav-wrap re-recorded where the rule reached content (A,C). Capture-only: serve committed dist trees and re-run `captureSite` as `build-review-cases.ts` already does (C). Cost: case captures and each `recording/files/` mirror refreshed together, `seeded-files.json` hashes, `re_derived` block, `rubric_blob` re-bind, builder gate asserts zero (A,C).
- Paid re-record under 3b: rejected (A,C). Buys no enforceable honesty, a re-roll can contradict `case.yaml` expected results (nav-wrap) (C).
- Hybrid re-derive of "captures that matter": rejected, peers share the seeding byte-equality (C).

Evidence: A's free `build-review-cases.ts --case nav-wrap` run at b401e29b9c exited 0 and drifted 6 files (manifest `measurement_hash`, `prior-review.json`, four peer header captures gaining `label_lines: []`): committed cases already lag the builder (A). check-unit-outcome-proof.test.ts replay steps and `re_derived` schema (A,C); verify-rendered-review.ts `requireMeasuredJudged` peer exemption (C).

Pitfalls: re-deriving before proving zero -> builder gate asserts zero before any copy lands (C); hand-typed `"stub": true` peer captures -> capture peers for real (C); PNG raster drift -> copy what capture produces, consistency is case-vs-mirror in one commit (C); rubric pin -> same leaf (A,C); hand-patching -> regenerate through the builder (A).

## Open questions raised

- Q4 (C): should the desktop count include the brand too? C: yes by the same argument, widens the leaf. A: yes, as one shared count helper inside `JS_LABEL_LINES` both expressions call, which replaces the desktop's own loop (one definition, not two scopes).
- Q5 (C): should the field name offenders (`{text, fragments}` list) rather than a count? A: keep the count; a list changes the landed desktop contract, its judge and its tests for a message gain, and a header holds two or three texts.
- (C, recorded only) does a `SITE_PACKAGE_HEADER_FIT` refusal consume the design repair allowance; periodic full rebuild of distinct-15.

## Where slots differ

- Q1 pitfall: C would fix the renderer's inherited wrap in the same change if it causes splits; A treats it as package-answerable.
- Q5: C list, A count.
