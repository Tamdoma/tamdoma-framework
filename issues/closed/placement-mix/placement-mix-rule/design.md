# Design: placement-mix-rule

## Binding decisions, verbatim

From issues/chart/satellite-layout-spread/forks/placement-mix.md, Taken (A's pick under autopilot, 2026-10-21):

- Q1 1a: the reviewer no longer fails a site pair on equal placement-type sets; the `photo` finding stays for concrete photo defects; the producer chooses placements by page fit and varies them across sites where pages allow, with no claim that a mix rule is enforced. Producer and reviewer text state the same rule. Rejected 1b (a new gate whose collisions are not shown to matter, unsatisfiable for small photo counts without extra scope rules). Reason: removes a rule with no repair route and no shown value; the layout pair rules already enforce visible distinctness.
- Standing dissent: C holds 1b (the vary goal becomes guidance only).

Excluded here: variant assignment and pool size (issue variant-spread).

/home/ivan/.akrogon/releases/92dddada7b2d0a1b37fcb3b1bce9993d535bb62b/skills/chart-issues/assets/standing-design.md

Interpretation for this leaf: the change is rule text read by model agents; no script changes behavior, so no new test is written (a test asserting prose would be a vanity test). Proof is the diff read against the criteria in review. `verify-rendered-review.ts` `mergeReviewFindings` keeps halting `PHOTO_REPAIR_REQUIRED` on any `photo` finding; its fixtures that use a "placement mix repeated" failure string are test inputs for that halt and may stay or be reworded to a concrete defect.

## Leaf architecture

Owned surfaces:

- `.claude/skills/test-audit-design-impeccable/subroutines/phases/rendered-satellite-review.md`: the Step 3 "Photos" paragraph and the Step 4 `photo` finding row.
- `.claude/skills/dev-render-satellite/subroutines/phases/photo-gate.md`: the "Placement agent instructions" bullet on varying placements.

Consumers: the rendered-review worker (test-rendered-satellite-batch dispatch of the reviewer phase) and the photo-gate placement agent read these files at run time. Open for the plan: whether any other skill text (search `.claude/skills` for "placement mix") restates the set rule.

Exclusions: `verify-rendered-review.ts` and its halt; layout pair rules; any path under `issues/`.
