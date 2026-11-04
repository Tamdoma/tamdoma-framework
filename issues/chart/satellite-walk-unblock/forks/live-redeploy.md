# Redeploy a changed live site

## Question

Q1. What legal path takes a changed live renderer site from republish to deploy (#517), and what stops a preflight halt from renaming the live 09-deploy folder?

### Carries

- Review, verify and the human gate stay on the path (A,B,C).
- LESSONS 2026-10-29 veto-recovery-illegal-after-advance.

## Findings

See ../slots/map-merged.md Forks: live-redeploy.

## Taken

Taken 2026-11-01, A's pick under autopilot (not operator words).

Pick: make the existing states reachable, no new state and no update cycle. The renderer audit that passes a built site writes audited (site-state.ts:20 already allows built->audited). The per-site-domain-purchase no-op for a site whose domain is already owned writes domain_ready from audited (:21). The deploy failure path stops renaming 09-deploy when the halt comes before any upload (deploy-core.ts:358-363,591). Review, verify and the human gate stay on the path.

Reason: the table already defines the path and only its writers are missing. #517's own run proved the stepped path deploys (deploy r4 succeeded after built->audited->domain_ready). An update cycle would switch on drip machinery (site-draws.ts:502-503,689,853-870) and make cycle presence mean a third thing (C).

Cost: the redeploy runs the ordinary deploy path, not the live upload/activation path, so it records no previous_version_id (deploy-core.ts:529-562, B).

Rejected: an edit-only update cycle (B), and preflight accepting live without a cycle (A,B,C reject).

Standing dissent: B keeps edit-only update cycles to retain the live baseline and previous_version_id (map-rebuttal-B.md).

Correction 2026-11-01 after the focused check (slots/final-check-B.md, slots/final-check-C.md), A's pick under autopilot: the pick changes to B's edit-only update cycle.
- admin-satellite-republish leaves a live site live. Instead of writing built, it adds an open cycle entry for the site, with no ideas and the site's recorded deployed baseline, to the open update cycle, or to a new cycle when none is open (openUpdateCycle, addOpenCycleSite, update-cycle.ts). From there the existing drip redeploy path does the rest. affectedSites selects the site for build and deploy (update-cycle.ts:92; render-sites.ts:543; run-network.ts:186). Preflight accepts live with an open cycle (preflight/index.ts:131-134). The live upload/activation path keeps previous_version_id and closes the entry.
- The deploy failure path still stops renaming 09-deploy when the halt comes before any upload.
- Reason for the change: the state-writer pick left two writers without an owner. Purchase writes nothing on its no-op (purchase-approval.ts:192-198, C), and an audit-side audited write changes first-pass flow (site-state.ts:18, C). It also never selected a republished site once a closed cycle existed (B). The cycle path is the designed live redeploy path and needs no new state.
- Open for the plan: whether build, review or content consumers assume an open cycle entry carries at least one idea.
- Standing dissent: C holds that a cycle without ideas gives cycle presence a third meaning (map-rebuttal-C.md).

Correction 2026-11-01 after leaf review (slots/leaf-review-B.md, slots/leaf-review-C.md), A's pick under autopilot:
- Baseline: the entry records the site's deployed snapshot revision and dist_tree_hash. The snapshot must equal the last completed 09-deploy output_hash. Unlike the drip baselineFor (run-drip-cadence.ts:204-214), the current dist is not required to match, because the operator may already have rebuilt. A live site with no snapshot halts REPUBLISH_BASELINE_MISSING, naming the site (C).
- suggestions_sha256 is sha256(stableJsonForHash({ site_id, new_articles: [] })), the hash of the proposal entry an empty proposal holds for that site, in the same canonical form link-allocator.ts readRecordedDilutorFits binds (:190-208) (C).
- When the last cycle is still open and already holds a deployed or discarded entry for the site, republish halts REPUBLISH_CYCLE_BUSY, naming the cycle and its open sites. It reports "already open" only when the site's entry is open (B, C; update-cycle.ts:130-146).

Correction 2026-11-01 after the focused recheck (slots/leaf-recheck-B.md, slots/leaf-recheck-C.md), A's pick under autopilot, adopting the form both seats offered: suggestions_sha256 is a republish digest, sha256(stableJsonForHash({ republish: site_id, baseline_revision })). It matches no drip proposal entry by construction, because readRecordedDilutorFits hashes the whole stored ProposalSite (link-allocator.ts:199-204; proposal-inputs.ts:143-155). Reader behavior: network-plan with a drip-proposal.json that lists the site refuses PROPOSAL_BINDING_MISMATCH while the republish entry is open, which is correct for a proposal that disagrees with the open cycle. A redeploy does not re-enter network-plan. This replaces the earlier { site_id, new_articles: [] } digest.
