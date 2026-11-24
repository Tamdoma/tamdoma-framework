# Rebuttal: satellite-state-truth / build-input-truth (slot C)

## Disagreements

### 1. Diff #3 — Moving `assertRendererBuildFresh` verbatim breaks comparison/prep suites (`MISSING_RECORDED_HASH`)

The merge (Q2, line 29) proposes moving `assertRendererBuildFresh` (`dev-cf-pages-deploy/subroutines/validation/preflight/index.ts:69-83`) — including its ledger `site-render` `output_hash` check (`recordedHash`) — into `build-record.ts` for all callers, including `runNetworkComparisonStrict` and `prepare-rendered-review.ts`.

- **Evidence:** `assertRendererBuildFresh` throws `MISSING_RECORDED_HASH` when `recordedHash` is null (`preflight/index.ts:71-73`). A search across `test-audit-satellite-network/test/run-fixtures.ts`, `fixture-network/phases/rendered-pairs-test.ts`, and `hooks/tests/satellite-review-spine.test.ts` finds **zero** `site-render` phase-log entries (`satellite-review-spine.test.ts:183` explicitly writes `phase_log: []`). Neither `audit-core.ts` nor `prepare-rendered-review.ts` requires a `site-render` ledger entry today.
- **Consequence:** Moving the `recordedHash` requirement onto `runNetworkComparisonStrict` and `prepare-rendered-review.ts` will fail every network-comparison, rendered-pairs, and review-spine test with `MISSING_RECORDED_HASH`, forcing synthetic `site-render` phase-log seeding across unrelated test suites.
- **Fix:** In the shared `build-record.ts` helper, run `parseBuildRecord`, `record.dist_tree_hash === currentDistHash`, and `staleBuildInputs` unconditionally for all four callers, and check `recordedHash === currentDistHash` only when a caller supplies `recordedHash` (approval `resolve-gate.ts:44-52,110-113` and deploy `preflight/index.ts:71-77`, which own ledger-receipt binding). For `site_url`, import the single exported `siteAddress(config, ledger, siteId)` (`domain-purchase-core.ts:381`, already used by `render-sites.ts:181`) rather than duplicating `render-sites.ts`'s private wrapper.

### 2. Diff #2 — Q2 before Q1 is a real runtime break, not just a recommendation

The merge (line 36, Diff #2) treats Q1-before-Q2 as a recommendation on the ground that Q2 alone only moves approval's refusal earlier.

- **Evidence:** `render-sites.ts:1062` invokes `runNetworkComparison` at the end of `network-build` (`render-sites.ts:1043-1104`). On the `#860` path (`INTAKE.md:134-136`: `content-review` edit on 2 sites → `finalize-network.ts` → partial `render-sites.ts` rebuild of those 2 sites), `finalize-network.ts:384,495` still re-stamps `weave-manifest.json` on every untouched site when no update cycle is open (`update-cycle.ts:143-148`).
- **Consequence:** Landing Q2 before Q1 makes `render-sites.ts` itself halt `NETWORK_BUILD_FAILED` (`BUILD_INPUTS_STALE` on untouched site-1) on every partial rebuild after finalize, regressing `network-build` on `main` rather than merely shifting an approval refusal. Making Q2 `blocked-by` Q1 avoids that broken intermediate state at zero cost (Q1 is a small net-deletion leaf).

### 3. Q2 — Guarding readiness deletion in `failNetworkComparison` (line 30)

`failNetworkComparison` (`audit-core.ts:926-933`) catches every `AuditHalt`, including `MISSING_INPUTS` before `network_root`/`network_dir` is validated (`audit-core.ts:823`).

- **Consequence:** Unconditionally computing `join(networkDir, 'network-deploy-readiness.json')` inside `failNetworkComparison` can throw when `handoff.inputs.network_root` and `handoff.outputs.network_dir` are both absent, bypassing the failure log write at line 931.
- **Fix:** Delete `network-deploy-readiness.json` with `rmSync(..., { force: true })` either at the start of `runNetworkComparisonStrict` right after resolving `networkDir` (matching `verify-rendered-review.ts:885` for `repairs.json`), or inside `failNetworkComparison` only when `handoff.outputs.network_dir || handoff.inputs.network_root` is defined.

### 4. Q3 — Resolving B's drip-fixture drift probe (lines 49, 62)

Direct check on HEAD: all three test callers of `regenerate-fixture.ts` (`write-satellite-publish-cadence/test/run-fixture.ts:194`, `proposal-boundary.test.ts:144`, `recorded-cadence-chain.test.ts:78`) run it into scratch roots and do not diff against the committed `drip-cadence-fixture`. No drift test breaks, and committed `drip-cadence-fixture/deployed/site-{1,2}/revisions/<buildRecordHash>` stays untouched unless someone explicitly re-runs `regenerate-fixture.ts` against the committed tree.

## Concessions on remaining `## Points where slots differ`

- **Diff #4 (`writeBuildRecord` write-if-changed):** Concede optional — no consumer keys on `build-record.json` mtime.
- **Diff #5 (Leaf count: 3 vs 2):** Concede 3 leaves (`Q1`, `Q3`, `Q2 blocked-by Q1`) — Q1 and Q3 are independent, and splitting lets Q2 unblock as soon as Q1 lands without waiting on Q3.
- **Diff #6 (`verify-network.ts:1230` `verified_at`):** Concede — `applyDilutorResolutions` (`verify-network.ts:1205`) filters `outcome.status === 'pending'`, so it does not fire on unchanged reruns.
