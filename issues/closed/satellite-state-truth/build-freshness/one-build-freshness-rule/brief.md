# Brief: one-build-freshness-rule

## What

One function in `_shared/libraries/build-record.ts`, `buildFreshness(siteRoot, siteUrl)`, parses the build record (its `BuildRecordHalt` propagates), hashes the current dist tree and runs `staleBuildInputs`, returning `{ record, distHash, changedInputs }`. Approval (`resolve-gate.ts` `assertReviewedBuilds`) and deploy (preflight `assertRendererBuildFresh`, `run-network.ts` `republishMissingSnapshot`) call it in place of their inline parse, dist hash and `staleBuildInputs`, keeping their own halt codes, site URLs, missing-domain halts and ledger and audited-hash comparisons. `audit-core.ts` `verifyPayloadFreshness` calls it per held site, and `prepare-rendered-review.ts` calls it before capture; both halt `BUILD_INPUTS_STALE` naming each stale site, a dist mismatch, the changed keys and the route (re-enter `network-build` for those sites). `render-sites.ts` `siteUrlFor` moves beside `siteAddress` in `domain-purchase-core.ts` and both new callers use it. `failNetworkComparison` writes `network-deploy-readiness.json` with `overall_status: 'blocked'` and the halt code when the handoff declares `outputs.network_dir` or `inputs.network_root`, and approval's not-pass refusal names `readiness.halt_code`. Test seed helpers compute `input_hashes` from their seeded inputs.

## Why

#861: only approval and deploy check build inputs. The network comparison that writes readiness and runs at the network-build exit and as step 1 of `verify-rendered-review.ts` checks a narrower set, so the gate that hands a network to the operator passes a build approval then refuses, after the paid review. A halted comparison also leaves an earlier `pass` readiness on disk. One function every gate imports puts the refusal before the review spend.

Blocked by build-record-no-clock: this leaf edits the same seed helpers and `build-record.ts` that leaf strips of `built_at` (`run-fixtures.ts`, `render-fixture-run.ts`, `rendered-pairs-test.ts`), and consumes its clock-free `BuildRecord` type (B). Not blocked by finalize-no-clock: this leaf alone passes after the default all-site render; landing finalize-no-clock first is recommended in the handoff review.

## Done-criteria

1. A built fixture network where one site's hashed input changed after its build halts at the network-build exit and at review-prep with `BUILD_INPUTS_STALE` naming that site and key, and `network-deploy-readiness.json` then says `blocked` with `BUILD_INPUTS_STALE`. Proof: own tests, failing before the change.
2. The same network rebuilt passes both and readiness says `pass`. Proof: own test.
3. After a passing comparison, an input changed refuses approval with `SATELLITE_APPROVAL_BUILD_INPUTS_STALE` and deploy with `STALE_BUILD_DETECTED`, and a dist changed refuses approval with `SATELLITE_APPROVAL_DIST_STALE`, each through `buildFreshness`. Approval's refusal of a `blocked` readiness names its halt code. Proof: own tests, and the diff showing no inline build-record parse, dist tree hashing or `staleBuildInputs` call left in the three callers. (B)
4. Every seed helper that writes a build record computes its `input_hashes` from the inputs it seeds, and no paid recording changes. Proof: the diff. (B)
