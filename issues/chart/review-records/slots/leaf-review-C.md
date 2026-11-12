# Leaf review: review-records, slot C

Disagreements only, against live code at HEAD, 2026-11-12.

## All leaves

- Every `state.yaml` lists the same five sources (#611, #589, #610, #614, #615). Per the briefs, #611 belongs to records-tests, #589 and #610 to envelope-one-path, #614 and #615 to status-facts; as drafted, each leaf claims reports it does not close.

## records-tests

- The brief treats `p2` as one base-fixture field, but `dcf95e7bf8` also removed the peer-freshness behavior the `p2[].compared_with` cases test: production `reviewFreshness` in `satellite-review-records.ts` now compares only the site's own build, dist and capture hashes (plus site package) and reads no peer data. The `reviewComparing` cases (stale when a peer manifest changes or is missing) and the `p2[0].page_kind` rejection case therefore test a removed behavior, not a live one. Criterion 1 (no case builds a `p2` field) forces their deletion or rewrite, while criterion 2 permits deleting only `assignment`/`profile` cases and requires every still-present behavior to stay exercised. The drafts never name peer freshness, so the implementer must guess which criterion wins for roughly six cases.
- Criterion 1 also conflicts with the design's open item: keeping one unknown-kind rejection case requires building a finding with kind `assignment` (or another unknown kind), which criterion 1 forbids as written. One of the two must be reworded before implementation.

## envelope-one-path

- Criterion 4 names a fixture assertion and a count ("the fixture assertion that a two-repair run stamps 2 still holds", `run-fixtures.ts` stamp check). The criterion should state the behavior only; the guard belongs in the design, where it already appears.
- Missed consumer of the changed writer signature: `.claude/hooks/tests/satellite-review-spine.test.ts` imports `verifyRenderedReview` and calls it three times as `verifyRenderedReview(kase.network_id, gateHandoff(...))`. It is in neither the owned surfaces nor the caller list, and its hand-built gate handoffs will need `inputs.network_id` like the listed replay scripts.
- Criterion 3 rests on `satellite-trial-ledger.ts` resolving inside a captured consumer root, but no readiness proof reaches that module: `hooks/tests/satellite-trial-ledger.test.ts` exists and is neither run in readiness nor named in the design's harness list, so the leaf has no proven base for the root-parameter-versus-local-copy decision the design leaves open.

## status-facts

- Criteria 4 and 6 cannot pass within the owned surfaces as listed. New account fields on a site must pass `validateState` in `gather-network-state.ts`, which validates against `data/network-state.schema.json` (`additionalProperties: false`), and `SiteState` in `scripts/lib/state-types.ts` manually mirrors that schema. Neither file is an owned surface. The same gap applies to types for the account call itself: the extracted function takes the real `SatelliteNetworkConfig` and `NetworkLedger`, while the gatherer reads both through local `NetworkConfig` and `Ledger` interfaces that lack the hosting and domain-mode fields; the design removes only the local deploy type and never states how the config and ledger types align.
- The account cell's renderer is left to guess: owned surfaces name `render-per-site-card.ts` "and the page renderer", but the per-site table that displays `halt_reason` today is `render-site-table.ts`, which is not named. Name the file that renders the account cell and the warnings.
