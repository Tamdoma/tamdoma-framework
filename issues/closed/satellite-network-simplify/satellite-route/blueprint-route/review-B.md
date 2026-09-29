# Review B: blueprint-route

Base: `4755f583eae9b5b2b8d74a17a23faad9a16b79ab`
Reviewed head: `056970acdd6886da2246c7b8431b938ffa9c5f13`
Verdict: fix

## Coverage

Read plan.md (no implementation notes), design.md, implementation/report.md, and the full diff (46 files, +4604/-79). No AREA.md in the diff, so no area-path check applies. Changed behaviors traced to their doc pages: v2 manifest (new), deploy SKILL.md satellite-network variant, purchase per-network.md renderer/legacy branches, approve SKILL.md caps args, runbook v2 section — all present and accurate (`--bind`/`--at` flags verified live). Unchanged pages: status-report skill (import-only `runPerNetwork` reuse, no documented behavior changed).

Tests match criteria: dispatch tests drive the real advance-phase CLI, real validators, real wrapper; purchase tests stub only the registrar fetch boundary; deploy tests run the real run-network.ts child on the offline seam. No mocks of units under test.

Blocking checks per report (accepted without rerun; no code changed by this seat): parity 17/17, contracts ok, typecheck clean, hooks:verify EXIT 0, selftest 1886/0, blueprint 27 PASS, fixture PASS, fixture --to-gate PASS, legacy diff empty. framework:verify:core EXIT 2 is red-identical at base (22 sibling TS errors, infra lint), with satellite-relevant stages run directly green.

## Fixes

### F1: partial/non-numeric spend caps recorded without validation (fail-open, schema-violating)

`resolve-gate.ts` CLI builds `caps` when either flag is present and `Number(...)`s the values with no validation. `--max-network-spend 100` alone, a trailing flag, or a non-numeric value records `NaN`, which serializes to `null` in the ledger — violating `ledger.schema.json` (`max_*_spend` `exclusiveMinimum: 0`) and silently changing cap semantics downstream. Spend caps are spend-bearing; the writer must guarantee the schema it writes.

Cite: brief C9 (over-cap price halts that site; caps passed to approval), `ledger.schema.json` purchase_approval caps.

Repair: require both flags together with finite numbers > 0 whenever caps are needed, else halt `PURCHASE_CAPS_MISSING`; add CLI-level tests (flag alone, non-numeric, trailing flag).

### F2: reconcile/republish halts abort the network run instead of the terminal rule

In `run-network.ts`, `reconcilePendingSite` in the pre-loop and `republishMissingSnapshot` in the skip-check throw `DeployHalt` uncaught, aborting the run with the reconcile/snapshot code: other eligible sites are never attempted, no per-site outcomes are recorded, STATUS/log handling is skipped, and the exit is not `NETWORK_INCOMPLETE`. The site loop itself captures per-site halts into outcomes; the reconcile path contradicts both that and the terminal rule.

Cite: brief C10 terminal rule ("any site left halted, unready or undeployed gives `NETWORK_INCOMPLETE` naming it"), design "Terminal rule" ("attempt every eligible site ... Otherwise both exit `NETWORK_INCOMPLETE`").

Repair: capture reconcile/republish `DeployHalt`s per site into failed outcomes (preserving the specific code in the reason/output so the C15 assertions still see it) and continue; end `NETWORK_INCOMPLETE`. Non-affected pending holders that halt must also force `NETWORK_INCOMPLETE`, never a DONE with a site left deploying+pending. Multi-site test: one reconcile-halted site + one deployable site attempts both and exits `NETWORK_INCOMPLETE` naming the halted one. Consider routing the already-deployed `treeHash` read through the same capture.

### F3: network-mode rerun after LIVENESS_SKIPPED completes without ever running liveness

`finishActivatedDeploy`'s `recorded` check matches on deployment id + build-record hash only. A log written with `liveness_check.skipped` (first run halted `LIVENESS_SKIPPED`) counts as recorded, so a rerun — via the reconcile path, which runs before the legacy skipped-log follow-up — transitions, snapshots, closes the cycle, and reports DONE with liveness never performed, even when the rerun does not pass `skip_liveness_check`. Legacy per-site follow-up runs liveness in this case.

Cite: brief C10 ("checks liveness").

Repair: treat `liveness_check.skipped === true` as not recorded so the rerun performs liveness (or re-halts `LIVENESS_SKIPPED` when the flag is still passed); add a rerun test both with and without the flag.

## Nits

- N1: `run-network.ts` swallows STATUS render errors but writes `STATUS: <path>` into the run log unconditionally. Reason: the log asserts an artifact that may not exist. Record the render failure in the log instead.
- N2: `reconcilePendingSite.recordReconcileHalt` records the specific halt code in the ledger entry while plan D7 and `recordDeployFailure` use `DEPLOY_PENDING_RECONCILIATION` for post-pending halts. Reason: two recorders, two conventions; nothing branches on either value, but the plan letter and the code disagree. Align one way and note it.
- N3: `PurchaseApprovalSite` is declared identically in `satellite-ledger.ts` and `purchase-approval.ts` instead of importing the shared type. Reason: DRY; the two will drift.
- N4: the run-network reconcile loop runs even under `dry_run`, which can mutate the ledger (reset path) and call remote status. Reason: the skill promises dry runs mutate neither Cloudflare nor the ledger. The variant does not expose `dry_run` (report L3), but skill-level optional + the `siteHandoff` passthrough make it reachable; gate or remove the passthrough.

## Verification evidence

Inspection findings above are grounded in the reviewed head: resolve-gate.ts CLI/caps block, run-network.ts reconcile loop + skip-check + STATUS catch, deploy-core.ts `recorded` check + `recordReconcileHalt`, ledger.schema.json caps, purchase-approval.ts runner, offline seam, and all named tests. No reviewer rerun (no code change, report evidence complete).
