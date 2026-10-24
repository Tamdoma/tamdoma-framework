# Review B

Date: 2026-10-21
Phase: check.review
Base: f963877cc5f7822da2b1eee8372788fafb7a30b2
Reviewed head: 3dae6a765656ee61587c31d75af3b1a8b9d76452
Verdict: fix

## Findings

### F1 — Criterion 5 lacks its claimed-dispatch handoff proof

Fix. Brief criterion 5 requires a verified handoff rerun whose dispatch record is already claimed to clear an older matching failure through pretool and both reconcile CLI paths. The pretool suite's only new record-less clear case (`pretool-skill.test.ts:1157`) seeds a positional skill, no dispatch record, and the exact same dispatch id in the pending entry and failure. It would still pass if that branch cleared only its own id, ignored phase, or supplied the wrong handoff path. No existing pretool case tests clearing an older handoff failure from a claimed dispatch.

The new CLI pending case (`effort-evidence-reconcile.test.ts:394`) does test an older handoff failure, but creates no claimed dispatch. The deferred case at line 418 uses `seedDispatch('defolder')` without a claimed override. The older claimed-dispatch cases test no-model-request/checker acceptance or an unverified record with no pending/deferred target, rather than the required verified older-failure clear.

Consequence today: criterion 5's named outcome has no test that would catch its failure through pretool, and the report's claim that all seven criteria are proven is unsupported. This blocks under the named done-criterion and missing-test rules, without asserting a demonstrated product defect. Trace: `check b-c5-trace: 0 implementation/check-b-c5-trace-1792575026170-3556087.log` and `check b-diff: 0 implementation/check-b-diff-1792574981356-3550425.log`.

Required correction: use the existing spawn-and-seed helpers to exercise a handoff pending entry with a claimed dispatch and a distinct older matching failure through pretool, asserting that the older failure clears and an unrelated failure remains. Cover the criterion's claimed-dispatch condition in the CLI pending/deferred proofs as well. Record current green evidence and the required red-before proof for the added bug cases, then correct the criterion mapping/report. No new proof machinery is needed. This is missing criterion proof for A under the check.repair handoff rule, not permission to change the locked design.

## Implementation assessment

The product diff follows D1–D7: one predicate and clear in hook-state-tracking, argument-kind-dependent path comparison, normalized paths, admission on any matching pinned mismatch, and shared clearing in all four verified sites. Own-id clearing remains unconditional within the shared clear. No-model-request behavior and excluded gate/checker/slot work remain unchanged. Recheck completion already reaches recordEffortEvidence. No additional concrete product defect found.

Read the brief, design, plan, report, ponytail guidance, reference index, hook area, hook README and residue-triage contract. No documented behavior changed. No AREA.md changed and no lesson line was removed. Debate is disabled, so absent positions-B.md and rebuttal-B.md are expected. Initial review remained blind and no code was edited or committed.

## Verification

- Current-head proof: `check b-criteria: 0 implementation/check-b-criteria-1792575027982-3552789.log`. After the configured locked setup, the exact planned four-file `bun test --isolate` command passed 132 tests, then `bun run hooks:parity` passed 23 tests. Logs read back with `akrogon log`. These runs postdate the latest test/helper changes.
- Existing configured-check evidence: `verify cheap: 0 implementation/check-cheap-1792574932738-3540479.log`, run by `akrogon verify` on the reviewed head as recorded in the report. Read back the log, including the hooks:typecheck lane. No code change or failing configured check required another full run.
- Read back C5 red evidence (`implementation/check-c5-reconcile-1792574038513-3490677.log`), which shows the older pending/deferred failures surviving on base, and C7 sensitivity evidence (`implementation/check-c7-clearing-break-1792574048933-3491248.log`), which shows the path-bearing failure wrongly removed under the deliberate break.
- The recorded proof-command correction to `--isolate` preserves the same cases and follows the configured runner. The report records old/new commands, the shared-process base failure, and deliberate-break evidence. Accepted under plan.synthesis's equivalence guard. It does not repair F1's absent scenario.
- `b-inspect` exited 1 only because the optional debate files do not exist. This is an inspection result, not a failed configured check or product test.

## Test-Change trailers

All four trailers are in commit 112262659b5f5ce773c81ca778850c2e91ec35d8 within base..HEAD. These four old files match src/test-files.ts's tests path rule. No other old test file changed.

- `Test-Change: .claude/hooks/tests/effort-failures.test.ts new admission cases (same-skill pair, different-skill pair, no-path rerun), new clearing cases (respelled path, mismatch rerun, no-path own-id clear), positional fixture test-positional-pinned, and the positional raw-args admission case repointed from dev-a to it — the dev-a failure is handoff-kind and is a false expectation under the new rerun identity (design standing section); no other existing expectation changed`
  Accepted. The standing design explicitly identifies this false handoff-kind expectation and requires a positional fixture. The diff preserves its assertion and changes its skill to match the intended contract. Other additions map to criteria 1–4 and 7.
- `Test-Change: .claude/hooks/tests/pretool-skill.test.ts new record-less verified positional clear case plus test-positional-pinned fixture; no existing expectation changed`
  Accurate as a description of additions for criterion 4. It does not prove criterion 5, as F1 explains.
- `Test-Change: .claude/hooks/tests/effort-evidence-reconcile.test.ts new pending-entry and deferred verified clear cases; no existing expectation changed`
  Accurate additions for older matching failures. Claimed-dispatch coverage remains incomplete under F1.
- `Test-Change: .claude/hooks/tests/phase-advance-replays.test.ts new two-handoff mismatch close test; no existing expectation changed`
  Accepted. The real hook and advance replay covers criterion 6 and asserts refusal after one rerun and advance after both.

## Nits and operator actions

None.

## 2026-10-21 check.repair

Read both initial reviews against reviewed head 3dae6a765656ee61587c31d75af3b1a8b9d76452. A reported ready with no Fixes or Nits. B's F1 is the only Fix. The worktree is clean and HEAD is unchanged: `check b-repair-state: 0 implementation/check-b-repair-state-1792575251998-3567072.log`, read back with `akrogon log`.

No product defect was demonstrated and no B-owned repair remains. No code, tests, plan or design were changed, and no commits were made. Existing green evidence remains applicable to the unchanged files. No operator actions are open.

### Handed to A

- F1: criterion 5 lacks a claimed-dispatch handoff case through the pretool record-less branch and the claimed-dispatch condition in the CLI pending/deferred cases. Existing tools are `bun test --isolate`, the pretool spawn-and-seed helpers, and the reconcile suite's seedDispatch/openPendingInlineCompletion/putDeferredProgression helpers. Add the missing cases, record red-before/current-green evidence, and update the criterion mapping/report. Exception: check.repair explicitly assigns a criterion proof missing only a case runnable with existing helpers to A.

Requested next phase: check.fix, with F1 handed to A and no B repair commits.

## 2026-10-21 re-check after check.fix

Prior reviewed head: 3dae6a765656ee61587c31d75af3b1a8b9d76452
Base: f963877cc5f7822da2b1eee8372788fafb7a30b2 (unchanged)
Reviewed repair head: 325740ab81b4b150b48b8646b0aae844050a400f
Verdict: ready

F1 is resolved. The new pretool case seeds a claimed handoff dispatch, a distinct older matching failure, and an unrelated failure on another handoff. The spawned pretool hook consumes the pending completion, clears the older matching failure, preserves the unrelated failure, and blocks the trigger spawn on that remaining failure. The fixture writes the actual handoff file before each case. Both CLI clear cases now seed claimed/completed dispatch records and retain their older-failure and unrelated-failure assertions. These cases prove criterion 5 through all three required sites.

Reviewed only repair commit 325740ab8: two test files, no product changes, no changed runner configuration, no disabled cases and no deleted assertions. No branch refresh occurred, so no range-diff is required. No documented behavior changed. No new Fixes, Nits or operator actions. Earlier product review remains applicable.

Evidence read back with akrogon log:

- `check b-recheck-diff: 0 implementation/check-b-recheck-diff-1792575595106-3754560.log`: repair diff, commit trailers, clean worktree and reviewed head.
- `check b-recheck-context: 0 implementation/check-b-recheck-context-1792575607120-3764132.log`: claimed dispatch seeds, CLI assertions and handoff-kind fixture.
- `check f1-full-proof: 0 implementation/check-f1-full-proof-1792575531580-3736112.log`: the planned four-file isolated command passed 133 tests on the repaired content after commit 325740ab8. This supersedes the initial 132-test proof for the edited files.
- `verify cheap: 0 implementation/check-cheap-1792575563957-3739703.log`: configured verification recorded on repaired head by check.fix; log inspected. No changed product inputs require repeating the earlier parity proof.
- Pretool sensitivity: `check f1-pretool-break3: 1 implementation/check-f1-pretool-break3-1792575497140-3728270.log` and `check f1-pretool-green3: 0 implementation/check-f1-pretool-green3-1792575488048-3711767.log`. The final test content fails when its clear call is disabled and passes with the call restored. The green3 run precedes break3, but the later full-proof run confirms the restored final content green.
- Pending CLI sensitivity: `check f1-pending-break: 1 implementation/check-f1-pending-break-1792575503331-3734988.log` and `check f1-pending-green: 0 implementation/check-f1-pending-green-1792575503522-3735090.log`. Disabled clearing leaves pc-older open; restored clearing passes.
- Deferred CLI sensitivity: `check f1-deferred-break: 1 implementation/check-f1-deferred-break-1792575506988-3735242.log` and `check f1-deferred-green: 0 implementation/check-f1-deferred-green-1792575507165-3735343.log`. Disabled clearing leaves df-older open; restored clearing passes.

Accepted the deliberate-break runs as sensitivity evidence for this test-only proof repair. They supplement the original base-red evidence for the product behavior, rather than claiming a new product fix. No missing evidence or specific concern requires another test run.

### Repair Test-Change trailers

- `Test-Change: .claude/hooks/tests/pretool-skill.test.ts new record-less verified handoff case with a claimed dispatch record and a distinct older matching failure — brief done-criterion 5 requires a claimed dispatch record through the pretool record-less path, previously unproven`
  Accepted: adds the missing criterion 5 case without changing existing expectations.
- `Test-Change: .claude/hooks/tests/effort-evidence-reconcile.test.ts claimed-at/completed-at dispatch seeds added to the pending-entry and deferred verified clear cases — brief done-criterion 5's claimed-dispatch condition in the CLI paths, previously unproven`
  Accepted: criterion 5 explicitly supplies the source for strengthening the existing fixtures. Their assertions remain intact.

No reusable Nits remain to record. Requested next phase: merge.
