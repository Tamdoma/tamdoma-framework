# Slot B disagreements

## B1. “Detection backstop … none (B)” misstates my position
I reject a new universal sameness mechanism, not detection. Reuse the existing copy review, package validation, measurement freshness and network audit. Add a narrowly scoped measure only for a demonstrated gap, such as citation-set overlap. A census of common values adds exemptions without resolving conflicting producer/checker contracts.
Evidence: better-than-training, `write-satellite-content/scripts/verify-network.ts:collectCopyEvidence, routeCopyVerdict`; `_shared/libraries/satellite-site-capture.ts:measurementIdentity`; inspected 2026-10-29. The architectural recommendation is model inference from those sources.

## B2. “No check measures … headings” is false as written
The existing copy evidence includes headings, heading sequence, openings and client mentions. Its shared rule explicitly makes repeated heading/framing patterns findings, and `routeCopyVerdict` sends them to writer repair. This is model judgment over collected evidence, not a missing detector. Investigate why that mechanism accepted the reported output before adding another heading check.
Evidence: better-than-training, `write-satellite-content/subroutines/shared/cross-site-copy-rule.md` sections Rule and Exempt matches; `verify-network.ts:collectPageCopy, collectCopyEvidence, routeCopyVerdict`; inspected 2026-10-29.

## B3. Small eligible pools are a hypothesis, not a verified cause of #502
The merged wording says overlap “comes from small shared eligible sets.” We verified missing sibling coordination and site-specific seeds, not the consumer's candidate-set sizes. Independent draws can overlap even with larger sets. Pool capacity must be measured before choosing exclusion or a cap.
Evidence: better-than-training, `arch-plan-satellite-network/scripts/link-allocator.ts:allocateEligibleDilutors`; `network-plan.ts` per-site allocation call; inspected 2026-10-29. Small-pool causation remains a model hypothesis without the consumer artifacts.

## B4. The #502 update-route positions are compatible
I also confirm that update replans preserve existing allocations and do not redraw from fresh fit evidence. My correction is that a sanctioned deployed-site change path already exists. The unresolved gap is coordinated redistribution, especially for predeploy sites with update entries. “Extend dilutor_refresh” versus “gap confirmed” is not a fork. First determine whether the existing recorded operation can express the required changes.
Evidence: better-than-training, `satellite-network/lib/update-cycle.ts:UpdateIdea`; `arch-plan-satellite-network/scripts/network-plan.ts:preservedDilutors, checkDrift`; `write-satellite-publish-cadence/subroutines/phases/per-site.md`; satellite-network runbook's predeploy swap instruction; inspected 2026-10-29.

## B5. Do not replace client-derived authorship with a blanket client-identity ban
I disagree with halting any client name/host in JSON-LD except review-provider nodes. The defect is automatically claiming unsupported authorship. A client expert who actually authored or reviewed an answer can be truthful attribution. Resolve who is accountable, then align visible attribution, schema and audit. Removing a factual connection solely because it is shared is not an attribution repair.
Evidence: better-than-training, `arch-discover-page-schema/SKILL.md` Process step 5; local-QA question-detail/about templates; `schema-mapper.ts:renderSiteSchema`; `audit-core.ts:networkQAChecks`; inspected 2026-10-29. The proposed distinction between supported and unsupported attribution is model reasoning, not practitioner confirmation.

## B6. A shared cross-site symptom does not justify one chart for #501/#502/#504
These outcomes have different authorities: actual authorship, relevant citation allocation, editorial coverage and evidence-ranked providers. They can succeed independently. In particular, removing client-first research admission changes product policy and rank-link behavior, while relaxing an outline recipe does not. Keep ranking separate from copy and keep schema/citation changes independently reviewable. One renderer release can carry settled changes without making them one destination.
Evidence: better-than-training, `build-providers.ts:rankGeography, rankWithOverride, validateProviders`; `page-kind-provider_review.md` client-first instruction; `verify-network.ts:routeCopyVerdict`; `schema-mapper.ts:renderSiteSchema`; `link-allocator.ts:allocateEligibleDilutors`; inspected 2026-10-29. Chart boundaries are model inference from those independent contracts.
