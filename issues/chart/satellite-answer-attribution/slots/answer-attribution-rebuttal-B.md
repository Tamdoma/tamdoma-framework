# Slot B disagreements: answer-attribution

## B1. Reject the graph-wide client-host prohibition

The defect is unsupported attribution. A client URL in a legitimate provider entity or citation is not an authorship claim. Parsing hosts improves matching accuracy but does not make the prohibition valid. Remove the affected Answer properties and legacy author node, then audit that contract. The positive proof must preserve a legitimate client URL outside those roles, not merely a client name inside prose.

Evidence: operator, `INTAKE.md` Scope, 2026-10-29, limits the outcome to authors/URLs the schema cannot support and automatic client binding. Better-than-training, [Google structured-data Content guidelines](https://developers.google.com/search/docs/appearance/structured-data/sd-policies#content), accessed 2026-10-29, require truthful representation and affiliation. They do not prohibit a truthful client connection. The existing `.claude/skills/arch-discover-page-schema/templates/local-qa-question-detail.json` identifies the specific unsupported bindings, inspected 2026-10-29.

## B2. Package scope and pooled inclusion are not competing options

The final scope comparison misstates my position. My D3 explicitly includes pooled entries. Package status determines applicability, while pooled status describes how the site enters this audit. Evaluate every audited package local_qa site's own artifacts, including pooled sites, at every renderer version. There is no B/C disagreement on pooled inclusion unless C also intends to include nonpackage sites.

Evidence: better-than-training, my previously returned `answer-attribution-B.md`, Q3 D3, 2026-10-29. `.claude/skills/test-audit-satellite-network/scripts/audit-core.ts:1788` selects local_qa payload entries without establishing a package boundary, inspected 2026-10-29. Package scoping and inclusion of all applicable payload entries must both be explicit.

## B3. A shared expert is not itself a reason to reject truthful attribution

I reject adding conditional expert attribution in this repair because current inputs lack per-answer provenance. I do not reject a real, visibly credited author because that author connects multiple sites. Keep that distinction in the decision's reason. A future attribution contract could support truthful client authorship without contradicting this repair's fixed omission contract.

Evidence: operator, `INTAKE.md` Scope, 2026-10-29. Better-than-training, [Google structured-data Content guidelines](https://developers.google.com/search/docs/appearance/structured-data/sd-policies#content), accessed 2026-10-29, prohibit misrepresented affiliation rather than shared affiliation. My opening rebuttal B5 and fork-note Q1 O2 already make this distinction.

## B4. Match the exact site-scoped author ID, not any suffix

The merged pitfalls propose matching an `@id` suffix, and the audit wording says any `#answer-author` node/reference. Limit removal and rejection to the legacy ID formed from this site's base URL. A different entity's URL ending in the same fragment is not the node being repaired. Recursive traversal can find nested Answer nodes without broadening the author-node identity rule.

Evidence: better-than-training, `.claude/skills/arch-discover-page-schema/templates/local-qa-about.json:16` defines the exact `{{site.base_url}}#answer-author` ID. `.claude/skills/dev-render-satellite/scripts/site-dist.ts:363` already collects removed IDs for exact reference stripping. Both inspected 2026-10-29. My Q2 R5 recommends the exact legacy node, with unrelated nodes preserved.
