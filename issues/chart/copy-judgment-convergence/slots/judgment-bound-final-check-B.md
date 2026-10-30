# Final-shape check B, round 1

## F12. Unchanged pages can still have unresolved findings

The new scope assumes an unchanged page was judged acceptable. That is false after a findings verdict and an unsuccessful repair.

Concrete state: the first verdict flags collision A/B and collision C/D. The C/D repair changes their bodies. A/B remains unchanged because its repair records an unfixable refusal. The changed C/D bodies stale the network verdict, requiring another judgment. A finding that A/B still collides now names no changed page, so the proposed rule rejects it as `COPY_VERDICT_INVALID`. Omitting it instead loses an unresolved blocking finding. This prevents the intended residual-finding decision path.

Retain unresolved recorded findings independently of body changes. The recheck scope must include those findings plus collisions involving changed pages. An unchanged, previously failing page is not an accepted page. The identical-finding early stop can then operate on the retained failure.

Evidence: `better-than-training`, inspected 2026-10-30: `verify-network.ts`, `collectCopyEvidence` and `routeCopyVerdict`, bind the whole network and route every affected finding member; repair-paragraphs.md, “Refusals”, permits an unfixable finding to be recorded in evidence rather than inventing a passing fix; `_shared/common-boilerplate.md`, “HALT Protocol”, requires rechecking and ends rounds early for an identical returning finding. No consumer incident was reproduced for this proposed scope.

## F13. Body hashes omit judgment-relevant evidence changes

The new scope compares only `body_sha256`, but the verdict binds more than bodies. `collectPageCopy` derives exemptions from quotations, topic bindings, claim bindings, supplied facts and structural titles. `collectCopyEvidence` serializes `exempt_sentences` into the evidence hash.

An existing evidence repair can correct bindings while preserving the printed body. The resulting exemption set can change and stale the verdict even though no page body hash changes. The new judgment must use the corrected exemptions, but its findings would all fail the changed-page predicate. Returning pass without reviewing those changed inputs can also miss a newly nonexempt collision.

Determine scope from each page's complete judgment input, including exemption and relevant membership changes, rather than its body hash alone. This remains separate from retaining unresolved findings in F12.

Evidence: `better-than-training`, inspected 2026-10-30: `verify-network.ts`, `collectPageCopy` and `collectCopyEvidence`; repair-paragraphs.md, “Item resolutions”, allows binding corrections in the evidence draft as a resolution without requiring a body edit; cross-site-copy-rule.md, “Exempt matches”, makes those evidence-backed exemptions part of the rule. This is a contract trace through existing consumers, not a measured model outcome.
