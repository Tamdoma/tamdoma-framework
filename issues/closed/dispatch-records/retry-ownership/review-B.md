# Review B: retry-ownership

Date: 2026-10-17
Base: `fabb2d1bed3e57b2d58f9ebb597f219176c9b0e9`
Reviewed head: `14fbf2a798b9e5e4e25e1e3ab4ef5dc3d08cc35a`
Verdict: **fix**

## F1: Failed predecessor admission baseline authorizes pre-existing dirty pages

Location: `.claude/hooks/infrastructure/step-commit.ts:160` in `resolveRetryTransfers`.

Real source: normal dispatch admission calls `captureStepBaseline`, whose Git subprocess can fail (including its existing two-second timeout or unavailable Git). That boundary intentionally admits the dispatch with `baseline.error` and empty entries. Existing `step-commit-baseline.test.ts` C6b already exercises admission-capture failure as a supported failure path. A later terminal stop can successfully capture the blocked attempt's snapshot after Git recovers.

The new transfer code tests only whether the predecessor's baseline contains the page. It never requires a successful predecessor baseline. An errored empty baseline therefore counts as proof that every page was clean at predecessor admission. On the next verified retry, a page that existed before the predecessor is committed as the retry's output, even when neither attempt changed it. This violates brief criterion 3 and the binding decision to hold pages dirty before the predecessor.

Proof: create an untracked declared page before admission, make Git unavailable only for that admission, restore it, complete the predecessor through the real residue-log completer, re-admit the same handoff and complete a verified retry. The admission really records `baseline.error`; no baseline or verdict is fabricated. The retry commits `rt-review-baseline-error/p1.md` without a hold. The added negative assertion fails while all 12 original cases pass.

Required repair: require usable predecessor admission evidence before treating absence from `baseline.entries` as cleanliness. Missing or errored evidence must hold the page with the missing proof named. Add the regression at the real admission/completion boundary.

Evidence, read back with `akrogon log`:

```
check review-B-admission-failure: 1 /home/ivan/Work/infra/tamdoma/framework/issues/open/dispatch-records/retry-ownership/implementation/check-review-B-admission-failure-1792271578467-1245012.log
```

The log prints `{"committed":["rt-review-baseline-error/p1.md"]...}` and reports 12 pass / 1 fail. `IMPLEMENTATION` below means this leaf's absolute `implementation/` directory.

## Verification

The report's criterion run is current for the changed test and helpers. The final head only amends the commit message relative to the recorded green head. I also ran the exact planned criterion command on the reviewed head: 12 pass, 0 fail, 85 assertions.

```
check review-B-criteria: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/dispatch-records/retry-ownership/implementation/check-review-B-criteria-1792271596985-1258191.log
```

The required cheap check was green in the implementation report. Its kept log was read. `akrogon verify --known-red` exited 0 and reused receipt `5a11371f-81ee-4726-bc82-ab1378bf6c04`, tree `0d79179e80d18ce755dc6cca6febf1968190f095`. No planned test, runner setting or filter was removed or disabled in this diff.

The optional six-suite neighbor command reported 36 pass / 13 fail / 1 error. Retrying the same six files reproduces that result. A fresh archive of the base commit, using the installed dependencies, reproduces the same named failures and missing-schema error. Both logs contain real test execution, including `blueprint commit: subject ...` failing with Git ENOENT and the passing-blueprint control failing with `README.md` instead of its output. The affected old fixture/runner configuration and Git wrapper are unchanged by this diff. This is pre-existing cross-file interference, not F1 or an introduced regression. The same six files with `--isolate`, as the existing hooks runner uses, pass all 79 tests. The known-red receipt covers configured checks only, not this optional ad hoc batch.

```
check retry-ownership-neighbors: 1 /home/ivan/Work/infra/tamdoma/framework/issues/open/dispatch-records/retry-ownership/implementation/check-retry-ownership-neighbors-1792271407056-1140090.log
check review-B-neighbors-paths: 1 /home/ivan/Work/infra/tamdoma/framework/issues/open/dispatch-records/retry-ownership/implementation/check-review-B-neighbors-paths-1792271596608-1254462.log
check review-B-neighbors-base-real: 1 /home/ivan/Work/infra/tamdoma/framework/issues/open/dispatch-records/retry-ownership/implementation/check-review-B-neighbors-base-real-1792271630314-1280283.log
check review-B-neighbors-isolated: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/dispatch-records/retry-ownership/implementation/check-review-B-neighbors-isolated-1792271613559-1262780.log
```

Discarded probe attempts: `review-B-neighbors-retry` used Bun filter syntax without the required `./` and executed no tests. `review-B-neighbors-base` passed Python through stdin, which the check runner did not forward, and executed no tests. Neither is proof. The corrected commands above executed the suites.

## Contracts and test changes

Read brief, design, plan, implementation report, ponytail guidance, docs/reference-index.md, hooks/AREA.md and hooks/README.md. Debate is disabled, so B positions/rebuttal artifacts do not exist. No AREA.md file changed. Retry ownership is documented in the changed module headers and state types; there is no separate existing retry-ownership documentation page to update. Phase close reads the same frozen lists through `commitSourcesFor`, preserving the drift gate.

Test-Change trailers in base..HEAD:

- `14fbf2a79`: `.claude/hooks/tests/step-commit-retry-ownership.test.ts` cites the successful auto-phase advancement deleting the live record, and the attempt record only existing after replacement admission. Both sources match live code and the changed fixture sequence. The committed-files assertions still enforce the page-commit outcome. Accepted.
- `e4a918fee` adds the test file and has no Test-Change trailer, which is appropriate for a new file under `src/test-files.ts`'s rule.

No Nits or operator actions. No source files edited or commits created during review. Temporary probe files were removed after saving this reproduction.

## F1 reproduction

Append this case to the existing retry-ownership fixture in an isolated copy, preserving its imports (the review copy used absolute imports), then run it with `akrogon run-check --name <label> -- bun test <copy.test.ts>` from the repository root:

```ts
test('review B: pre-existing page stays held when predecessor admission git status fails', () => {
  writeBlueprintState('auto-phase', 0);
  const first = makeHandoff('review-baseline-error', { blueprint: BLUEPRINT, phase: 'auto-phase', items: [u1('review-baseline-error')] });
  write(pg('review-baseline-error','p1.md'), 'pre-existing user bytes\n');
  const oldPath = process.env.PATH;
  process.env.PATH = '/no-git-for-admission';
  try { admit(first.rel, first.handoff); } finally { process.env.PATH = oldPath; }
  expect(dispatchRecord(first.rel).baseline?.error).toBeDefined();
  writeResidueLog(first.logPath, ['u1'], 'u1 remaining');
  completeDispatch(dispatchRecord(first.rel), { skillName: SKILL, argsPath: first.rel, handoff: first.handoff });
  const retry = retryHandoff(first);
  admit(retry.rel, retry.handoff);
  writeFactsLog(retry.logPath, [{ id: 'u1', result: 'done' }]);
  const lines = captureStderr(() => {
    completeDispatch(dispatchRecord(retry.rel), { skillName: SKILL, argsPath: retry.rel, handoff: retry.handoff });
  });
  console.error(JSON.stringify({ committed: committedFiles(), holds: lines }));
  expect(committedFiles()).not.toContain(pg('review-baseline-error','p1.md'));
});
```


## check.repair — 2026-10-17

Prior reviewed head: `14fbf2a798b9e5e4e25e1e3ab4ef5dc3d08cc35a`.
Repaired head: `b2ae5f05f915fae2f8f2fa0c2a18f231d769a66b`.

F1 repaired. `resolveRetryTransfers` now requires the predecessor's admission baseline to exist and have no capture error before checking whether the page was clean. Missing or failed evidence produces a path-specific hold naming the predecessor admission baseline. The existing dirty-page, identity, snapshot, coverage and drift checks remain in effect.

- Regression commit: `e9fd43ead7474c7ffa62b479966756d6fe4aaa13`. Adds one real admission/completion case, with a Test-Change trailer citing F1's Git-failure source. Existing expectations are unchanged.
- Fix commit: `b2ae5f05f915fae2f8f2fa0c2a18f231d769a66b`.
- Plan note: one dated implementation note connects the successful-predecessor-baseline requirement to brief criterion 3. No design change or new live action.

The regression ran red before the fix: the retry moved HEAD by committing the pre-existing page. After the fix, the same command passes all 13 cases and 95 assertions. This includes the original 12 planned cases written by A, proving all nine criteria against the repaired implementation. Both logs were read with `akrogon log`.

```
check repair-B-F1-red: 1 /home/ivan/Work/infra/tamdoma/framework/issues/open/dispatch-records/retry-ownership/implementation/check-repair-B-F1-red-1792271731482-1362036.log
check repair-B-F1-green: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/dispatch-records/retry-ownership/implementation/check-repair-B-F1-green-1792271739235-1362764.log
```

Command for both runs: `bun test ./.claude/hooks/tests/step-commit-retry-ownership.test.ts`, through `akrogon run-check`. The green run used the exact subsequently committed source/test bytes. No changes to helpers, fixtures, dependencies, or runner settings followed it.

A's review has no Fixes. Its N1/N2 remain deferred, with no scope expansion. B holds no reusable Nits. No handed-to-A items or operator actions. No temporary files were created in this repair.


Final verification: `akrogon verify` exited 0 on committed head `b2ae5f05f915fae2f8f2fa0c2a18f231d769a66b`; configured cheap checks passed, including hook typechecking. The kept log was read with `akrogon log`.

```
verify cheap: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/dispatch-records/retry-ownership/implementation/check-cheap-1792271775543-1363448.log
check repair-B-final-diff: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/dispatch-records/retry-ownership/implementation/check-repair-B-final-diff-1792271751960-1365469.log
```

Final diff inspection confirms only F1's test and transfer guard changed after the reviewed head. `git diff --check` passed and the code worktree is clean. Repair disposition: all Fixes repaired, ready for merge.
