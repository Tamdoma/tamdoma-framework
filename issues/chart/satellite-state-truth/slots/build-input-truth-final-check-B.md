# build-input-truth: slot B final check

Code read at HEAD cd021adb3d on 2026-11-23. No tests run.

Hold as written: Q1 [corr] (assemble and verify keep `atomicWrite`), Q3 [corr] (delete `built_at` from type, schema and parse), Q2 [corr] no ledger leg, Q2 [corr] order.

## FD1. [corr] one site URL source: `siteAddress` alone breaks the comparison it feeds

- `siteAddress` returns a bare host (`domain-purchase-core.ts`, `siteAddress`). The record holds `https://` plus that host (`render-sites.ts`, `siteUrlFor`). `staleBuildInputs` compares `record.site_url === siteUrl`.
- Replacing the three reader copies with `siteAddress` reports `site_url` stale on every site, unless each caller adds the prefix again, which keeps three copies.
- `siteAddress` falls back to the config `preferred_name` when the ledger has no domain name. Approval's `SATELLITE_APPROVAL_DOMAIN_MISSING` (`resolve-gate.ts`, `rendererSiteUrl`) and preflight's `DOMAIN_NOT_READY` (`preflight/index.ts`, `rendererSiteUrl`) then never fire.
- It also throws `DomainPurchaseHalt` `LEDGER_DOMAIN_NAME_INVALID`, a new error type in approval, deploy and the audit.

Fix: the one source is the writer's whole function, `siteUrlFor` with its prefix, exported. The shape must say whether approval and deploy keep their no-ledger-domain halts.

## FD2. [corr] readiness removal: one unnamed reader and a wrong precedent

- `readDeployReadiness` (`satellite-ledger.ts`) is a bare `readJson` with no missing-file branch. `approveSatelliteGate` calls it first. After a halted comparison, approval fails with a raw read error, not `SATELLITE_APPROVAL_BLOCKED`. Done-criterion 3 should state which error the operator sees.
- `verify-rendered-review.ts` has one `rmSync`, on the review envelope (`reviewEnvelopePath`). It removes no `repairs.json`. The mechanism holds, the citation does not.

## FD3. [corr] `buildFreshness` in the comparison: seed-helper list is incomplete

- `dev-render-satellite/test/render-fixture-run.ts` has its own `writeBuildRecord` helper. It writes `dist_tree_hash: sha256(siteId + "-dist")` and placeholder input hashes with `writeJson`, then renders subsets (`["site-3","site-4"]`, `laneSites`, `["site-4"]`) and records `summary.comparisonStatus`. The comparison covers every held site, so a held non-target site that still carries a helper record fails the dist-equals-record leg.
- `workflow/scripts/run-satellite-update-replay.ts` runs `run-sites.ts`, `prepare-rendered-review.ts` and `verify-rendered-review.ts` on a replay.

Neither is named in the shape. I did not run them, so which cases flip is medium confidence. Consequence: the leaf's file scope is larger than stated. Charting probe: list the cases in both files where a non-target held site keeps a seeded record.

## FD4. Q3 done-criterion names a file that does not exist

It says `site-build-record.json`. The file is `07-build/build-record.json` (`build-record.ts`, `buildRecordPath`). No file of the other name exists under `.claude`.

## FD5. Q1 reason for the optional refusals property is wrong

"Both schemas validate on read" holds for `weave-manifest.schema.json` only. `refusals.schema.json` is compiled in `finalize-network.ts` (write side) and its test, nowhere else. The optional property there protects no read. Either delete the property, as Q3 [corr] does for `built_at`, or correct the reason. No behaviour depends on it.

## Checked, no defect

- Q3: the `writeBuildRecord` callers I sampled build literals (`regenerate-fixture.ts`, `network-plan.test.ts`, `run-fixture-network.ts`). None passes a record read from disk.
- Q3: drip fixture tests regenerate into a scratch folder (`recorded-cadence-chain.test.ts`, `buildFixture`). No committed hash depends on `built_at`.
- Q2: only reject passes `onlySiteIds`. Approve checks every config site.
