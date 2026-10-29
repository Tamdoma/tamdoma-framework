# Design: anchor-visible-target

## Binding decisions, verbatim

### sameness-rules (issues/chart/satellite-sameness/forks/sameness-rules.md)

#### Taken

A's picks under autopilot, 2026-10-28. Not operator words.

2. #463: Inside captureAnchor, after the viewport is set, the browser picks the first `h2[id]` that passes `checkVisibility({checkVisibilityCSS:true})` as the fragment target, then the existing fresh fragment navigation runs. firstHeadingId stays the job gate. When no h2 with an id is visible, the planned target is measured as today and fails truthfully; no new measured shape. Reason: the browser already knows visibility; no CSS engine in Node; no waiver machinery. Rejected: review waiver for hidden targets (a hidden and a missing element emit the same shape). Dissent (B): an explicit absent-anchor case for the all-hidden page.

Split: six parallel leaves under one issue `satellite-sameness`, no blocked-by.

Ownership here: item 2. Excluded: items 1 (qa-disjoint-draws), 3 (reader-focused-copy), 4 (copy-repair-limit), 5 (content-prune-replan), 6 (contact-form-profiles).

#### Corrections after leaf review (A, 2026-10-28; slots/leaf-review-B.md, leaf-review-C.md, final-check-B.md, final-check-C.md, final-check-2-B.md, final-check-2-C.md; record slots/final-shape.md)

- Item 2 (B,C): the measured anchor keeps `{target_visible, covered_by_pinned}`; no id field; satellite-site-capture.ts unchanged; stored captures refresh through the existing measurementIdentity. Proof uses the existing page-measure browser tests through launchIsolatedBrowser; no Playwright, no harness (A; B dissents).

## Standing design

/home/ivan/.claude/skills/chart-issues/assets/standing-design.md

- Bug fix: criterion 1 is shown red on the base and green after.
- (A, settling B F6) Interpretation of the end-to-end and Playwright bullet: the product under test is page-measure.mjs's own browser measurement. Its existing tests (page-measure.test.ts, satellite-site-capture.test.ts) call captureAnchor through `pageMeasure.launchIsolatedBrowser`, a real browser at the real boundary; that is the smallest check that catches this bug, so no separate end-to-end browser flow is required and the Playwright clause does not apply. Playwright is not added, and no runner or harness is built. B dissents: B wants an explicit Playwright-traced path or a prerequisite leaf.
- Criteria 2-5 are the consequential edge cases; they keep existing behavior and need no red-first.

## Leaf architecture

Owned surfaces: `.claude/skills/_shared/libraries/page-measure.mjs` (captureAnchor and the anchor expressions it evaluates). satellite-site-capture.ts is unchanged (B,C).

State changed and its consumers: the fragment target may differ from the job's planned `anchor_id`; the job record keeps the planned id as the gate and the measured anchor keeps `{target_visible, covered_by_pinned}` (B,C). Consumers: the measured JSON written under `anchor`, and the rendered-review batch reading those two fields. Stored captures refresh through the existing `measurementIdentity`, which hashes page-measure.mjs and satellite-site-capture.ts source into the manifest `measurement_hash` (B); no separate invalidation.

Exclusions: no review-side waiver or not-applicable path; no CSS parsing in Node; verify-rendered-review.ts is unchanged; other capture states are unchanged.
