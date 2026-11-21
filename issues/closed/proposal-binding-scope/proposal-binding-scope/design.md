# Design: proposal-binding-scope

## Binding decisions, verbatim

### Session signposts (issues/chart/design-lane-runs/forks/signposts.md, A's picks)

A's picks under full autopilot (signposts: A), 2026-11-19, not operator words:

- 1a. Reason: locked decisions settle design-lane-runs fastest and the consumer already runs that change; review-copy-cost next because its consumer patch must land before the consumer's framework:update --overwrite (B R3) and it consumes the #734 pin leaf; area-facts-in-context last because it rewrites text the waiting town-pages leaf owns (B G1, C Q4). Rejected 1b: delays the consumer-patch charts. Rejected C's test-run-fixes first: lowest value.
- 2a. Reason: locks are operator answers; whole consumer patches carry stale hunks (C). Rejected 2b, 2c.
- 3a. Reason: removing over adding; standing-design script-check line. Rejected 3b.
- 4a. Reason: price and speed; last session's paid launches were refused by this host and parked whole charts (B, C). Rejected 4b.
- 5a. Reason: chart-issues split rule; #729 is a bundle (B, C). Rejected 5b.
- 6a. Reason: consumer repos are outside the destination; live-network migration is unasked scope (B Q4). Rejected 6b.
- 7a. Reason: #734 is locked; 7b needs a Fix-bar finding against it, which no one showed. Standing dissent: C prefers 7b.

Account: the session prioritizes landing the operator's locked decisions and consumer patches upstream, fixing wrong state where it is created, and dispatchable leaves proven on recorded data; it gives up live runs, migrations of deployed networks and any compatibility fallback.

Hard limits: no edit in any consumer repo; no live mutating outside call (Cloudflare, D1 hosting ledger, Lens, registrars); no paid DataForSEO call; paid model runs only inside an operator-approved leaf grant; recordings are re-recorded, never hand-patched; no real client review text or reviewer names in fixtures.

### #725 where the proposal binding fix sits (issues/chart/satellite-ops-fixes/forks/binding-scope.md)

A's pick under full autopilot, 2026-11-19, not operator words: **1a**.

Reason: removing over adding. The binding exists to protect recorded fits, which are read only for `new_article` ideas, so scoping the check to those entries removes the whole class (republish, swap, rebalance, fixture weave, stale proposal) with one rule, and it lets the consumer's already-open cycle f53f2515 plan with no ledger edit (signpost 6a). Under 3a the wrong state is the reader's assumption that every entry is proposal-bound; the schema requires every writer to store a 64-hex value (ledger.schema.json:918-922) (B).

Rejected: 1b, no done-criterion distinguishes it from 1a and it adds a schema type change and writer edits; 1c breaks every 0.4.0 ledger (`additionalProperties: false`) or needs a schema bump, and the reported cycle stays blocked.

Binding mechanisms: a drip entry carrying a `new_article` idea whose proposal entry was edited still refuses PROPOSAL_BINDING_MISMATCH (negative done-criterion); proof runs through `network-plan.ts --preview` and the site-draws preview, both callers.

Standing dissent: C prefers 1b (writers store null).

Correction 2026-11-19 from leaf review (A's pick, not operator words): rebalance never meets the binding, it covers never-deployed sites (rebalance-dilutors.ts:85-87) and a proposal lists only engine-processed sites (run-drip-cadence.ts:506-508) (B). The reader decides from the open entry the callers pass (B). Proof boundaries are `network-plan.ts` (real run and `--preview`) and `previewSiteDraws` called directly (B, C).

### Split (issues/chart/satellite-ops-fixes/forks/split.md)

A's pick under full autopilot, 2026-11-19, not operator words: **1a**. Leaves: proposal-binding-scope (#725), redesign-carries-reason (#726), gate-status-path-doc (#727), domain-ready-command (#728, waits on N3). Each is its own completion owner with one GitHub identity in `sources`. Rejected 1b, 1c (forks redesign-reason Q4).

Applies here: Signposts 3a, 5a and 6a apply: the fix changes the reader's scope, adds no gate, adds no field and migrates nothing; the consumer's already-open cycle plans under the new reader. 4a: no model stage, no recording, no grant. Excluded: forks/redesign-reason.md, forks/status-path.md, forks/domain-ready.md (other leaves).

/home/ivan/.akrogon/releases/5daa962e1c4ef03a80f0209a5c5520145f57ab61/skills/chart-issues/assets/standing-design.md

Interpretation: each done-criterion is proven by a test at the planner boundaries: `network-plan.ts` (a real plan run where a fit must land, `--preview` otherwise) and `previewSiteDraws` called directly, because `--preview` refuses at its own reader call before it reaches the site-draws call and site-draws.ts has no CLI (B). Fixtures are synthetic ledgers and proposals built from the real producers where they exist (`republishSite` with a snapshot fixture as in .claude/hooks/tests/republish.test.ts; the proposal shape as in arch-plan-satellite-network/test/dilutor-fit.test.ts). Criteria 1 and 2 fail on main first; criterion 3 turns red under a deliberate break. No live call, no model stage.

## Leaf architecture

Owned: `readRecordedDilutorFits` in .claude/skills/arch-plan-satellite-network/scripts/link-allocator.ts and its two call sites in network-plan.ts and .claude/skills/_shared/scripts/site-draws.ts, plus their tests.

- Today the callers pass `(siteId) => openCycleSite(ledger, siteId)?.site.suggestions_sha256 ?? null` and the reader skips null. The new rule: an entry binds only when it carries an idea of kind `new_article`. Settled (B): the callers pass the open entry and the reader decides, so the rule lives in one place.
- Consumers of the returned fits: network-plan.ts (`recordedSiteFits` per `new_article` idea id) and site-draws.ts (`appendedFits`). Both read only `new_article` idea ids, so an unbound site's empty or absent fits change nothing they read; an absent site and an empty map both yield undefined in both readers (network-plan.ts:1423-1429, site-draws.ts:1304-1305) (C).
- Rebalance entries never meet the binding: rebalance covers never-deployed sites (rebalance-dilutors.ts:85-87) and a proposal lists only engine-processed sites (run-drip-cadence.ts:506-508) (B).
- Unchanged: every `suggestions_sha256` writer (run-drip-cadence.ts, republish.ts, dilutor-opener.ts with predeploy-dilutor-swap.ts and rebalance-dilutors.ts, record-fixture-weave.ts), the ledger schema, the `CycleSite` type and drip-proposal.json's lifecycle.
- The drip-side input binding (`proposal.input_binding.ledger_updated_at` in run-drip-cadence.ts) already guarantees a drip entry comes from the current proposal; not changed.
- Exclusions: no ledger migration, no archive of drip-proposal.json, no change to republish output.
