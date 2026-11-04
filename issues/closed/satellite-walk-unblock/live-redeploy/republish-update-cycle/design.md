# Design: republish-update-cycle

## Binding decisions, verbatim

### Fork: live-redeploy (issues/chart/satellite-walk-unblock/forks/live-redeploy.md), Taken verbatim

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

### Fork: scope-split (issues/chart/satellite-walk-unblock/forks/scope-split.md), applicable part

Excluded from this leaf, with their owners: the other leaves of epic satellite-walk-unblock; #506-#508 (chart renderer-purchase-lane); #512 and #518 (chart site-identity); #510, #516 and hook-state size bounds (off route, CHART.md).

/home/ivan/.claude/skills/chart-issues/assets/standing-design.md

Interpretation for this leaf: each done-criterion is proven by the smallest test at the real boundary, a bun test that runs the real script or function over a seeded fixture in a temporary directory. A bug-fix criterion shows its test failing on the base before passing. No model run, outside call, browser or live run is needed. The leaf builds no machinery. Tests that assert old behavior this leaf changes are false expectations, deleted or updated with their reason.

## Leaf architecture

- Owned: `.claude/skills/admin-satellite-republish/scripts/republish.ts` and its SKILL.md text that says live -> built; the failure rename in `.claude/skills/dev-cf-pages-deploy/scripts/deploy-core.ts` (the `.failed.<stamp>` rename near `:358-363` and its caller near `:591`).
- Reused, with its precondition checked against this change: `openUpdateCycle` halts `UPDATE_CYCLE_OPEN` when the last cycle has an open site, so republish joins the open cycle with `addOpenCycleSite` in that case. `addOpenCycleSite` halts `UPDATE_CYCLE_SITE_EXISTS` for any existing entry (`update-cycle.ts:139-146`), so republish checks the site's existing entry state first: open means no change, and deployed or discarded means `REPUBLISH_CYCLE_BUSY`. (A,B,C)
- Baseline: the entry uses the `CycleSite` variant with `baseline_revision` and `baseline_dist_tree_hash`, taken from the site's deployed snapshot. The snapshot must equal the last completed `09-deploy` `output_hash` in `phase_log`. Unlike the drip `baselineFor` (`write-satellite-publish-cadence/scripts/run-drip-cadence.ts:204-214`), the current dist is not compared, because the operator may already have rebuilt. Open for the plan: reuse the snapshot reader `baselineFor` calls (`currentSnapshot`) from its owning module instead of copying it. (A,C)
- `suggestions_sha256` is the republish digest `sha256(stableJsonForHash({ republish: site_id, baseline_revision }))`. It matches no drip proposal entry by construction, because `readRecordedDilutorFits` hashes the whole stored `ProposalSite` (`arch-plan-satellite-network/scripts/link-allocator.ts:199-204`; `write-satellite-publish-cadence/scripts/proposal-inputs.ts:143-155`). network-plan with a `drip-proposal.json` listing the site refuses `PROPOSAL_BINDING_MISMATCH` while the entry is open. A redeploy does not re-enter network-plan. (A,B,C)
- Consumers that rely on cycle entries: `affectedSites`, `openCycleSite`, `effectiveIdeas` (an entry with no ideas contributes none), preflight's live acceptance, `run-network.ts`'s live branch, `site-draws.ts` update mode (planning only, not re-entered by a redeploy). Open for the plan: whether any build, review, content or cadence consumer assumes an open entry carries at least one idea. Each one found is either shown safe or named in the report as a blocker.
- The runbook entry for republish in `.claude/workspaces/seo/satellite-network/runbook.md` and any doc that says republish writes `built` are updated.
- Exclusion: domain purchase code (chart renderer-purchase-lane).
