# Rebuttal C to client-link-rule-merged.md

1. Evidence against B's Q1-A (the writer decides, verify enforces "not every page"). Writers never see the site. `write-satellite-batch/SKILL.md:3` gives each forked worker one page or one dilutor choice, and `prepare-briefs.ts` writes one brief per slug, so no writing session knows how many sibling pages already linked the client. The site-level rule can then fail only after every page is written. The repair is to strip a link a writer judged useful in order to reach a count, which B's own Q1 pitfall forbids ("Do not silently delete evidence to achieve a percentage"). A pre-writing subset is the only place the site constraint can hold before prose exists. B's option B concedes this ("earlier review") and rejects it only because today's planner hashes slugs. That is an argument for a relevance pick in the planner, not for moving the decision to the writer.

2. Evidence against A's "allow zero per site with a network floor". The allocator runs once per site (`network-plan.ts:692-722`) and the only cross-site state is `networkAnchorUsedSoFar`. A network floor needs either a final pass that adds links to already-planned sites, or a per-site minimum. The second is the floor of 1 in C's Q3. The merge should record that A's floor and C's floor are the same mechanism unless A adds the extra pass.

3. The Agreed section drops B's split. Line 19 says #76 and #77 "leave this fork for a new fork". A and C proposed one fork for both. B proposed two forks (its Q5 and Q6) and three leaves (L1 to L3, `client-link-rule-B.md:104`). One fork or two is an operator choice and should appear as a question, not as agreed.

4. F2 tags the authored-footer re-emission at `render-page.ts:170` as (A,B,C). B found it. C only said the extraction at `:42-66` goes dead once the plan has no footer position. A did not mention it. Tag it (B).

5. The Q1 pitfall "B's rule gives no floor, so a site could end with zero links. (C)" is not from C. C wrote blind and did not see B's rule. C's floor argument was against zero-link sites in general and belongs under Q3, where it already sits. Drop the C tag on that pitfall or tag it as the merge's inference.
