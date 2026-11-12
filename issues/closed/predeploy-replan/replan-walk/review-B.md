# Review B: replan-walk

Date: 2026-11-11. Slot B, initial `check.review`, blind review.

Base: `9844951c892c14fa96bb97c34b779f97b15747b6`.
Reviewed head: `901630eb839d44a5230acf7924e6381ce5b46943`.
Verdict: **fix**.

## Fixes

### F1: Preview reports completed operator redesigns as pending

Location: `.claude/skills/arch-plan-satellite-network/scripts/network-plan.ts:925-955`.

Real source: an operator names a site in `00-network/homepage-design-request.json`, then completes that design round before replanning. `design-prep.ts:229-235,783` preserves `operator_named_sites` and writes `consumed_at` plus the emitted target in `design_revisions`. Once the saved package reaches that revision, `isConsumed` at lines 238-243 makes `operatorRedesign` false at line 559. These records persist through the fresh replan.

The new preview reads only `operator_named_sites` and unconditionally adds `operator request`, ignoring that completion contract. It tells the operator a finished, unchanged site will be redesigned even though the ensuing walk emits no design unit. This breaks D9's computed redo set and the design's binding that the preview state the redo each step actually performs.

Concrete command-boundary proof reused the existing c6 network/package/directions fixture in a temporary test copy, without changing the reviewed tree:

1. Run real `design-prep.ts` with an operator request for site-2. It writes `consumed_at` and `design_revisions: {"site-2":2}`.
2. Save the requested package revision 2 with unchanged plan inputs.
3. Run real preview, real unchanged replan, then real design prep.
4. Preview prints `homepage design redo: site-2 (operator request)` but prep exits 0 and its handoff directory is empty. The assertion that a finished site is absent from the preview fails.

Evidence: `check review-b-consumed-request: 1 /home/ivan/Work/infra/tamdoma/framework/issues/open/predeploy-replan/replan-walk/implementation/check-review-b-consumed-request-1794427704039-3023757.log` (read back with `akrogon log`). Both prep commands and the real planner ran. Setup first used the configured frozen install under `akrogon-install.lock`. Temporary test and fixture trees were removed after the run.

Repair the preview against the same request-consumption decision the admission path uses, and retain a regression covering a completed operator redesign followed by an unchanged replan. This is a product Fix with an existing proof boundary, not missing proof machinery.

## Verification and criteria

Read brief, design, plan, implementation report, changed code/tests, affected blueprint/runbook, planner and design skills, design save/repair instructions, and the reference index's shared-library contract. No AREA.md changed. No lesson line was removed. No current peer review was read.

The report names head `8249e15a2616e065f5bd1687e3a2913024f0d05e`; the handed-off head is its amended commit. Both have tree `4f07400cdb4d0ceb58c382677b2bf8f971bac7ae`, so the recorded proof inputs remain current. The amended trailer changes no source bytes.

Read back these implementation results with `akrogon log`:

| Criteria | Evidence under `implementation/` | Result |
|---|---|---|
| 1, 2, 8 | `check-walk-entry-file-1794427248982-2482742.log` | 6 pass, including declared/undeclared entry, live refusal with byte comparison, recovery route |
| 3, 4, 5, 6 chain, 7 | `check-walk-suite-1794427243404-2390954.log` | 264 pass across the full planner suite, including every walk case |
| 4 measured redo | same suite | 18 finished pages re-emitted, preview 19 units including the added page |
| 6 admission | `check-walk-c6-prep-1794427032521-2238799.log` | 59 pass |
| 6 save record | `check-walk-c6-record-1794427034753-2258792.log` | 15 pass |
| Changed chain binding | `check-walk-chain-fixture-1794427477277-2753303.log` | 9 pass |
| Configured cheap check | `check-cheap-1794427529497-2803178.log` | exit 0, including satellite fixture network |

The configured verification receipt is `20ff121c-654b-4d7d-85ab-44aafb6db966` in `issues/verify-runs.jsonl`, for the same reviewed tree: setup 0, cheap 0. No known-red cover or blocked configured check is needed. Full checks were not rerun because the tree is unchanged and the specific preview defect has its own proof.

The entry, design admission and save-record tests have recorded fail-before evidence. Read the c6 prep and record red logs: absent implementation yields no redesign handoff and no saved input record respectively, followed by the current green runs above. The planning record also supplies the deliberate c3/c4/c5/c7 breaks. The final full planner run follows the c6 directions and preview assertion changes. No planned test or runner is skipped or disabled by the diff.

Proof adjustments preserve the tested outcomes: the time token permits config validation to reach the live refusal; valid directions permit design prep to reach site admission; computed preview assertions replace the deliberately removed static description. The report describes these input corrections. No criterion or live action was widened.

## Existing base red

The report's retry command is `bun test ./.claude/skills/_shared/libraries/satellite-review-records.test.ts ./.claude/skills/_shared/libraries/tree-hash.test.ts`. Its head log is `implementation/check-walk-review-records-1794427477518-2758827.log`: 21 pass, 23 fail, 44 tests completed.

B repeated the identical command on a detached checkout of the base, after the configured locked install:

`check review-b-records-base: 1 /home/ivan/Work/infra/tamdoma/framework/issues/open/predeploy-replan/replan-walk/implementation/check-review-b-records-base-1794427757224-3083509.log`.

Read both logs whole. The same 23 named tests fail on both trees, with the same assignment-kind/schema and unknown-page-kind errors. Both runners finish normally with 44 tests. The leaf changes only `treeHashOrEmpty`'s exclusions argument in this library, with no plausible cause for these parser/schema failures. B agrees this ad-hoc suite is base red. It is outside configured checks and proves none of this leaf's criteria.

Seed-issue lifecycle filing: routing read from root `akrogon.yaml`, then own reports since 2026-11-09 (all states, limit 10), keyword search `satellite review records` (all states, limit 5), and supplied issue 611's body. Open issue 611 covers the observed defect. Posted nothing.

Last operation: found report https://github.com/Tamdoma/tamdoma-framework/issues/611
Next: none existing report found

## Test-Change trailer audit

Listed all trailers in base..HEAD and judged them using `src/test-files.ts`'s changed-file rule. Existing test files changed with no trailer: none.

- `e963bc71e0`: `.claude/workspaces/seo/satellite-network/test/v2-entry-phases.test.ts` — `replan-walk plan.synthesis — network-plan entry pin, live refusal composition, runbook route order`. Supported by criteria 1, 2, 8. Entry-list expectation must gain the declared phase.
- `e963bc71e0`: `.claude/skills/design-satellite-homepage/test/design-prep.test.ts` — `replan-walk plan.synthesis — walk c6 admission arms plus planInputs/personaName fixture options`. Supported by criterion 6. Existing package fixtures now model the saved input record.
- `e963bc71e0`: `.claude/skills/dev-render-satellite/test/package-output-signatures.test.ts` — `replan-walk plan.synthesis — walk c6 save-check record assertion`. Adds the record-writer proof without removing existing assertions.
- `e963bc71e0`: `.claude/skills/arch-plan-satellite-network/test/network-plan.test.ts` — `replan-walk plan.synthesis — replan walk c3..c7 chain proofs through the real consumers`. Adds criterion proofs, with no existing expectation weakened.
- `6af04f2c06`: `.claude/workspaces/seo/satellite-network/test/v2-entry-phases.test.ts` — `replan-walk implement — schema-valid NETWORK_ID required by satellite-network-config.schema.json; no expectation changed`. Supported by the real config schema and prior validation refusal.
- `6af04f2c06`: `.claude/skills/arch-plan-satellite-network/test/network-plan.test.ts` — `replan-walk implement — directions fixture seeds design-prep's emitPlanOnly precondition; no expectation changed`. Supported by the real admission flow at `design-prep.ts:488-509`.
- `b28a346b4d`: `.claude/skills/arch-plan-satellite-network/test/network-plan.test.ts` — `replan-walk implement — F5 assertion follows the replan-walk D9 computed preview line; intent kept`. Old static description is replaced by the planned per-site computed output.
- `fb1f5e9365`: `.claude/skills/design-satellite-homepage/test/repair-regressions.test.ts` — `replan-walk implement — fixture writes the record the save gate writes; assertions unchanged`. Supported by the new save writer, preserving real saved-package fixture semantics.
- `901630eb83`: `.claude/workspaces/seo/satellite-network/test/chain-evidence.ts` — `replan-walk implement — evidence-key input hash excludes the new admission sidecar; render-binding intent kept`. Supported by renderer/package hashing consuming declared package inputs, while this sidecar is admission metadata. Existing render-input binding assertions remain.

## Grants and cleanup

No paid/model/live operation. `grants[]` is empty. The leaf's 55 completed check runs have matching start/end timing rows, including B's two local checks; no abandoned run was found. No count or cleanup blocker. B removed its temporary detached checkout, temporary test copy and two completed hc terminals. Reviewed worktree remains clean.

## Operator actions and nits

None. F1 is the sole blocking finding.


## check.repair: 2026-11-11

Prior reviewed head: `901630eb839d44a5230acf7924e6381ce5b46943`.
Repair head: `48f17c4f34019aa9e4002beb99797e79dd29e8df`.

F1 repaired. A's N1 describes the same consumed-request defect and is resolved by this repair. Neither review contains another Fix or an operator action. No handoff to A is needed.

- Test commit `0a71c6d97c`: one regression runs a pending operator request through real design prep, saves its emitted revision, then compares the unchanged replan's preview with real design prep. It checks both that a pending request appears and that the completed request disappears. The `Test-Change` trailer cites F1 and the real persisted request/revision contract. No existing assertion or expectation was changed.
- Fix commit `48f17c4f34`: move the existing completion predicate into `site-design.ts` as `isDesignRequestConsumed`, retaining its semantics, and use it in both admission and preview. Preview reads the saved package revision for operator-named sites and omits a consumed request's reason. Pending design, binding-repair and review-repair callers use the same predicate. No second completion rule or new file.
- Search: all four consumption decisions in the planner/design-prep pair now call that predicate. The old local `isConsumed` definition is removed. This is the first repair round.

Fail-before command, on reviewed product code with only the reproduction test added:

`akrogon run-check --name repair-f1-red -- bun test --timeout 300000 ./.claude/skills/arch-plan-satellite-network/test/network-plan.test.ts -t 'replan F1'`

`check repair-f1-red: 1 /home/ivan/Work/infra/tamdoma/framework/issues/open/predeploy-replan/replan-walk/implementation/check-repair-f1-red-1794427943676-3273057.log`.

The new test reaches a successful second prep with no site-2 handoff, then fails because preview still names site-2. The filter also runs the existing live-update F1 test, which passes.

Same command after repair, label `repair-f1-green`:

`check repair-f1-green: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/predeploy-replan/replan-walk/implementation/check-repair-f1-green-1794427983087-3311775.log` (2 pass). Both logs read back through `akrogon log`.

Setup used the configured frozen install under `akrogon-install.lock` before these dependency-using proofs. No model, paid or live operation was launched. All fixtures remain local temporary projects cleaned by their test harness.


### Current planned proofs on the committed repair head

- `check repair-planner: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/predeploy-replan/replan-walk/implementation/check-repair-planner-1794428084698-3329706.log` — `bun test --timeout 300000 ./.claude/skills/arch-plan-satellite-network/test/`, 265 pass. Includes all unchanged planned walk c3/c4/c5/c6/c7 proofs and the new regression. The c6 chain proof was written by A before B's repair and passes on this head. The c4 measured count remains 18 finished pages re-emitted for 19 preview units.
- `check repair-design: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/predeploy-replan/replan-walk/implementation/check-repair-design-1794428024431-3329702.log` — `bun test ./.claude/skills/design-satellite-homepage/test/ ./.claude/skills/dev-render-satellite/test/package-output-signatures.test.ts`, 139 pass. Includes A's unchanged c6 admission and save-record proofs, plus existing request-consumption and repair tests covering the extracted predicate's callers.
- `check repair-entry: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/predeploy-replan/replan-walk/implementation/check-repair-entry-1794428000021-3329698.log` — `bun test ./.claude/workspaces/seo/satellite-network/test/v2-entry-phases.test.ts`, 6 pass, criteria 1/2/8.

Read the kept logs back with `akrogon log`. Every done-criterion proof affected by the planner or shared library change was rerun after the last source/test edit. No current proof is blocked. No `merge_checks` were run. The existing unrelated ad-hoc base red retains the initial review's head/base judgment and issue 611, with no relevant code change to that parser.

F1 and A's same-mechanism N1 are resolved. No remaining Fix, reusable Nit, operator action or `Handed to A` item. No temporary files or helper scripts were added. The reproduction and fix are separate commits, neither carries a co-author. Worktree and diff-whitespace checks are clean. All five test terminals started for this repair were removed after completion. The first merge transition refused because this installed command requires an explicit green leaf receipt for the repair head. Running `akrogon verify` before retrying merge. No check ran during the refused transition.


Configured verification: `verify leaf 48f17c4f34019aa9e4002beb99797e79dd29e8df: green`, receipt `9edf676e-102b-4fff-916d-ac980d77fa93`, setup 0 and cheap 0. Kept output read with `akrogon log`: `implementation/check-cheap-1794428137989-3460686.log`. No known-red cover required. Verification terminal removed. Final disposition: repaired, all required proofs current and green, ready for merge.


## Merge: 2026-11-11, red land run

Attempt: `10fdccad-aee8-4161-a802-ec78ada4f419`.
Recorded rebase target / `batch.built_on`: `9844951c892c14fa96bb97c34b779f97b15747b6`.
Rejected tested head / applied top: `48f17c4f34019aa9e4002beb99797e79dd29e8df`.
Rejected merge verify run: `bb276d39-f6d1-4ae4-b377-9cc77fcf140f`.

The command's land run invoked `akrogon verify --attempt 10fdccad-aee8-4161-a802-ec78ada4f419`. Its configured merge command was exactly `bun run framework:verify`, exit 1. Setup exited 0. Receipt and kept log: `implementation/check-verify-1794428503484-3505399.log`, read through `akrogon log`.

### F2: Existing save-check test expects no write despite the required input record

Actual failing unit:

`check-site-design pinned renderer prepare > a 1.12.0-pinned package valid under both rule sets passes and writes nothing to the site root`

Location: `.claude/skills/_shared/scripts/check-site-design.test.ts:763-793`. The real save-check CLI succeeds and prints nothing, then `expect(after).toEqual(before)` fails. The only added snapshot entry is `/05-design-system/site-design/plan-inputs.json`. Short failing excerpt:

```text
+ /05-design-system/site-design/plan-inputs.json
793 | expect(after).toEqual(before);
error: expect(received).toEqual(expected)
```

Real source and causal fit: `test:homepage-design` runs this existing real-CLI fixture under the configured full merge suite. This leaf's `check-site-design.ts:407-412` intentionally writes the admission input record after a successful save check, as required by plan D7 and criterion 6's freshness behavior. The old test's blanket no-write expectation contradicts that new output contract. Preserve its original protection that the pinned renderer's scratch prepare does not mutate existing package/build/preview files while accounting for the required admission record.

This failure is caused by the leaf's diff, so it is not a base-red candidate and the unrelated-red retry rule does not apply. No full-suite rerun or known-red cover was launched. The receipt completed normally and contains a real named failing test. Other `[FAIL]` lines in the log belong to deliberate negative fixture checks; the named Bun failure above is the failing homepage-design unit.

### Handed to A

F2 requires a correction of an existing test expectation, which merge-issue excludes from B's repair authority (`B corrects no test expectation at merge`). No product code or test was edited in this merge pass. No operator action, covered launch or missing proof machinery.

A's narrow reproducing command, using the configured test script's isolation semantics:

`akrogon run-check --name merge-f2-red -- bun test --isolate ./.claude/skills/_shared/scripts/check-site-design.test.ts -t 'a 1.12.0-pinned package valid under both rule sets'`

Run that on the rejected head before correcting the expectation, then rerun after the correction. Keep the original no-mutation protection for existing files and cite D7/criterion 6 as the source for permitting the new record. Record rejected base/head, red output, corrected head and current green result in `implementation/report.md` as required for the subsequent re-check. No change to the planned criterion's outcome or live scope is needed.

Disposition: request `check.fix` under the existing merge attempt. No merge or push occurred.


## Re-check after check.fix: 2026-11-11

Prior reviewed / rejected merge head: `48f17c4f34019aa9e4002beb99797e79dd29e8df`.
Base: `9844951c892c14fa96bb97c34b779f97b15747b6`.
Reviewed repair head: `cbdbc6ecbc45d0d55869df4831b387a97ff420f8`.
Verdict: **ready**.

Reviewed only the repair diff: one commit, one existing test, seven added lines. No branch refresh or rebase is recorded or present in this repair range, so no range-diff is required. The worktree and whitespace check are clean. No product, runner, fixture, config, documentation or criterion changed.

F2 is resolved. The test asserts the required admission record was created, removes exactly that path from its in-memory after-snapshot, and retains the original before/after byte comparison for every other path, including the preview and malformed build-record sentinels. This matches D7 and keeps the pinned renderer's original no-mutation protection. F1 and A's same-mechanism N1 remain resolved by the unchanged earlier repair. No new blocking finding, Nit or operator action.

Repair trailer, judged against its cited source:

`Test-Change: .claude/skills/_shared/scripts/check-site-design.test.ts replan-walk check.fix — merge F2: the D7 save record contradicts the blanket no-write expectation; no-mutation protection kept for existing files`

D7 requires the real accepted-save output that contradicts the prior blanket assertion. This justifies the expectation correction. No test was skipped or disabled, and no runner command was changed.

The implementation report records the rejected configured command `bun run framework:verify`, the failure's added record path, rejected base/head, narrow reproducing command and current green result. Read back both logs through `akrogon log`:

- `check merge-f2-red: 1 /home/ivan/Work/infra/tamdoma/framework/issues/open/predeploy-replan/replan-walk/implementation/check-merge-f2-red-1794428606686-22776.log`: real CLI succeeds, then the old assertion fails on the added record, 1 named test completed.
- `check merge-f2-green: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/predeploy-replan/replan-walk/implementation/check-merge-f2-green-1794428615636-33073.log`: same command and filter on the corrected test, 1 pass. The only subsequent branch change is committing that repair; the tested case matches the current source.

Both commands use `bun test --isolate ./.claude/skills/_shared/scripts/check-site-design.test.ts -t 'a 1.12.0-pinned package valid under both rule sets'`. The report's base remains unchanged. This is an expectation correction with before/after evidence, not a product or proof-command change. Earlier criterion proofs remain current because their source and inputs are unchanged.

Current configured leaf verification receipt: `7a3471e1-41c3-4556-b37e-45725d47c173`, head `cbdbc6ecbc45d0d55869df4831b387a97ff420f8`, tree `6ba96b24c8a31727fe1ea54ca1699eee3da7de26`, setup 0, cheap 0. Read the kept output with `akrogon log`: `implementation/check-cheap-1794428677772-86206.log`. No known-red cover or blocked check. The full merge check will run again in the new merge attempt; this re-check does not claim that rejected suite is already green.

No documented behavior changed in this repair. No AREA.md or lesson line changed. No paid/model/live operation, additional proof launch, temporary helper, code edit or commit by B in this re-check. No repeated checks were needed because current evidence covers the exact repair. Ready for merge.
