# Review B: session-transport

Verdict: **fix**.

Base: `c71f316ec937efa3739b8ac2e8ecf6f1863dc313`.
Reviewed head: `4307ce80d94d00289394e7c237db08fddd40e47f`.
Initial blind review. Read B's positions/rebuttal, locked brief/design, plan, implementation report and check-issue/ponytail instructions. Reviewed all six changed files and the delivered serve contract. No peer review was read. No product files, tests or commits changed during this pass.

## Fixes

### F6 — successful close leaves a referenced 35-second timer

Location: `.claude/skills/_shared/libraries/page-measure.mjs:559–562`, `closeSession`.

Realistic source: `run-site-capture.ts` calls `closeBrowser` in its finally block after every real capture. `closeBrowser` now calls `closeSession`; its `Promise.race` starts a referenced `OP_TIMEOUT_MS + SERVE_CLOSE_GRACE_MS` timer and never clears it when the child closes normally. The browser, runtime and serve child are already gone, but the owner cannot exit until this timer expires. The same delay affects the other page-measure CLI consumers that close normally. This is a concrete shutdown/performance regression in the new lifecycle, against criterion 7's owner-liveness requirement and the leaf's capture-cost objective.

Reproduced using the real browser and installed blepsis, without a fake: a subprocess launches, opens a blank tab, calls `closeBrowser`, and prints `CLOSED`. It prints `CLOSED` and the runtime-removal message, then still fails to exit within eight seconds. The outer command asserts natural successful exit and returns 1 on that timeout. This is a completed negative observation, not a completed capture proof.

Evidence: `check st-review-b-close-natural-exit: 1 /home/ivan/Work/infra/tamdoma/framework/issues/open/capture-transport/session-transport/implementation/check-st-review-b-close-natural-exit-1792445052666-557231.log`.

Observed excerpt: `elapsedMs:8011`, `errorCode:"ETIMEDOUT"`, `stdout:"CLOSED\n"`, with runtime removed in stderr. The kept log records the command. Setup ran first under the configured install lock.

Required repair: cancel the shutdown timer on successful closure and on other completion/error paths, while retaining bounded termination for a child that does not close. Add a subprocess regression that closes a real session and exits naturally promptly after `closeBrowser`; the existing natural-owner-exit test omits `closeBrowser` and cannot catch this defect. Rerun affected lifecycle and capture proofs according to their input dependencies.

### F7 — criterion 5's late-reply outcome is not observed

Location: `.claude/skills/_shared/libraries/page-measure.test.ts:449–495`; report criterion 5.

This is a named-criterion proof defect. The fake schedules `eval slow`'s reply at 31,000 ms. The test awaits the local 30,000 ms timeout, sends `eval after` with a 30 ms reply, performs its final assertions, then removes its root. It neither waits for nor observes the late response. The kept green run finishes the entire test at 30,035 ms, so its assertion that the late reply was discarded has no supporting observation. The all-file run also finishes this case at about 30,033 ms. No other planned test exercises a late response. Code inspection suggests the id deletion is correct, but the criterion explicitly requires this outcome and its only test cannot catch its failure.

Evidence: `check st-c5-timeout-green: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/capture-transport/session-transport/implementation/check-st-c5-timeout-green-1792443509556-381178.log` records `[30035.49ms]`. The actual scheduled delay and early final assertions are in the reviewed test.

Required repair: use the existing Bun runner and fake to observe the delayed response arriving after timeout, with another caller still awaiting its distinct response. Prove the late response neither settles that caller nor kills/replaces the productive session. Keep the original once-only dispatch, timeout and sibling-success assertions. Record a current passing run and a deliberate break that the late-response observation rejects. No new proof machinery is needed. This missing criterion case belongs with A under check.repair's handoff rule.

## Verification and scope

The implementation otherwise follows the planned routing and registry design. The one-shot spawn body is preserved; full accepted ops route through serve; session empty failures bypass the one-shot heuristic; per-request timers and the silence window are separate; old-CLI failures carry the install diagnostic; case disposal leaves the session alone. An ambiguous op can have applied its effect, as the locked limitation states.

Independently rechecked preserved capture artifacts, without rerunning expensive captures:

`check st-review-b-artifacts: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/capture-transport/session-transport/implementation/check-st-review-b-artifacts-1792445093592-561308.log`.

Both fixture modes have identical 29-file inventories, identical PNG bytes, and equal parsed JSON after only timing/origin normalization. Both Stopsol outputs have 34 routes, widths 360/1440 per route and matching 137-file inventories. Original time files record base `3m36.359s` and head `1m39.965s`; no Stopsol values were compared. These observations support criteria 2 and 3 at the reviewed revision, but the lifecycle repair will change capture inputs and needs the planned refreshed proof.

Read the retained criterion logs, including the full page-measure run and the corrected returned-empty navigate case. The corrected case has its own subsequent green run (`check-st-c5-retry-green2-1792444324328-450401.log`), and its deliberate-break log shows three dispatches versus one. The older full-file result alone would not prove that final case change. Reported configured verification is green on the reviewed head, with kept `check-cheap-1792444950804-547102.log`; inspected that log. No proof-command correction was recorded, no planned case was disabled or removed, and no extra full-suite run was required for this review.

Documentation: inspected the index, skills AREA, browser-automation connector page and changed source header. The connector describes a separate direct CLI surface. No documented public caller behavior changed, and no AREA file is changed in this diff.

## Test-Change trailers

All seven trailers in base..HEAD are accounted for below. Paths are relative to the repository root. Existing scenario assertions remain, with adaptations justified by the locked serve transport and criteria 1/7/9.

| Commit | Exact path | Source/reason and judgment |
|---|---|---|
| `0c6f0ebcc` | `.claude/skills/_shared/libraries/page-measure.test.ts` | Serve-capable lost-reply fake, new criterion cases, accepted-op real-profile proof. Matches locked design; accepted. |
| `0c6f0ebcc` | `.claude/skills/_shared/libraries/page-measure-full-id.test.ts` | Session-aware short-id fake preserves criterion 9's refusal; accepted. |
| `0c6f0ebcc` | `.claude/skills/_shared/libraries/page-measure-lifecycle.test.ts` | New real-session close proof for criterion 7; accepted, with F6 requiring additional regression proof. |
| `0c6f0ebcc` | `.claude/skills/dev-render-satellite/test/page-measure-case-browser.test.ts` | Extends isolation scenario with same-PID survival after case disposal; accepted. |
| `0c6f0ebcc` | `.claude/skills/test-verify/test/storefront-evidence.test.ts` | Dual-channel process/request shim preserves visit counts and proves criterion 1; accepted. |
| `e1e17e625` | `.claude/skills/_shared/libraries/page-measure.test.ts` | Recursive stub-bin mkdir allows the existing silent/dead scenario's second setup; accepted, no weakened expectation. |
| `4307ce80d` | `.claude/skills/_shared/libraries/page-measure.test.ts` | Uses retry-set navigate for the empty failure, making the original one-dispatch expectation discriminate; accepted against criterion 5 and the kept deliberate break. |

No operator actions or deferred Nits. F6 is a product repair; F7 is a missing criterion-proof case. Both must be resolved before merge.

## 2026-10-19 check.repair

Read both initial reviews. A has no Fixes. Repaired B F6; B F7 remains a criterion-proof handoff. No locked decisions, test expectations or live-action scope changed.

F6 reproduction commit: `529bf3ff78f3f36b063306c68f1810d9608630fe`.
F6 product repair commit: `2324891cf445c516cdc9becd7343957f23d7ac94`.

The new real-session subprocess test prints `CLOSED` after `closeBrowser` and requires natural exit within ten seconds. It failed with `ETIMEDOUT` before product changes and passed in 882 ms after the repair. The fix stores and clears the shutdown deadline in `finally`, so normal closure releases the event loop while the existing hanging-child termination bound remains intact. A search of `page-measure.mjs` found only this `Promise.race`; the ordinary operation timers and pending-request timers already have settlement cleanup. No adjacent cleanup was added.

The test commit's `Test-Change:` trailer cites F6's real `run-site-capture.ts` teardown source and names the exact lifecycle test path. No existing expectations were changed. The product commit changes only `closeSession`.

### Kept repair evidence

All paths below are under `/home/ivan/Work/infra/tamdoma/framework/issues/open/capture-transport/session-transport/implementation/`.

| Check | Result | Kept log |
|---|---|---|
| `st-repair-b-f6-red` | 1, new reproduction times out after `CLOSED` | `check-st-repair-b-f6-red-1792445266403-573628.log` |
| `st-repair-b-f6-green` | 0, same reproduction exits naturally | `check-st-repair-b-f6-green-1792445274241-575849.log` |
| `st-repair-b-c9` | 0, planned combined page-measure/full-id/case-browser command, 20 tests | `check-st-repair-b-c9-1792445367673-577300.log` |
| `st-repair-b-lifecycle-runtime` | 0, all 9 lifecycle/runtime tests | `check-st-repair-b-lifecycle-runtime-1792445330009-577898.log` |
| `st-repair-b-c1` | 0, planned capture process/op-count proof | `check-st-repair-b-c1-1792445313857-581069.log` |
| `st-repair-b-fixture-captures` | 0, both head card modes captured | `check-st-repair-b-fixture-captures-1792445323837-580676.log` |
| `st-repair-b-fixture-base` | 0, both base card modes captured with the same fixture input | `check-st-repair-b-fixture-base-1792445430610-594322.log` |
| `st-repair-b-c2-current` | 0, both 29-file inventories, PNG bytes and normalized JSON equal | `check-st-repair-b-c2-current-1792445437741-617699.log` |
| `st-repair-b-c3-captures` | 0, base then head Stopsol captures completed back to back | `check-st-repair-b-c3-captures-1792445740770-618090.log` |
| `st-repair-b-c3-inventory` | 0, both 34 routes × 2 widths, matching 137 files, head faster | `check-st-repair-b-c3-inventory-1792445749635-702414.log` |
| `akrogon verify` | green on `2324891cf445c516cdc9becd7343957f23d7ac94` | `check-cheap-1792445339522-582483.log` |
| `st-repair-b-scratch-cleanup` | 0, temporary base worktree and containing directory removed and absence checked | `check-st-repair-b-scratch-cleanup-1792445750454-702478.log` |

These current runs refresh criteria 1–9's existing proofs after the shared product file changed. The planned proofs written by A passed, including lifecycle/session teardown, the full combined scenario command, and real captures. The existing timeout test still has F7's known missing late-response observation, so its green result does not close F7.

Capture artifacts are retained under `implementation/repair-f6/`, with commands and times also recorded in the implementation report. Stopsol base wall time was `3m47.592s`; repaired head was `1m08.035s`, 70.1% lower. Each output has 34 routes, 68 PNGs and 69 JSON files. No Stopsol values were compared. The paired run reused the exact existing Stopsol scratch build and handoff, with no source-site writes, paid calls or new live actions. Other browser checks finished before the pair began.

Two preliminary invocations did not count as proof: `st-repair-b-c2`/`st-repair-b-c2-diagnose` exposed only a changed fixture `dist_root` in the manifest when compared with old artifacts; both base fixture captures were rerun with the identical current input path, without adding a normalization exception. `st-repair-b-c3-paired` failed before capture because `/usr/bin/time` is absent; the completed pair uses the plan's shell `time` builtin. No plan proof command was changed, filtered or weakened.

### Handed to A

- F7: criterion 5 lacks its planned late-response observation. Use the existing `bun test` runner and `BLEPSIS_SERVE_STUB` in `page-measure.test.ts` to keep another request pending across the slow reply's arrival, observe that reply, and prove it is discarded without changing the sibling result or session. This is the skill's missing-criterion-case exception. Add no machinery. Record a current green run and a discriminating deliberate break, then correct the report's claim that the old 30-second test observed the 31-second reply.

No operator action remains. F6 is repaired and verified. Transition requested: `check.fix` for A's F7 case.

## 2026-10-19 re-check after check.fix

Verdict: **ready**.

Original reviewed base/head: `c71f316ec937efa3739b8ac2e8ecf6f1863dc313` / `4307ce80d94d00289394e7c237db08fddd40e47f`.
B repair handoff head: `2324891cf445c516cdc9becd7343957f23d7ac94`.
Current reviewed head: `c9955e01b2b98e93541edbafeb8fe4342fb43bf1`.

Reviewed only the repair changes: B's F6 test/product commits and A's F7 test commit. No rebase or new base was recorded; the repair commits remain a straight extension of the reviewed head, with the same base. No unrelated main commits or original implementation surfaces were reopened.

F6 is closed. The `finally` clears the shutdown timer on closure or rejection, with the existing termination deadline retained. The committed reproduction was red before the fix and green afterward. The planned proofs by A, independently of B's new regression, passed on that product revision, including real session teardown, the combined scenario tests and both fixture/Stopsol capture proofs. A's later commit changes only the timeout test, so those product and capture inputs remain unchanged.

F7 is closed. The test now dispatches `eval across` after the original request's 30-second timeout and leaves it pending for four seconds. The original response arrives at approximately 31 seconds, during that interval. The sibling still returns `ACROSS-OK`, all pings return `PONG`, the original op is dispatched once, and all requests use the same serve PID. The deliberate misdelivery break fails with `Expected: ACROSS-OK; Received: LATE` at 31 seconds. After reverting the break, the full current test file passes, including this case at 34.306 seconds. The report's criterion-5 entry now distinguishes this observation from the inadequate earlier 30-second run.

Kept evidence read through `akrogon log`, all under the leaf's `implementation/`:

| Check | Result | Log |
|---|---|---|
| `st-c5-timeout-f7` | 0, repaired observation takes 34.308 seconds | `check-st-c5-timeout-f7-1792445922413-715400.log` |
| `st-break-latereply` | 1, deliberate wrong-caller delivery is rejected | `check-st-break-latereply-1792445956097-717237.log` |
| `st-fix-page-measure-all` | 0 after restoring product code, 16 tests and 87 assertions | `check-st-fix-page-measure-all-1792446044176-719425.log` |
| Current configured verification | green on the current head; all configured members complete | `check-cheap-1792446076442-728851.log` |

The two additional `Test-Change:` trailers are accepted: `529bf3ff7` names `.claude/skills/_shared/libraries/page-measure-lifecycle.test.ts` and F6's real capture-teardown regression; `c9955e01b` names `.claude/skills/_shared/libraries/page-measure.test.ts` and F7's missing late-reply observation. Original once-only dispatch, failure and sibling-success assertions remain. No planned case was skipped or disabled, no proof-command correction was needed, and the current whole-file run postdates the changed case and deliberate break.

No documented behavior or AREA file changed in the repair. Working tree is clean. No new Fix, deferred Nit, operator action or unresolved handoff remains. Existing evidence is sufficient, so no extra tests or captures were rerun during this re-check.

## 2026-10-20 merge attempt: red verification handed to A

Attempt: `7032b176-18ec-4979-bc74-8cc7203cc370`.
Rejected verify run: `1866c54f-0c37-43f2-b968-b11841897268`.
Rebase target / rejected run base: `5ee9b523642b53cd4bad131d8dbefcc6f8273522`.
Rejected tested head / applied top: `253d8fec8f4774adb18fb1596cd280e3959ee422`.
Prior reviewed base/head: `c71f316ec937efa3739b8ac2e8ecf6f1863dc313` / `c9955e01b2b98e93541edbafeb8fe4342fb43bf1`.

The command applied the rebase and ran `akrogon verify --attempt 7032b176-18ec-4979-bc74-8cc7203cc370`. Its `merge_checks.verify` command exited 1. Kept log read through `akrogon log`: `/home/ivan/Work/infra/tamdoma/framework/issues/open/capture-transport/session-transport/implementation/check-verify-1792447426516-1247125.log`.

Exact configured failing command and arguments:

```sh
akrogon run-check --name 'verify' -- sh -c 'flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c '\''bun install --frozen-lockfile --backend=copyfile'\'' && akrogon guard own-modules && sh -c '\''bun run framework:verify'\'''
```

Failing unit: `test:audit-design-impeccable`, `.claude/skills/test-audit-design-impeccable/test/variant-review-timeout-teardown.test.ts`, both `timeout child closes its browser and removes scratch on forced failure=%s` cases. The first expected status 0 and received 1; the second did not reach the expected forced-failure throw. The log records 6 passes and 2 failures in that member, followed by `framework:verify:rest-a`, `framework:verify:core`, and `framework:verify` exiting 1.

Decisive failure excerpt:

```text
TypeError: c.check is not a function. (In 'c.check(json, outDir)', 'c.check' is undefined)
at runSelfTestCase (.../review-variants.mjs:721:24)
```

Judged cause: this fixture supplies `timeoutMs: 1500`, a real one-variant capture and no `check` callback. It assumes the capture exceeds its deadline, then asserts `timedOut`. The session transport removes per-op startup cost, so the capture now completes before that deadline and emits `reviewed 1 variant(s)`. `runSelfTestCase` correctly enters its successful-capture validation branch, which expects the callback the fixture omitted. This is a timeout-proof assumption exposed by the leaf's intended speedup, not an unrelated intermittent failure. The full red log and live fixture trace establish the causal path. The rebase introduced no changes to this test, `review-variants.mjs`, or `page-measure.mjs` relative to the reviewed head.

This requires correcting the timeout scenario, not a mechanical generator/lint/schema repair. The merge skill forbids B correcting test expectations at merge, so no product or test edit was made, no blind retry was used, and no fetch/rebase/push was attempted. Working tree remains clean.

### Handed to A after red merge

- F8: make the existing timeout-teardown scenario actually exercise a deadline independently of capture speed, preserving its timeout, cancellation, no-late-page and cleanup outcomes on success and forced failure. Record the reproducing command red on rejected head `253d8fec8f4774adb18fb1596cd280e3959ee422` before the repair and green after, or the proof-command equivalence record if a command correction is needed. The red merge's reproducing verification command is `akrogon verify --attempt 7032b176-18ec-4979-bc74-8cc7203cc370` running the configured command above. Record command/arguments, rejected base/head, repaired base/head and passing rerun in `implementation/report.md` as required for a check.fix pass after a red merge ending.

Merge not completed. Requested transition: `check.fix`, under the same attempt id.

## 2026-10-20 re-check after red-merge repair

Verdict: **ready**.

Rejected merge base/head: `5ee9b523642b53cd4bad131d8dbefcc6f8273522` / `253d8fec8f4774adb18fb1596cd280e3959ee422`.
Current reviewed base/head: `5ee9b523642b53cd4bad131d8dbefcc6f8273522` / `d0f057a951665b53df7a55f7a6a4a2610f0899e5`.

Computed the required range-diff from original reviewed base/head `c71f316ec..c9955e01b` to the current base/head. All six prior leaf commits are patch-equivalent (`=`); the only added commit is `d0f057a95`. No conflict resolution changed the transport or its prior repairs. Kept evidence: `check st-f8-review-range: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/capture-transport/session-transport/implementation/check-st-f8-review-range-1792448051089-1881989.log`.

F8 is closed. The repair changes only the HTML input in `variant-review-timeout-teardown.test.ts`: an infinite script blocks its renderer, ensuring the capture is pending when the existing deadline fires. The real capture, abort/cancellation path, twenty-second no-late-page observation, process/runtime/scratch absence checks and both forced-failure scenarios remain exercised. No assertion or timeout bound was weakened, no callback was added to mask a successful capture, and no product code or new proof machinery was introduced.

The commit's `Test-Change:` trailer names `.claude/skills/test-audit-design-impeccable/test/variant-review-timeout-teardown.test.ts`, the F8 red-merge source, and preservation of timeout/cleanup/forced-failure assertions. Accepted against the actual speedup-triggered failure recorded above.

Read these kept logs through `akrogon log` under the leaf's `implementation/`:

| Check | Result | Log |
|---|---|---|
| `st-f8-red` | 1 on rejected head, both original cases fail; output includes `TypeError: c.check is not a function` | `check-st-f8-red-1792447561525-1463233.log` |
| `st-f8-green` | 0 after repair, both cases pass with all ten assertions | `check-st-f8-green-1792447602136-1480433.log` |
| `st-f8-mergecheck` | 0, full reproducing `framework:verify` command passes; fast and core stages both exit 0 | `check-st-f8-mergecheck-1792447985455-1586415.log` |
| Current configured checks | green on repaired head | `check-cheap-1792447654552-1539112.log` |

The full rerun includes both repaired cases, passing in 24.207 and 4.123 seconds. It retains the root-state guard and both verify stages, without filtering or skipping the rejected member. This is the failed merge check's required rerun, not a replacement with the targeted test alone. The report records the rejected attempt/run, base/head, failing callback/timeout outcome, repair head/base, rerun command and green result. No proof-command correction or changed acceptance result was needed.

F6 and F7 remain closed: range-diff confirms their patches are unchanged, and the full current verification is green. Prior fixture equality and Stopsol timing inputs are untouched by this test-only repair. No documented public behavior or AREA file changed. Working tree is clean. No new Fix, deferred Nit, operator action or outstanding handoff remains. No additional test run was needed during this re-check.
