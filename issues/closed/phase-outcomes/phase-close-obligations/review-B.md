# Review B: phase-close-obligations

Date: 2026-10-09
Base: `495ef81382c71efdce5e5c8152909bef77c7bf7b`
Reviewed head: `55f0d9ceb8c69e9fd9656a4f561b114876cf2aec`
Verdict: **fix**

Initial blind review. Read config, brief, plan including implementation notes,
design, report, reference index, workflow/hooks area entries and ponytail.
Debate is disabled, so positions/rebuttal artifacts are absent as expected.
No peer review was read. Worktree was clean and no code was changed.

## Fixes

### F1: A failing dispatch can supply the proof that clears its own veto

Location: `.claude/workflow/scripts/advance-phase.ts:304-310`,
`:404`, `:506-523`.

Real source: `posttool/skill-completion.ts:150-303` is the shared completion
boundary. It evaluates unit facts at :213 **before** applying context-delivery
or Skill failure at :281-284. A worker can write a log with all units `done`
and then fail its Skill call. The same path records an execution hard break,
failure evidence and completed_at while leaving its evaluated units complete.
Context-delivery failure follows the same evaluation ordering.

Consequence today: `recordExcusedByProof` accepts those outcomes without
requiring evidence from a successful subsequent attempt. `supersededWindows`
also marks the same dispatch superseded, so `triageRefusals` drops its hard
break. The phase closes with the dispatch's failure still unresolved.
This violates brief criterion 4 / AC4 / D4: Skill failure and context-delivery
must veto every unit in the affected dispatch. Ordinary accepted leftovers
and proven successful retries remain valid cases.

Live reproduction used the real `completeDispatch`, evaluator, hook-state
persistence and advance CLI in a temp project. One manifest contained u1/u2;
one admitted handoff carried both; its log reported both done. Called
`completeDispatch(record, {skillName, argsPath, handoff,
skillFailure: 'worker tool failed after writing its log'})`, then ran
`advance-phase.ts --from units --manifest <that manifest>` without a retry.
Observed source state and CLI output:

```text
failure: worker tool failed after writing its log
hard_breaks: execution / execution-failure / same dispatch / phase units
CLI exit: 0
advance-phase: units -> review
Expected refusal exit 1, received 0.
```

Existing AC4 tests begin with failed evaluator units and add a successful
retry before close. They miss the real boundary where a failed dispatch's
own done facts already satisfy coverage. Repair should keep that dispatch's
veto until valid replacement evidence resolves the affected units and should
add a boundary regression for the reproduction above.

### F2: Same-handoff retries lose earlier attempts before preservation

Location: `.claude/hooks/infrastructure/hook-state-tracking.ts:92-114`,
`:162-183`, `:333-357`.

Real source: `pretool/declared-output-window.ts` calls
`openDeclaredOutputWindow` for an admitted Skill handoff. That API explicitly
allows replacing a completed blueprint dispatch, as also exercised by
`dispatch-outcome.test.ts`'s completed-record replacement case. Re-invoking
that handoff replaces its record at :114 without calling the new preservation
helper. The direct bind replacement at :333-357 has the same omission.

Consequence today: a normal same-handoff retry destroys the previous attempt's
opened/completed timestamps, failure and termination reference. Later close
or TTL cleanup can preserve only the replacement. This violates brief
criterion 6 / AC6 and the binding decision that attempt history remains
readable after hot-registry cleanup.

Live reproduction called real `openDeclaredOutputWindow`,
`recordDispatchFailure`, `finalizeDispatch`, then reopened and finalized the
same blueprint handoff. It called real `deleteBlueprintPhaseRecords` under
`mutateHookStateStrict` and read the persisted state.

```text
First attempt: opened T+10, failure 'first attempt failed', completed T+20
Retry: opened T+30, completed T+40
After close cleanup: attempt_records contains only <window>:T+30
Expected <window>:T+10 to exist, received undefined.
```

The four new preservation tests cover deletion and TTL pruning, but none
covers record replacement. Preserve the outgoing record before replacement,
using the same append-only helper, and verify both attempts survive cleanup.

## Verification

- Local rerun: dependency setup with configured flock, `hooks:parity`
  (23 passed), `contracts:verify` (passed with existing backlink-portfolio
  warnings).
- Local rerun: the six changed suites, using `bun test --isolate`,
  **116 passed, 0 failed**, 743 assertions. Files: close-attempt-records,
  phase-close-obligations, phase-advance-replays, unit-outcome-spine,
  residue-disposition-branches and session-lease-replay.
- Two additional isolated review probes: **0 passed, 2 failed**, both failures
  reproduced F1/F2 above. They exercised the real source APIs and CLI.
  Temporary probe source/logs were removed after recording the results here.
  No base rerun was needed: F1 traces directly to the changed proof and
  supersession rule; F2 demonstrates the incomplete new preservation contract.
- Reused report evidence: full selftest 2954 passed / 5 todo / 0 failed,
  typecheck passed, AC8 red on base / green on head, AC1 deliberate break red
  then restored green. No merge checks were run.
- AC1-AC3 and AC5-AC8's reported scenarios are backed by the passing targeted
  tests. AC4 and AC6 additionally have the concrete gaps above. Stage 8's real
  close predicates over real evaluator/triage data pass; its stand-in is removed.

## Documentation and changed-test source review

Opened the live close behavior in `parallel.md`, plus the rendered variant
review's findings contract and shared completion/registry writers. The docs
now describe evaluator coverage, accepted-current residue and active-scope
gate reruns. Their edits match the intended contract; F1/F2 are implementation
gaps against that contract. No AREA.md changed, so no changed-area path
listing was required.

`Test-Change:` trailers in `495ef813..HEAD`:

1. `8e17c780`: `.claude/hooks/tests/phase-advance-replays.test.ts` —
   close-rule Taken Q1-1a: per-unit evaluator proof replaces file-presence
   coverage and dispatch-history supersession; r2 rewritten, fixtures prove
   outcomes via fact logs.
2. `2b98350d`: `.claude/hooks/tests/unit-outcome-spine.test.ts` — added stage
   8 block running real close predicates over real evaluator/triage/termination
   outputs and deleted the stand-in; no existing expectation changed.
3. `55f0d9ce`: `.claude/hooks/tests/residue-disposition-branches.test.ts` —
   close-rule Taken Q1-1a: supersession needs per-unit evaluator proof,
   not a later clean record.
4. `55f0d9ce`: `.claude/hooks/tests/session-lease-replay.test.ts` —
   close-rule Taken Q1-1a: raced close needs u1 proven via fact log.

The replay/sibling expectation changes cite the binding close rule and
replace unsupported old coverage with real evaluator facts. The stand-in
removal implements AC9. These trailers justify the changed old expectations;
F1/F2 need new regression cases, not removal of those tests.

## Operator actions

None. No credentials, external mutation, or operator permission was required.


## check.repair — 2026-10-09

Repair base: `55f0d9ceb8c69e9fd9656a4f561b114876cf2aec`
Repaired head: `fd503c397a0d2949a0fccfe4e8a0a37d1f7949a5`
Disposition: every Fix repaired. Ready for merge checks.

### F1 repaired

- Regression commit: `0a9ef421d`.
- Fix commit: `a9f6a0e6b`.
- Before: `bun test --isolate ./.claude/hooks/tests/phase-close-obligations.test.ts`
  gave 9 pass / 1 fail. The new real-completion case expected refusal exit 1
  and received exit 0 after a failed Skill call had written both units done.
- After: the same file gives 10 pass / 0 fail. The regression proves refusal
  with the dispatch's own done facts, refusal after only u1 receives valid
  retry proof, then close after u2 also receives valid retry proof.
- Close's record excuse and hard-break supersession now share
  `unitsProvenComplete`. Execution/context-delivery hard failures require each
  unit's complete-current evaluator outcome to name a later completed
  replacement attempt without that hard failure. Ordinary residue proof and
  the separate worker-termination barrier retain their existing behavior.
- The sibling supersession fixture now carries `id: h-sup-new`, matching its
  actual written handoff and the evaluator's `attempt_id`. No old assertion
  was weakened. The fix commit cites this real fixture source in its
  `Test-Change:` trailer. Combined close/disposition suites: 23 pass / 0 fail.

### F2 repaired, also review-A F1

- Regression commit: `74288c788`.
- Fix commit: `fd503c397`.
- Before: `bun test --isolate ./.claude/hooks/tests/close-attempt-records.test.ts`
  gave 4 pass / 2 fail. Same-handoff admission lacked the first attempt key
  after close; same-args direct binding created no preserved attempt registry.
- After: the same file gives 6 pass / 0 fail. The two new tests exercise
  actual admission/finalization and direct receipt binding. They verify the
  replaced attempt's units, failure, completion and termination reference
  survive close or TTL cleanup, alongside the replacement attempt.
- Both record replacement sites call `preserveAttemptRecord` before
  overwriting. The helper and append-only key stay unchanged.
- Corrected the new cleanup assertion to expect the absent empty registry,
  as `deleteBlueprintPhaseRecords` actually deletes it at its final branch.
  This source/reason is in the fix commit's `Test-Change:` trailer.
- Combined preservation/dispatch-outcome suites: 25 pass / 0 fail.

### Required checks and criterion proof

All configured `checks` commands ran exactly through their configured
flock/dependency setup. Each completed with exit 0:

| Check | Result |
| --- | --- |
| parity | 23 pass / 0 fail |
| contracts | contracts: ok; existing backlink-portfolio warnings only |
| test | parity and contracts passed |
| test_changed | required AKROGON_BASE present; parity and contracts passed |
| selftest | 2957 pass / 5 existing todo / 0 fail, 19447 assertions, 202 files, 119.25 seconds |
| extra: hooks:typecheck | exit 0 |
| extra: git diff --check | exit 0 |

Full selftest output confirms every plan criterion:

- AC1: round 2 carries only unit 5 and closes.
- AC2: killed/proven/confirmed closes; unconfirmed and unproven refuse.
- AC3: a residue list does not prove other units.
- AC4: scoped HALT/effort, dispatch failures and the new self-proof regression.
- AC5: failed broad gate refuses; B-only rerun closes.
- AC6: close/TTL preservation plus both replacement regressions.
- AC7: checkpoint, restart freshness and all cohort refusal/wait scenarios.
- AC8: existing output with incomplete disposition refuses naming its unit.
- AC9: both real stage-8 close cases pass; stand-in stays deleted.

No merge_checks were run. Worktree is clean, all repair changes are committed,
and no temporary helpers or logs remain after their results were recorded.
No operator actions, A handoffs, or reusable Nits held by B remain.


## merge — 2026-10-09

Attempt: `9fb8f38e-8cc1-48ad-b8cb-0747036e0045`
Applied stack top: `dd61906c64fa514ff633db2b1a49934710cbe7dc`
Refreshed AKROGON_BASE: `2ccc3953415f2d40d2039365692a8c8dd999ebc0`
Carried member: `hero-role-fields` at `5c40e082abac756a19a66d4093bc341a085b2931`.

HEAD matches the requested recorded top. Worktree is clean. The command
applied this stack, so B made no commits, fetches or rebases in merge.
Configured parity, contracts, test and test_changed commands completed with
exit 0 on this top. Parity has 23 passed / 0 failed. Contracts reports ok
with the same existing backlink-portfolio warnings. test_changed used the
refreshed base above. The remaining selftest and framework merge verification
are recorded below when complete.

Gathered all five phase-outcomes leaf briefs. The other four leaf states are
merged, so this holder can complete that owner. Read the carried hero-role-fields
brief and composition-contract owner index: composition-contract still has
open action-function-checks and finished-site-review work, so this member
does not complete that owner.


### Merge verification result: red

Tested top: `dd61906c64fa514ff633db2b1a49934710cbe7dc`
Integration/rebase target: `origin/main` at
`2ccc3953415f2d40d2039365692a8c8dd999ebc0`.

Configured selftest completed with exit 0: 2975 pass / 5 existing todo /
0 fail, 19561 assertions, 205 files, 118.52 seconds.
Configured merge check `verify` ran its exact flock/setup and
`bun run framework:verify` command. It completed with exit 1.
Full failing output is retained in
`implementation/merge-9fb8f38e-framework-verify.log`.

The failing subcommand is `test:satellite-network`, 72 pass / 2 fail:

1. `v2 close order at 10 sites (one batch) > manifest, completion and gate
   closes land on network-human-gate`.
2. `v2 close order at 11 sites (two batches) > the same order holds with two
   batch records per manifest`.

Both fail at
`.claude/workspaces/seo/satellite-network/test/v2-close-order.test.ts:337`:

```text
10-site case:
Expected: missing unit outputs: site-10
Received: advance-phase: refused: manifest coverage incomplete for phase content-writing: missing unit outputs: site-1, site-10, site-2, site-3, site-4, site-5, site-6, site-7, site-8, site-9

11-site case:
Expected: missing unit outputs: site-11
Received: advance-phase: refused: manifest coverage incomplete for phase content-writing: missing unit outputs: site-1, site-10, site-11, site-2, site-3, site-4, site-5, site-6, site-7, site-8, site-9

framework:verify:core | test:satellite-network | Exited with code 1
framework:verify:core | Exited with code 1
error: script "framework:verify" exited with code 1
```

Source trace: `writeManifest` writes stub output files;
`seedBatchRecords` seeds completed records without evaluator outcomes.
`runCloseOrder` explicitly expects writing the last output file to make the
close succeed (:339-345). That old fixture contract contradicts the binding
close-rule Taken Q1-1a and brief criterion 8. The fixture needs real per-unit
evaluator proof for the existing units and then the last unit, preserving
its actual close-order regression. Merely changing the message assertion
would leave the later successful-close expectation invalid.

No code was changed or committed on the recorded top. Removed the Python
__pycache__ directory created by verification. No merged --check or push was
attempted because the required merge check is red. Routing through check.fix
with the supplied attempt ID as required by the applied-stack workflow.


## Solo merge — 2026-10-09

Attempt: `787c95d6-04df-4016-a925-ac62ec3fe8a1`.
Prior reviewed/repaired head: `fd503c397a0d2949a0fccfe4e8a0a37d1f7949a5`.
Fetched origin and rebased cleanly onto `origin/main` at
`2ccc3953415f2d40d2039365692a8c8dd999ebc0`; refreshed AKROGON_BASE to that target.
Rebased head before fixture correction: `90c3daa6ef5987b4b33ae5b7b5131b0a6f6258a3`.
No conflicts or resolution edits. Removed only generated untracked hero fixture remnants from the earlier carried stack.

The solo workflow permits correcting a wrong test exposed by integration in its own sourced commit. Commit `37e55fdf8` corrects the satellite close-order fixture against close-rule Taken Q1-1a and brief criterion 8. Completed batches now write fact logs and invoke the real evaluator; writing the final unit is followed by a new attempt proving only that unit. Rendered review artifacts satisfy the real review schema. Existing assertions remain unchanged.

Before correction, the isolated v2-close-order suite failed both cases (0 pass / 2 fail, 18 assertions), reproducing the prior merge refusal above. After correction, the same configured dependency setup and `bun test --isolate ./.claude/workspaces/seo/satellite-network/test/v2-close-order.test.ts` passed (2 pass / 0 fail, 70 assertions). `git diff --check` passed.

Tested head for the following required checks: `37e55fdf8`.

Required parity/contracts/test/test_changed passed. First selftest failed: 2963 pass / 5 todo / 4 fail. Full output retained in `implementation/merge-787c95d6-first-selftest.log`. Composition spine stage 11 build and stage 12 rendered coverage failed at composition-spine.test.ts:1448 with ENOENT during copyFileSync. Source files exist and are tracked; the destination services directories are absent from the committed scaffold because Git does not preserve empty directories. This source failure also exists on origin/main 2ccc3953. The solo workflow requires fixing a broken default branch forward using failing tests as criteria. The scoped correction creates the two destination directories before copying, leaving all assertions intact. Isolated composition-spine.test.ts now passes. Required checks will be rerun on the corrected head.

### Final solo merge verification: green

Tested head: `b96bf4219fe243bde9feb216dd605c34f37767d7`.
Rebase/integration target: `2ccc3953415f2d40d2039365692a8c8dd999ebc0`.
Composition fixture fix commit: `b96bf4219`; isolated suite 66 pass / 0 fail, 304 assertions.
All five configured checks reran on this head through their exact flock/setup commands and exited 0. Parity: 23 pass. Contracts/test/test_changed: passed, existing backlink-portfolio warnings only; test_changed used the refreshed base. Selftest: 2967 pass / 5 existing todo / 0 fail, 19537 assertions, 205 files.
Configured merge check `verify` ran its exact setup and framework:verify command and exited 0. Its repeated selftest also passed 2967 / 5 todo / 0 fail. Satellite-network suite passed 74 / 0 fail, including both corrected close-order cases. Deployment suite passed 352 / 0 fail. Browser parity ghost-target failures are deliberate negative fixtures, explicitly reported as expected failures and passing fixture checks. No advisory checks configured.
Removed only the Python cache generated by verification; worktree clean. No operator actions or external resources required.

Merged --check passed. Final merged call exited 0 but did not merge, reporting:
`rerun tested=b96bf4219fe243bde9feb216dd605c34f37767d7 pushed=c015433613edac18dc29bd6b914c9a7235c27793`
The command restacked onto remote target `264cc2f5bf46adf21577e199439149fc294f9308`, refreshed from config. Worktree is clean at `c015433613edac18dc29bd6b914c9a7235c27793`; rerunning all checks as required.

### Restacked verification: red

Tested head: `c015433613edac18dc29bd6b914c9a7235c27793`.
Integration target / refreshed AKROGON_BASE: `264cc2f5bf46adf21577e199439149fc294f9308`.
All four short configured checks passed on the restacked head. Configured selftest exited 1: 2966 pass / 5 existing todo / 1 fail, 19535 assertions, 205 files. Full output retained in `implementation/merge-787c95d6-restacked-selftest.log`.

Failing test: `residue gate runner > evidence gate on dist binds the build`, `.claude/hooks/tests/residue-gate-runner.test.ts:611`.

```text
[tamdoma][WARN][verification-gate-evidence-unbound-path] Evidence gate "ev-dist" evidence.path failed binding gateId=ev-dist skill=test-residue-runner
Expected: "site-evdist/dist"
Received: undefined
(fail) residue gate runner > evidence gate on dist binds the build
```

The initial tested head and its full merge verification passed, but the command required fresh checks after restacking, and this run is red. No claim about the root cause is made from the single failure. No merge_checks rerun or second merged --check was attempted. No push or completion line occurred. Routing to check.fix under the current attempt. Worktree is clean.


## check.review after A repair — 2026-10-09

Verdict: **ready**.
Base: `264cc2f5bf46adf21577e199439149fc294f9308`.
Prior restacked reviewed head: `c015433613edac18dc29bd6b914c9a7235c27793`.
Reviewed head: `a04ddb863`.

Reviewed only the repair diff from the recorded restacked head: one test fixture in residue-gate-runner.test.ts. No production code or assertions changed. Read the updated report, existing plan/design and gate binding source and documentation. Worktree clean. No AREA.md changes.

The recorded merge failure is resolved. The old fixture sampled built_at before seedDispatch sampled opened_at, so a millisecond boundary could make the build stale. resolveGateDistRootUncached explicitly rejects builtAt < openedAt. The repair seeds the dispatch first and binds built_at deterministically to opened_at + 1. This preserves the existing build-binding, acceptance and changed-output invalidation assertions, rather than relaxing freshness. The unchanged post-build-gate.md argument-binding contract requires this dispatch-relative freshness; no documented behavior changed.

Verification: dependency setup ran through configured flock before `bun test --isolate ./.claude/hooks/tests/residue-gate-runner.test.ts`: exit 0, 22 pass / 0 fail, 105 assertions. The repaired test now reports the intended missing-evidence-token finding with a bound build, and its acceptance/invalidation assertions pass. Reused report evidence: original fixture failed 4/25 isolated runs; repaired fixture passed 30/30; full post-repair selftest 2967 pass / 5 todo / 0 fail; parity/contracts passed. Retained diagnosis logs confirm lane full selftest 2967/0 and detached base full selftest 2949/0; the base log has 6 todo. No red-on-base comparison was established. No full rerun needed beyond the changed suite because the report supplies green full evidence and this diff is fixture-only. No merge checks run during review.

Earlier implementation findings F1/F2 remain repaired. No new blocking finding, reusable Nit, or operator action introduced by this repair.

### Test-Change trailers

The current base..HEAD trailers retain the previously accepted sourced changes: ca07aacdb phase-advance-replays (Taken Q1-1a); d10f56977 unit-outcome-spine (real stage 8 replacing stand-in); 3c03f12a2 residue-disposition-branches and session-lease-replay (Taken Q1-1a); 7996d44b2 phase-close-obligations (real-completion regression); 2cd7cc4dd residue-disposition-branches (actual replacement handoff identity); d68783bd6 close-attempt-records (replacement regressions); e2595f48d close-attempt-records (actual absent registry after cleanup); c01543361 satellite-network v2-close-order (Taken Q1-1a/brief 8). These were already reviewed in the earlier entries and introduced no further repair changes.

New trailer in a04ddb863: `Test-Change: .claude/hooks/tests/residue-gate-runner.test.ts deterministic built_at from dispatch opened_at; no existing expectation changed`. Its fixture change is justified by the recorded real hooks:selftest failure and the live freshness contract above. No old assertion was deleted or weakened.


## Applied-stack merge — 2026-10-09

Attempt: `aa7c7f6a-d8c3-42fe-86eb-903641982f16`.
Requested and tested top: `ebd198c899a494205c78ad2dbd18e8867cad1647`.
Integration target / refreshed AKROGON_BASE: `08a6c3a0de7de59c3dccbacaabbee0e68f7523a0`.
Carried member: deliverable-obligations. Worktree matched top and was clean. No commits, fetches or rebases made on applied top.

All five configured checks ran with their exact flock/setup and exited 0: parity 23 pass; contracts/test/test_changed passed with existing warnings only; selftest 3026 pass / 5 existing todo / 0 fail, 20038 assertions, 208 files. test_changed used the refreshed base.

Configured merge check verify ran its exact flock/setup and framework:verify command and exited 1. Full output retained in `implementation/merge-aa7c7f6a-framework-verify.log`. Failing suite test:satellite-content: 253 pass / 1 fail, 3577 assertions, 19 files. Failing test: `content-verify closes through the repairs_with branch with the gate handoff`, `.claude/skills/write-satellite-content/test/phase-close.test.ts:468`.

```text
error: advance-phase: refused: phase content-verify close refused: triage checker 5d9f9876ada3359d (/.spec/testing/gates/verify-1) for phase content-verify (disposition: open)
Expected: 0
Received: 1
framework:verify:core | test:satellite-content | Exited with code 1
error: script "framework:verify" exited with code 1
```

Gathered completion-owner context: phase-outcomes five briefs, log-contract two briefs (log-facts-reader already merged). This stack could complete both owners, but no completion occurred. No merged --check or push attempted because required merge verification is red. Removed only generated Python cache; worktree clean. Routing through check.fix with supplied attempt; no broadcast warranted.


## Solo merge — 2026-10-09

Attempt: `d035282e-bd1c-4dd4-84d2-fcc64bc73a49`.
Prior reviewed head: `a04ddb8630e018b2b78bc26bd6d5728dc9b6203d`.
Fetched origin and rebased cleanly onto origin/main at `08a6c3a0de7de59c3dccbacaabbee0e68f7523a0`; refreshed AKROGON_BASE to that target. No conflicts or resolution edits.
Resolved/tested head: `38662799a2c5003678f690684d582e607efedc76`.
No code changes made this pass. Initial hero fixture remnants became covered by the committed main fixture on rebase; worktree clean.

All five configured checks ran with exact flock/setup and exited 0: parity 23 pass; contracts/test/test_changed passed with existing warnings only; selftest 2997 pass / 5 existing todo / 0 fail, 19914 assertions, 206 files, 168.79 seconds. test_changed used refreshed base.
Configured merge check verify ran exact setup and framework:verify command, exited 0. Deployment suite: 352 pass / 0 fail. All other suites completed green. Removed only generated Python cache. No advisory checks configured, no operator action required.
Completion context remains all five phase-outcomes briefs; no carried member in this solo attempt and no log-contract completion is expected.
