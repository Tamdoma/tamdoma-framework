# Leaf review, review-records, slot D

Disagreements only. Checked against HEAD 25b9ba5ad3 on 2026-11-12. Paths are under `.claude/`. (H) marks a line number taken from a Haiku reader earlier this session and not reopened.

## envelope-one-path

- E1, criterion 1 and the standing-design paragraph state a false before state: "the same handoff writes elsewhere and the close refuses". Today the close passes. `gateRunDir` (`_shared/scripts/gate-repairs.ts:253-266`) writes to `<deliverable_dir>/_variant-review`, and `gateReceiptDirs` (:198-248) lists that same directory, so `advance-phase.ts` `checkGateRule` binds it by id. #589 says the same: the phase closed and approval halted `SATELLITE_APPROVAL_REVIEW_ENVELOPE_INVALID`. The red-first observation must be approval refusing (and STATUS showing no review), not the close. B's proof row in readiness.yaml shows only that `08-review` is absent from the list, which does not make the close refuse.
- E2, criterion 4 names an assertion and a count ("the fixture assertion that a two-repair run stamps 2"). State the outcome only: the stamp count equals the envelope's `repairs.length` with and without design repairs.
- E3, missed callers. The writer is also an exported function, `verifyRenderedReview(networkId, gateHandoffPath)` (`verify-rendered-review.ts:772-775`). The design covers only the CLI argument. `test-audit-satellite-network/test/run-fixtures.ts` (24 references) and `hooks/tests/satellite-review-spine.test.ts` (3) call the writer and are not in the caller list. State the new function signature and add both files.
- E4, wrong name. "`check-satellite-live-replay.ts` reads through `parseReviewEnvelope`" is false. It calls `parseReviewEnvelopeValue` on `reviewGate.repairs_path` (:358-360), a path handed to it by the replay run. Only `resolve-gate.ts:64` calls `parseReviewEnvelope`.
- E5, guess. The replay and record scripts hold their own `08-review/repairs.json` literals (`run-satellite-live-replay.ts:1724`, `run-satellite-update-replay.ts:1431`, `run-satellite-cadence-capture.ts:766`, `record-homepage-chain.ts:1092`, all (H)). The design lists these files only as callers of the writer. Say whether their literals move to the export or stay, since "every other reader derives from the same function" reads as all of them.
- E6, guess. Criterion 5 says the writer refuses a handoff with no `inputs.network_id`. Name the halt: reuse `INVALID_GATE_HANDOFF` from `readGateHandoff` (:128-150), or a new code.

## status-facts

- S1, criterion 1 contradicts the accepted cost. Its second sentence ("a site left out of a later subset run ... keeps its failure") is unqualified, but the design accepts that a legacy ledger hides that failure. Limit the sentence to ledgers written by the new producers.
- S2, guess with a risk. The extracted function takes the purchase library's `NetworkLedger` and `SatelliteNetworkConfig`. The gatherer loads both with its own loose types (`gather-network-state.ts:20-34` local `Ledger`, :132 `readJson<NetworkConfig>`). The design does not say whether STATUS switches to the validating readers or passes its own objects. The status fixtures include a frozen 0.5.0 config (`test/fixtures/frozen-0-5-0.network-config.json`), which a validating reader may reject. No proof in readiness.yaml reached this.
- S3, owned surfaces are incomplete or unnamed. `scripts/lib/state-types.ts` (`SiteState`, where the account and halt fields live) is missing. "The page renderer" should be named: `render-site-table.ts` holds the domain and halt columns. The status fixtures change too: `test/run-fixtures.ts` types `site_id` as `string` and writes `cf_account_label` and `deployment_id` in its deploy logs ((H) :48, :197, :266). `stateModelVersion` is `'1.0.0'` (`state-types.ts:8`). Say whether a new `SiteState` field bumps it.
- S4, criterion 5 rests on a part only half proven. I closed the readiness limit "no real deploy log from a consumer was read" today: `new-beauty-st-johns-fl-2026-11/site-1/09-deploy/deploy_log.json` (read-only `gh api`, schema 1.1.0) has every required key and no extra key. Older live networks are unproven. The deploy schema is strict (required keys, `additionalProperties: false`) where the gatherer's local schema makes every field optional, so an older log would turn a live site into a partial render. Add one proof on the oldest live network's log, or state what STATUS shows for a log the strict schema rejects.
- S5, guess. "Only its own site's deliverables" for `network-plan`: the run's list is flat, but it is built per site from `stagedBySite` (`network-plan.ts:1676-1677`). Name that as the source, so nobody partitions paths by string.

## records-tests

- T1, criterion 1 conflicts with the design. It forbids any case that builds a record with an `assignment` kind, while the design leaves open keeping one rejection case for an unknown kind. Reword to "no case expects `assignment` or `p2` to be accepted", or require the kept rejection case to use a different unknown kind.

## All three

- A1, every `state.yaml` lists all five issues as sources. Each leaf should carry its own: #611 for records-tests, #589 and #610 for envelope-one-path, #614 and #615 for status-facts. Ignore this if issue-wide sources are the convention.
