# Design: package-layout-repair

## Binding decisions, verbatim

### Review render (issues/chart/satellite-review-render/forks/review-render.md, `## Taken`; A's autopilot picks, not operator words)

**Q2 (A's pick).** The rubric files `design` when the finding's evidence names the package file or selector (template, chrome.html, site.css) causing a P1 failure on a package site; wrong words stay page_content or chrome, a bad photo entry stays photo, and a defect owned by anything else (renderer menu script, measurement) or with no identified owner stays page_content, the operator stop. `heading` is dropped from the design finding (schema, parser, reason `${url_path}: ${failure}`). The design-request merge runs at any site count; variety pairs only at two or more. Halt order and request `source` unchanged. Reason: the route already exists; only the rubric and one site-count guard block it. Rejected: all page_content to design (copy reaches a worker that cannot edit it), a separate layout request or allowance, hand-written requests. Dissent: B keeps that verify should write design requests before the content/photo stop; A keeps the stop first because the copy fix forces a verify rerun that writes the same requests, and every stop keeps leaving no output.

### Locks carried

- Operator values (INTAKE.md Source: operator 2026-10-27T19:03Z, verbatim): "Always lean towards removing code and removing bloated overengineered subsystems if that helps resolving the problem and making things faster, cheaper and better quality."

Excluded: decisions Q1 and Q3 (owned by package-chrome-measure and responsive-photos); locks B-frozen and B-built (no renderer change here).

## Standing design

/home/ivan/.claude/skills/chart-issues/assets/standing-design.md. Interpretation: criteria 1-4 are proven at the verify script boundary over temporary network fixtures with hand-written review files (negative and edge inputs are allowed), and criterion 1's second half through design-prep's existing repair path. Criterion 5 is the writer-checker rule. The reviewer's instructions state the same ownership rule verify routes on, and no live model run is needed, because verify routes on `kind` alone. A pooled site's design finding keeps today's blocked-row behavior.

## Leaf architecture

Owned: `.claude/skills/test-audit-design-impeccable/subroutines/phases/rendered-satellite-review.md` (Step 2 and Step 3 design rule and findings table), `.claude/skills/_shared/libraries/site-review.schema.json` and `.claude/skills/_shared/libraries/satellite-review-records.ts` (ReviewFinding and parseFinding: `heading` dropped from design), `.claude/skills/test-audit-satellite-network/scripts/verify-rendered-review.ts` (designFindings reason text, the design-request merge and its request/blocked writes running outside the `siteIds.length >= 2` block, with the variety findings read only inside it), their tests.

- Consumer of the request: `design-satellite-homepage/scripts/design-prep.ts` reads `reasons` from `design-review-request.json`. It is unchanged and was checked to need only `reasons`.
- `mergeVarietyFindings` takes the variety findings and the design findings. Open for the plan: how the one-site path calls the same merge with no pairs (an empty findings value or a split), without a second merge rule.
- Existing review files that still carry `heading` must parse. Open for the plan: confirm the parser ignores the extra key.
- Excluded: halt reordering (B's standing dissent, not adopted); request `source` rename; measurement changes (package-chrome-measure).
