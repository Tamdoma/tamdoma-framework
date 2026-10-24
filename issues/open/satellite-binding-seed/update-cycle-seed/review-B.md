# Review B: update-cycle-seed

Date: 2026-10-24. Phase: check.review. Verdict: **fix**.

Base: `89cec7291cc8107c3fcca6f66991a64593c8451c`.
Reviewed head: `0f098a95498abbfcb6bfba4c3f1ab826ee5719b9`.
Initial blind review. No peer review read. No product edits or commits.

## Fixes

### F1: criterion 2 lacks a successful cycle under edited cadence values

Location: `.claude/skills/write-satellite-publish-cadence/test/run-fixture.ts:340`.

The new case edits cadence with the ledger hash unchanged, proves stale-proposal refusal, then proves the edited cap causes `CAP_OVERFLOW`. It restores the original config before `--apply --force`. Consequently its successful cycle uses the original config, with a matching ledger hash. The real-inputs replay adds only a dry run with a stale hash. Neither proves the required outcome: cadence runs a cycle after the edit using the edited values while preserving `ledger.config_hash`.

This is a material verification gap against brief criterion 2, not a claim that the product currently fails. Keep the refusal arms and add a successful apply with valid edited cadence values and a proposal bound to those edited bytes. Assert the applied cycle, an observable result of the edited policy, and unchanged ledger hash. Run the existing planned fixture command after the final change and record red/green evidence for the added behavior.

Evidence: `check review-b-proof-locations: 0 implementation/check-review-b-proof-locations-1792846650110-2373483.log`, read back with `akrogon log`. Lines 337–342 show refusal, config restoration, then apply. Existing green receipt: `check green-run-fixture: 0 implementation/check-green-run-fixture-1792846397721-2040770.log`.

Repair disposition: missing case in the existing fixture runner, requiring A under the check.repair handoff rule. No new machinery or operator action required.

### F2: criterion 6 has no region-edit refusal proof

Location: `.claude/skills/arch-plan-satellite-network/test/network-plan.test.ts:2070`.

The refusal test covers entity intake, domain, and target city on a snapshotless site. It never changes a site's region. Brief criterion 6 explicitly requires region-override refusal before any mutation, naming site and class. The remaining suite has no such update-run case. Removing region from the preflight's effective geography would leave these new cases green.

This is a missing named done outcome, not a speculative product defect. Add an affected site's region change with the required geography pools present so a missing-pool failure cannot satisfy the proof. Assert the classed refusal, unchanged final artifacts and cycle ideas, exactly one failed phase entry, and successful revert-and-rerun of that cycle. Use the existing `runPlan` fixture and planned `bun test .claude/skills/arch-plan-satellite-network/test/network-plan.test.ts` command, with current red/green evidence.

Evidence: `check review-b-proof-audit: 0 implementation/check-review-b-proof-audit-1792846617596-2351023.log` records the region/geography contract and suite search. `check review-b-proof-locations: 0 implementation/check-review-b-proof-locations-1792846650110-2373483.log` records all refusal arms. Both logs read back. Existing green receipt: `check green-network-plan: 0 implementation/check-green-network-plan-1792846365310-2010805.log`.

Repair disposition: missing case in the existing runner, requiring A under the check.repair handoff rule.

## Whole-diff assessment

The shared helper supplies the recorded seed to plan and both research previews. Init and plan retain pre-cycle drift refusal. Cadence removes only its ledger/live comparison. The identity preflight examines every affected site before persona temp writes, idea decisions, staging or ledger updates. Snapshot-backed identity/persona inputs and canonical ledger domains follow the design. The live config still participates in the phase input hash. No concrete product defect established beyond the proof gaps above.

Opened the changed plan skill and runbook plus the discover-providers and cadence contracts. Their behavior descriptions match the implementation. No changed `AREA.md`, deleted area file or lesson-line removal. Debate is off and there are no B debate artifacts.

## Verification

Read back the implementation's current green logs through `akrogon log`:

- `check green-init: 0 implementation/check-green-init-1792846368023-2028589.log`: 34 pass.
- `check green-network-plan: 0 implementation/check-green-network-plan-1792846365310-2010805.log`: 56 pass.
- `check green-dilutor-fit: 0 implementation/check-green-dilutor-fit-1792846370330-2029313.log`: 3 pass.
- `check green-pool-parity: 0 implementation/check-green-pool-parity-1792846372694-2029644.log`: 8 pass.
- `check green-run-fixture: 0 implementation/check-green-run-fixture-1792846397721-2040770.log`: fixture smoke passes.
- `check green-run-real-inputs: 0 implementation/check-green-run-real-inputs-1792846408658-2062256.log`: replay passes.
- `check cheap: 0 implementation/check-cheap-1792846545299-2199420.log`: configured verification green on reviewed head, as recorded by `akrogon verify` in the report.

The commands match the planned suites, with no filtering or disabled runner configuration in the diff. Product and test changes precede the cited green runs. No reason to rerun unchanged green checks: F1/F2 concern absent scenarios that the same runs cannot establish. No live actions, credentials or fixture grants needed.

Read `implementation/check-red-network-plan-1792844704946-451008.log` back. Its first failure is actually the pre-cycle-versus-update link-plan equality assertion, before reaching the drift arm, rather than the report's claimed config halt. That base output justifies removing that false equality assertion, but does not prove drift acceptance by itself. Other red arms demonstrate the removed halt. The new F1/F2 cases need their own evidence.

## Test-Change trailers

Inspected all trailers in base..HEAD using the installed `src/test-files.ts` path rule. All six existing test files changed in `900537181` have trailers:

- `network-plan.test.ts`: added C1/C3/C4/C5/C6/C7 cases, sourced to the brief.
- `init.test.ts`: added C4/C5 cases, sourced to the brief.
- `pool-parity.test.ts`: added C1 preview case, sourced to the brief.
- `dilutor-fit.test.ts`: added C1 preview case, sourced to the brief.
- `run-fixture.ts`: added C2 case and changed fixture comment, sourced to the brief. Coverage shortfall is F1.
- `run-real-inputs.ts`: stale-hash dry run changes to success, explicitly sourced to the removed cadence halt in the brief. Accepted.

`0f098a954` has one trailer for `network-plan.test.ts`: earlier binding refusal replaces the old draw-mismatch expectation, consistent with the new preflight contract. The removed pristine-output expectation is contradicted by the recorded base run. Pool staging/restoration and persona-arm changes allow the intended boundary to be reached. Accepted expectation corrections, with F2 still outstanding.

## Nits and operator actions

None. No reusable Nit recorded and no operator-only action required.

## 2026-10-24 check.repair

Read both initial reviews, the current brief/design/plan/report, and the repair rules. A records no Fix. B's F1 and F2 remain missing cases supported by existing runners and helpers, so both meet the explicit handoff exception: “A criterion whose proof lacks only a case, capture or recording that the existing runner and helpers can run goes under `Handed to A`.”

Confirmed HEAD remains `0f098a95498abbfcb6bfba4c3f1ab826ee5719b9`, the worktree is clean, and there is no diff from the reviewed head. The fixture still restores the original cadence config before apply, and the refusal test still has no region-edit arm. Evidence: `check repair-b-handoff-state: 0 implementation/check-repair-b-handoff-state-1792846877752-2530552.log`, read back with `akrogon log`.

### Handed to A

- F1 / criterion 2: existing `.claude/skills/write-satellite-publish-cadence/test/run-fixture.ts` runner lacks a successful apply with edited cadence values, stale ledger hash, and an observable edited-policy result. Add the case and current red/green evidence using `bun .claude/skills/write-satellite-publish-cadence/test/run-fixture.ts`.
- F2 / criterion 6: existing `runPlan` fixture in `.claude/skills/arch-plan-satellite-network/test/network-plan.test.ts` lacks region-edit refusal with the required pools present, no mutations except the failed phase entry, and revert-and-rerun recovery. Add the case and current red/green evidence using `bun test .claude/skills/arch-plan-satellite-network/test/network-plan.test.ts`.

No B-owned product repair, operator action, missing machinery, code edit or commit. No test inputs changed, so existing green evidence is retained without reruns. Request `check.fix` for A to complete the two proof cases, then return to B for re-check.

## 2026-10-24 check.review after check.fix

Verdict: **ready**.

Prior reviewed head: `0f098a95498abbfcb6bfba4c3f1ab826ee5719b9`.
Reviewed repair head: `eabe84341cf2aaf9bd5b86a8fed17f689d793e80`.
Base remains `89cec7291cc8107c3fcca6f66991a64593c8451c`. No branch refresh or rebase occurred, so the repair scope is the single tests-only commit between those heads. Worktree clean. Evidence: `check recheck-b-repair-diff: 0 implementation/check-recheck-b-repair-diff-1792847485897-3135380.log`, read back with `akrogon log`.

### Earlier findings

- F1 resolved. The fixture preserves the stale ledger hash, changes the edited cap from the refused `[0,0]` to `[0,1]`, binds the proposal to the edited config and successfully applies. It checks the audit cycle id, three emitted internal-link suggestions, one committed update cycle and unchanged recorded hash. The preceding CAP_OVERFLOW arm still demonstrates that edited policy is read, and the stale-proposal arm remains.
- F2 resolved. The added boundary test changes the kept site's region with the alternate geography pools present. It requires the site-specific binding refusal, exactly one failed phase entry, unchanged cycle payload and byte-identical artifacts across all paths. After restoring config and pool bytes it successfully replans the same open cycle. The earlier identity/domain test retains its artifact-equality recovery assertions.

### Current evidence

Read all these logs back through `akrogon log`:

- `check red-cadence-apply: 1 implementation/check-red-cadence-apply-1792847340673-3027390.log`: restoring the removed whole-config guard makes the fixture fail on CONFIG_HASH_MISMATCH instead of stale-proposal refusal. This deliberate break fails before the successful apply arm.
- `check red-region-arm2: 1 implementation/check-red-region-arm2-1792847324489-3019363.log`: deliberately ignoring the site's region in binding derivation misses the required preflight refusal and instead reaches PLAN_DRAW_MISMATCH. The new case fails its expected refusal assertion.
- `check green-fix-run-fixture: 0 implementation/check-green-fix-run-fixture-1792847373489-3042855.log`: planned fixture script passes with the edited-config apply.
- `check green-fix-network-plan: 0 implementation/check-green-fix-network-plan-1792847398239-3064400.log`: planned full file passes, 57 tests including the region case, none filtered.
- `check cheap: 0 implementation/check-cheap-1792847455875-3085253.log`: configured checks pass under `akrogon verify` on the repaired committed head, as recorded in the implementation report.

The final green runs follow the final test changes. The deliberate-break region run filters to its target case, while the green proof runs the entire planned file. No planned test or runner setting was disabled. Other criterion evidence remains valid because no product code, helper, fixture file, config or lockfile changed in the repair. No additional rerun needed.

### Repair trailer and contract assessment

`eabe84341` has both required `Test-Change:` trailers: `run-fixture.ts` cites brief criterion 2 / F1, and `network-plan.test.ts` cites brief criterion 6 / F2, including the schema-permitted optional region fixture field. Both match their changes. Replacing the successful apply's config restoration directly implements criterion 2 and preserves the preceding refusal assertions.

Reopened the plan route and cadence runbook contract. No documented product behavior changed in this repair. No AREA.md, lesson changes, product changes or new concrete defect introduced. No remaining Fix, reusable Nit or operator action. Request merge.

## 2026-10-24 merge attempt f0a77405-2466-4d35-866d-55946f0e89bc

Applied top and tested head: `eabe84341cf2aaf9bd5b86a8fed17f689d793e80`. Rebase target: `89cec7291cc8107c3fcca6f66991a64593c8451c` (`origin/main`). The worktree is clean and the target is an ancestor. No fetch, rebase, code edit or repair commit.

Evidence read back: `check merge-inspect: 0 implementation/check-merge-inspect-1792849434847-556183.log` and `check merge-causality: 0 implementation/check-merge-causality-1792849453926-559491.log`.

The command's red run `00c67b00-2399-4da2-b7cd-849bab7337c5` failed the configured command:

```
akrogon run-check --name 'verify' -- sh -c 'flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c '\''bun install --frozen-lockfile --backend=copyfile'\'' && akrogon guard own-modules && sh -c '\''bun run framework:verify'\'''
```

Read the complete retained log through `akrogon log implementation/check-verify-1792849402849-3995405.log`, then extracted the actual failures. Failures are dominated by timeouts: update-discard (5000ms), technical-page-inventory (5000ms), render-satellite setup, satellite-network assemble parity (60000ms), plan fit-binding test (5000ms), and multiple hooks setup/clone/runner timeouts. Hooks also reports temporary roots left after capture setup timeouts. Example: `check-ingest-input-completeness` receives a null subprocess status after 5442ms; shallow checkout times out after 30000ms.

Judgment: no demonstrated cause in the leaf diff. No runner, timeout, hook, fixture-install or root package configuration changes. The failing plan fit-binding unit exercises fresh-plan stale evidence, while the changed seed is equal to live on that path and update runs skip fit evidence. Unrelated suites time out together. Per Shared endings, started one unchanged-head rerun: `akrogon verify --attempt f0a77405-2466-4d35-866d-55946f0e89bc`, run `ad38031e-0292-4753-ba4b-3979af869f0a`.
