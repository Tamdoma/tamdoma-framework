# Review B: crashed-child-stop

Date: 2026-11-18
Phase: check.review (initial, blind)
Base: `bba2d70e530493012504b32ba094eb2a33ba05f1`
Reviewed head: `5943cd8ee7c735d2d7938bf1174e57159e8ecdf3`
Verdict: **fix**

## Fixes

### B-F1: receipt drain queues a notice after a post-stop child launch invalidates the stop

Location: `.claude/hooks/posttool/posttool-skill.ts:273–280`; regression gap: `.claude/hooks/tests/crashed-child-stop.test.ts:526–548`.

Criterion: brief done-criterion 4 requires a child launched after the worker stop and before the receipt to leave the dispatch suspended, with no completion **or notice** from that old proof. This named scenario is blocking independently of incident frequency.

Trace: the existing `c4-voided-proof` boundary scenario holds the worker stop, calls `recordAgentLaunch(SESSION, WORKER, CHILD2, Date.now())`, then delivers the real forked Skill receipt. The fresh re-judge finds CHILD2 and returns a `child-not-terminal` refusal because its transcript is absent. The notice predicate accepts that refusal, since it checks only condition kind and the `Agent child` label. It never distinguishes a post-stop launch. `queueSuspensionNotice` therefore sets `notice_pending=true` on the open dispatch. The next orchestrator hook incorrectly presents an old-stop recovery notice while the newly launched child is live work.

Reproduction on the reviewed head: temporary copy of the existing test, with imports resolved to the worktree and only this assertion added immediately after its `dispatch stays suspended` assertion:

```ts
expect(dispatch?.notice_pending ?? false, 'C4: post-stop launch must emit no notice').toBe(false);
```

Ran only `c4-voided-proof` through `akrogon run-check --name review-b-c4 -- python3 <temporary-driver>`; the driver invoked `bun test --isolate <temporary-test> -t c4-voided-proof`. The same hook handlers, ledger fixtures and real transcript files ran without mocking the judge. Result: **Expected false, Received true**, 0 pass, 1 fail, 8 filtered out. The temporary driver and test were removed after the completed run.

Kept evidence, read back using `akrogon log`:

`check review-b-c4: 1 /home/ivan/Work/infra/tamdoma/framework/issues/open/crashed-child-stop/crashed-child-stop/implementation/check-review-b-c4-1795028670636-4011435.log`

Repair: invalidate the old stop's completion and notice eligibility when the worker acquired a child launch after it. Keep the dispatch suspended and add the missing no-notice assertion to the boundary regression. The committed C4 case currently asserts suspension, absence of completion evidence and the new child's condition, but not absence of a notice, so its green result does not prove the full criterion.

## Verification and scope

Read brief, design, plan, implementation report, standing design and lifecycle references before judging the diff. Reviewed all 11 changed files and the unchanged terminal rule, ledger launch/read paths, shared completion publication, notice drain and transcript launch inspection. No peer review was read and no product or test file was edited.

The absent-child proof body is moved unchanged from recheck. Recheck imports it and keeps its closure. Both live consumers pass recovered proofs to shared completion. The ledger-only writers remain unchanged. The normal suspension notice dedup key is identical between consumers, and completion overwrites the pending suspension line through the existing finalizer.

Read back these existing kept results rather than repeating unchanged checks:

- `check wave2-pick3: 0 implementation/check-wave2-pick3-1795028468792-3925852.log`: 9 pass, 0 fail on the reviewed head. All new cases ran after their latest changes. B-F1 shows the missing C4 assertion.
- `check lifecycle-regressions: 0 implementation/check-lifecycle-regressions-1795028510988-3928956.log`: 85 pass, 0 fail. The report uses five filename filters rather than the plan's five explicit paths. The actual log names exactly the five planned files and includes their cases, including lifecycle-prune C2e. No planned file or runner configuration was changed, skipped or disabled.
- `check pruned-child-replay: 0 implementation/check-pruned-child-replay-1795028518177-3937698.log`: 18 pass, 0 fail, including late terminal timestamps, unresolved Agent launches, prior starts and recovered proof provenance.
- `check hooks-typecheck: 0 implementation/check-hooks-typecheck-1795028527080-3940134.log`: exit 0.
- Implementation records `akrogon verify` green on `5943cd8ee7c735d2d7938bf1174e57159e8ecdf3`; its kept `check-cheap-1795028551474-3940859.log` was read back. No configured-check rerun was necessary for this unchanged head.
- `check crashed-child-stop-plan-red: 1 implementation/check-crashed-child-stop-plan-red-1795027756483-3539286.log`: 1 pass, 8 fail before implementation. The expected live completion and notice failures are present. The original C4 failure only proves its retained-condition assertion, not notice suppression.

All relative log paths above are under this leaf folder. No live or paid proof launched in review. Readiness has empty grants and retained lists. The only review proof was the local C4 diagnostic above. Before it, ran the configured locked setup successfully: `flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c 'bun install --frozen-lockfile --backend=copyfile'`.

`git diff --check <base>...HEAD` passed. Worktree remained clean at the reviewed head. No known-red disposition applies: the reproduced failure is in this leaf's changed receipt behavior and directly violates criterion 4.

## Documentation and AREA paths

Opened `.claude/workflow/orchestrator/invoke-contract.md` Step 6, `.claude/hooks/AREA.md`, `.claude/hooks/README.md` and `docs/reference-index.md`. The two changed clauses document the new shared proof and queued suspension notice, and the reference index still reaches the hooks area.

One root-shell Python listing extracted AREA backtick paths and checked exact repository paths or matching repository suffixes. Every source/doc pointer resolves, including `agent-ledger.ts`, `effort-evidence.ts`, `hook-state-tracking.ts`, `infrastructure/absent-child-proof.ts`, `recheck-completion.ts`, `harness/run-hook.ts` and `scripts/run-verification-gates.ts`. `tests/` is the existing `.claude/hooks/tests/` context-relative directory. `.spec/`, its state file and ledger directories are generated runtime paths absent in this clean worktree, not dead source pointers. No documentation finding.

## Test-Change trailers

`git log bba2d70e530493012504b32ba094eb2a33ba05f1..HEAD --format='%H%n%(trailers:key=Test-Change)'` lists no Test-Change trailers in the six commits. Under `src/test-files.ts`, the sole changed test path is `.claude/hooks/tests/crashed-child-stop.test.ts`, newly added in `8665d45e247ae6975e8d7a45da302f08d02751df`; no existing test, fixture or expectation was changed or deleted. No trailer is required for that new file.

## Operator actions

None.

## Nits

None.


## 2026-11-18 check.repair

Incoming reviewed head: `5943cd8ee7c735d2d7938bf1174e57159e8ecdf3`.
Repaired head: `e95f863af0d9c8d0a0ad500b3c4d2f5fe420332a`.

Read both initial reviews. B-F1 is the only Fix. A's N1 abbreviated AREA filename resolves to the existing infrastructure module and is not a defect; N2 is cosmetic wording with all required notice fields present. Neither requires repair or supplies a reusable Nit held by B. No operator actions or handoffs remain.

### B-F1 repaired

- Test commit `6a65a0448`: adds the missing no-notice assertion to the existing C4 boundary reproduction, without changing any old expected value. Its final `Test-Change` trailer cites B-F1 and brief criterion 4 as the source.
- Fix commit `e95f863af`: receipt notices now require every refused child to appear in the held stop's original conditions. A newly observed child therefore prevents notice publication. The current re-judge still preserves suspension and the new child's condition; its transcript timestamp and ledger-event rules already prevent completion from a post-stop child ending. No second proof, new state, or transcript read was added.
- Searched both notice call sites and the shared proof. Only the held receipt crosses this stop/receipt interval; the bound stop evaluates current conditions directly. The shared notice writer and its completion behavior need no change.

Fail-before on the committed test-only head `6a65a0448`:

`akrogon run-check --name repair-b-c4-red -- bun test --isolate ./.claude/hooks/tests/crashed-child-stop.test.ts -t c4-voided-proof`

`check repair-b-c4-red: 1 /home/ivan/Work/infra/tamdoma/framework/issues/open/crashed-child-stop/crashed-child-stop/implementation/check-repair-b-c4-red-1795028808882-4176892.log`

Result: expected `notice_pending` false, received true; 1 failing C4 test.

Pass-after on `e95f863af0d9c8d0a0ad500b3c4d2f5fe420332a`, using the planned proof and existing cases authored by A:

`akrogon run-check --name crashed-child-stop -- bun test --isolate ./.claude/hooks/tests/crashed-child-stop.test.ts`

`check crashed-child-stop: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/crashed-child-stop/crashed-child-stop/implementation/check-crashed-child-stop-1795028822109-4184733.log`

Result: 9 pass, 0 fail, including C4's new assertion and the unchanged receipt-order notice case C2. This is a product repair accepted by the original planned proof, with the one permitted reproduction assertion added by B.

### Affected proof refresh

All below ran after the latest test and product edits, on the repaired committed head. Setup ran first with the configured install lock and frozen install; exit 0. Every cited log was read back using `akrogon log`.

- `akrogon run-check --name lifecycle-regressions -- bun test --isolate ./.claude/hooks/tests/lifecycle-prune.test.ts ./.claude/hooks/tests/lost-receipt-replay.test.ts ./.claude/hooks/tests/subagent-stop-handler.test.ts ./.claude/hooks/tests/subagent-stop-completion.test.ts ./.claude/hooks/tests/userprompt-controls.test.ts`: **85 pass, 0 fail**. `check lifecycle-regressions: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/crashed-child-stop/crashed-child-stop/implementation/check-lifecycle-regressions-1795028866610-4190190.log`.
- `akrogon run-check --name hooks-typecheck -- bun run hooks:typecheck`: **exit 0**. `check hooks-typecheck: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/crashed-child-stop/crashed-child-stop/implementation/check-hooks-typecheck-1795028846636-4190204.log`.
- Retained criterion 5's earlier **18/18** green replay proof, `check-pruned-child-replay-1795028518177-3937698.log`: its test, recheck entrypoint, shared proof, shared completion module and their inputs did not change. The receipt entrypoint is not imported by that replay test or recheck, so this repair does not invalidate that evidence.

The repair is exactly two added lines across the receipt handler and its C4 test. `git diff --check 5943cd8ee7..HEAD` passed, and the worktree is clean. No design, plan, docs, runner, fixture or dependency change. No live or paid operation, no temporary files created during repair, and all four proof terminals were removed after their completed results. No known-red judgment applies.

All Fixes repaired. No Handed to A items and no operator action. The first merge request refused because the new head lacked a green leaf receipt. Running `akrogon verify` explicitly on the committed repair before repeating the merge request; no phase movement occurred on the refused request.

Configured verification completed successfully: `verify leaf e95f863af0d9c8d0a0ad500b3c4d2f5fe420332a: green`. The final repair worktree is clean. B-F1 is closed, and the repair is ready for merge.
