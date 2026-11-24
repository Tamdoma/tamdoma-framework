# page-copy: slot A notes (written before reading B or C)

## Q1 H1 variety in a family (#843)

Makers: meta-tag-generation.md "H1 (P4)" asks each page for its own H1 with no family view, so a planner writing 28 town pages reuses one form (operator item 10). `meta-plan-summary.js` `planViolations` checks title and description duplicates and caps, and never reads `record.h1` although `parseMetaMapping` returns it (meta-mapping.js requires the H1 column). Late sensor: operator review, then 19 rewrites in a later Buffalo round.

Pick: two parts with different owners.
1. Exact duplicate H1s: one line in `planViolations`, `duplicates(record => record.h1, 'META_PLAN_H1_DUPLICATE')`, beside the existing title and description lines. One right answer (identical strings), same helper, no new script.
2. Same form within a family: a rule in meta-tag-generation.md "H1 (P4)" that the planner applies family by family: each member's H1 keeps its main keywords (service and place) and no two members share one sentence form with only the names swapped. This is the planner's (model's) choice; it records nothing extra beyond the H1 table it already writes, and the reviewing seat reads the family's H1 column. A script may compute, per family, H1s that become identical after removing the member's own place and service names, and hand that list to the planner as evidence; it never fails the plan on it, because "same form" has no named one-right-answer source.

Reason: the duplicate line reuses the existing helper (removal-first: no new checker); the form rule moves the decision to the step that makes the H1.

Cost: one line plus one rule; any recorded meta mapping fixture with duplicate H1s turns red (charting grep).

Rejected: (b) a script that fails same-form H1s by token swap: a text-match proxy for a model's choice (standing design). (c) Wait on one-home-per-fact h1-from-seo-plan: the planned H1 already sits in the mapping records `meta-plan-summary.js` reads (opening map B), so no dependency.

Evidence: better-than-training. meta-tag-generation.md "H1 (P4)" 2026-11-23; meta-plan-summary.js `planViolations` and `duplicates` 2026-11-23; meta-mapping.js H1 column parse 2026-11-23. Operator: seed #843 observation (item 10 words).

Pitfalls: the evidence list could be read as a gate by a later step; removed by stating in the rule that it is evidence only. Families span families of different templates; "family" means the template family key the composition uses (template-family-key).

Leaf: `h1-family-rule`, no dependency.

## Q2 links inside the sentence (#844)

Makers: twelve unit subroutines each carry "Insert links from `inputs.internal_links`" with their own link lists and "Minimum N internal links per page" (service-page, industry-page, case-study-page and nine more); writer-brief.md "Real links only" says which links are real but not how they read. The unit step reads as "place these links", so the writer appends standalone lines with the exact `anchor_text` and adds copy about the site's own pages ("X has its own page"). Late sensor: operator items 11 and 12.

Pick: one rule in writer-brief.md beside "Real links only": every required link sits inside a sentence that is about the reader's need, `anchor_text` is a hint the writer may reword, and copy never talks about the site or its pages. Delete the twelve per-unit "Insert links" steps and their minimum counts; `inputs.internal_links` already names which links each page must carry, so the minimum is a second, weaker copy of the same requirement. Whether a link reads naturally is the writer's choice, read by write-review-copy; no script.

Reason: one home for the rule (signpost 1a), and a count rule removed instead of a new sentence check.

Cost: twelve prose deletions and one rule. Recorded writer outputs are model output; a wording change in the brief may reach recorded transcripts that pin brief text, so a charting grep for brief hashes in recordings decides whether any re-record is needed (paid, N5 denied from the door).

Rejected: (b) a script that fails a link on its own line or a phrase like "has its own page": a keyword proxy for a writing judgment. (c) Edit each unit file: keeps twelve copies.

Evidence: better-than-training. writer-brief.md "Real links only" 2026-11-23; `Insert links from` in subroutines/units/*.md (12 files) 2026-11-23. Operator: seed #844 observation.

Pitfalls: some units list link targets in their step (service to location links) that `inputs.internal_links` may not carry; removed by checking that extract-unit-specs fills `internal_links` from the IA for every unit before deleting the per-unit lists (an `Open for the plan:` question if not).

Leaf: `links-inside-sentences`, no dependency.
