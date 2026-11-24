# build-input-truth: slot B final check 2

Code read at HEAD cd021adb3d on 2026-11-23. No tests run. Item 6: no defect.

## FD6. Item 1: `siteUrlFor` exported from `render-sites.ts` does not reach the comparison cleanly

- Import cycle. `render-sites.ts` imports `runNetworkComparison` from `audit-core.ts`. A value import of `siteUrlFor` back into `audit-core.ts` closes a runtime cycle. `siteUrlFor` also throws `RenderNetworkHalt`, a render class, inside the audit.
- Missing arguments. `siteUrlFor` takes a typed `NetworkLedger` and `SatelliteNetworkConfig`. The comparison holds neither: it reads `network_config_path` into its own `AuditConfig` (`readConfig`) and the ledger raw by `ledger_path` (`heldSiteIds`). `readNetworkLedger` and `readSatelliteConfig` resolve by network id, not by the handoff paths the audit test cases use, and `readSatelliteConfig` validates the full config schema.
- Prep is fine: `prepare-rendered-review.ts` already holds both typed objects.

Fix: move `siteUrlFor` beside `siteAddress` (`domain-purchase-core.ts`), which render already imports, and state how the comparison builds the two arguments from its handoff paths.

## FD7. Item 2: the result lacks what all three callers still read

- Approval compares the audited and ledger hashes against the current dist hash and prints `record.dist_tree_hash` (`resolve-gate.ts`, `assertReviewedBuilds`).
- Preflight returns the dist hash (`assertRendererBuildFresh`).
- `run-network.ts` `republishMissingSnapshot` uses the record and the dist hash.

With `{ distMatches, changedInputs }` each caller parses the record and hashes the dist tree a second time, so the inline copies stay. Fix: return `{ record, distHash, changedInputs }`. `distMatches` is `record.dist_tree_hash === distHash`.

## FD8. Item 3: approval's refusal does not name the halt

The mechanism holds. A `blocked` document with the run id and completion time passes `validateNetworkReadiness`, and no test asserts the file is absent after a halt. But `approveSatelliteGate` prints only `expected overall_status pass, got blocked`. Either its message adds `readiness.halt_code`, or the shape drops "naming the halt".
