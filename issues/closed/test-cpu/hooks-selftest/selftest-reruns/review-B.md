# Review B: selftest-reruns

Date: 2026-10-14. Phase: check.review. Verdict: fix.

Base: `3008d9008bf73b20cba2d208b96dd3b945db2534`.
Reviewed head: `fcb19c9689ff49bd24bdb48fe0f8ceef92c83cf3`.

Read brief, design, plan and implementation report before reviewing the whole diff. Debate is disabled, so positions/rebuttal artifacts are absent as expected. No peer review was read. No code was edited or committed.

## Findings

### F1 — Fix: prerequisite negatives are dropped without replacement coverage

Source and trace: the actual fixture lane `test:audit-satellite-network` requires Chrome; `run-fixtures.ts:3493` handles its absence. The actual manifest escape test and integration closure-proof test create symlinks and handle denied creation at `manifest-enforcement.test.ts:431-441` and `integrations/tests/lens-closure-proof.test.ts:729-731`. The csp-spine replay loads a committed recording at `csp-spine.test.ts:375-382`. The removed prereq-fails child runs exercised precisely these missing/denied prerequisites.

The report instead says those negative executions are dropped and cites the remaining throw statements. A successful run on a host with Chrome, recordings and symlink permission never executes those branches. Searching the affected test areas for `MISSING_PREREQ` found the implementations and the retained variant-count negative, but no replacement assertions for the removed missing-browser, csp recording or denied-symlink cases. The existing BROWSER_UNAVAILABLE case in run-fixtures tests prepare-rendered-review's product error, not the fixture lane's MISSING_PREREQ contract.

Consequence today: the leaf removes the checks that catch these prerequisite paths becoming skips or reporting the wrong prerequisite. This violates brief done-criterion 2, which explicitly names missing browser, missing recording and denied symlink, and the design's instruction to keep assertions no other test catches. Plan D3 and its coverage table cannot relax that brief outcome by calling coverage dropped. Restore the named outcomes through the cheapest existing boundary without spawning test files or self-tests, and map the actual replacement assertions in the report. This is a done-criterion defect, not a request for extra cases.

### F2 — Fix: the cleanup coverage mapping names cleanup code rather than assertions

Source and trace: the deleted scratch-writer-cleanup table ran the real `dev-cf-pages-deploy/test/deploy-core.test.ts` dry-run case and network-deploy case under a private TMPDIR, then asserted no corresponding root remained after exit. Their surviving helpers allocate roots at `_helpers/site-fixture.ts:37` and `_helpers/network-fixture.ts:95`, register them, and delete them in afterEach at lines 15-17 and 21-23 respectively. Those helpers contain no post-cleanup absence assertion. The deploy-core dry-run test at lines 58-67 asserts deployment output and ledger state, not scratch routing or cleanup. Searching this deploy test directory found no replacement scratch-absence assertion.

Consequence today: these normal deployment fixture runs no longer test the success-cleanup property the removed parent test caught. Calling rm in a cleanup hook is the behavior under test, not a test that detects its removal. The report's claim that every deleted writer-table case has its own cleanup assertions is therefore false for at least these real cases. This violates brief done-criterion 2's success/failure cleanup outcome and the standing design's duplicate-deletion rule. Supply accurate assertion-level mapping for the batch and retain the missing required properties in the child's own run, using existing helpers and no new runner.

## Verification

- Criterion 1: inspected every remaining spawn in the owned files. All invoke ordinary scripts, with no test-file or self-test child. verify-aliases is unchanged and remains the brief's exception. The new guard has red-first evidence in `implementation/check-reruns-guard-1792003112601-1214458.log`; its unchanged source and final owned-file state also ran green in the final junit suite.
- Criterion 3: final-head timing log `implementation/check-selftest-timings-1792004101727-2556397.log` records 3706 pass, 0 fail. Independently summed its logged test durations for isolation, cleanup, prereq-fails, prereq-fails-repair, verify-aliases and the new guard: 4940.78 ms. The report's junit total including file overhead is 4989 ms. Both are below 15000 ms.
- Required cheap check: implementation records green `akrogon verify` evidence after the last edit, with setup and cheap logs `check-setup-1792004160764-2813026.log` and `check-cheap-1792004187959-2813026.log`. No code change or specific cheap-check concern requires repeating it.
- The report's separate hooks:selftest run predates the final four deletions (3710 versus 3706 tests). B ran the exact planned command on the reviewed head: `akrogon run-check --name 'selftest-review-B' -- bun run hooks:selftest`, run `8b7ab49b-424c-4e92-be19-a8882403f2c0`. Exit 1: 3705 pass, 1 fail, 265.58 s. `size-fit copies live under disjoint os.tmpdir roots removed by cleanup` timed out after 30000 ms (reported 36691.99 ms). Log: `implementation/check-selftest-review-B-1792004542273-2997444.log`. Host load observed during this run: 46.30 / 33.66 / 20.55. The failing file and its scratch helper are unchanged in the diff; deleting other child runs has no plausible causal path to this copy test's timeout. B started one retry with identical command, args and cwd under the skill's retry rule, run `79f38021-b6c2-46bd-9ebe-a4cf67b12ec5`. Its result will be appended before phase submission. The first exit status was preserved directly from the runner, before any reporting pipeline.
- No documented behavior changed. Read the hooks AREA entry, hooks README and testing guide. No AREA file changed, and no deleted harness or page-line-missing pointer remains outside the guard's deliberate deleted-file list.
- No lesson lines changed. No live service mutations, fixtures requiring grants, environment blockers or operator actions.

### Current rerun result

Retry `79f38021-b6c2-46bd-9ebe-a4cf67b12ec5` exited 0: 3706 pass, 0 fail, 116.32 s. Log: `implementation/check-selftest-review-B-1792004685755-3464827.log`. The required hooks:selftest proof is now current on the reviewed head. Mark this proof **inconsistent** because the identical first run timed out and the retry passed. Both exit statuses and logs are retained. No further retry is needed. Final HEAD remains the reviewed SHA and the code worktree is clean. F1 and F2 remain blocking despite the green suite because their required negative and cleanup assertions are absent.

## Test-Change trailers

Path classification checked against installed akrogon's `src/test-files.ts`. All seven changed/deleted existing test or harness files have trailers. The new guard needs no trailer.

`9d94c8d287e6cdf7015e4abe84e5310fc3ac9d4b`:

- `.claude/hooks/tests/scratch-writer-isolation.test.ts`: brief criterion 1, removing test-file, selfcheck/self-test and overlapping driver reruns.
- `.claude/hooks/tests/scratch-writer-cleanup.test.ts`: brief criterion 1, removing writer table.
- `.claude/hooks/tests/prereq-fails.test.ts`: brief criterion 1, removing child reruns.
- `.claude/hooks/tests/prereq-fails-repair.test.ts`: brief criterion 1, removing copy-tree variant-count rerun.
- `.claude/hooks/tests/page-line-missing.test.ts`: brief criterion 1 and design A4, removing test-runner mutation rerun.
- `.claude/hooks/tests/harness/deny-symlink-preload.ts`: sole caller removed.
- `.claude/hooks/tests/harness/deny-csp-stage1-preload.ts`: sole caller removed.

`fcb19c9689ff49bd24bdb48fe0f8ceef92c83cf3`:

- `.claude/hooks/tests/scratch-writer-isolation.test.ts`: brief criterion 3, removing three costly script drives.
- `.claude/hooks/tests/scratch-writer-cleanup.test.ts`: brief criterion 3, removing the 15.7-second effort drive.

The cited criteria support eliminating reruns and meeting the cost target, but do not waive criterion 2. F1 and F2 identify the missing coverage that those trailers and the report must also satisfy. The effort driver's corresponding nonzero and caller-holder coverage remains in driver-failure-mode.test.ts:242 and :279. Page-line mutation deletion follows design A4. The private-root variant-count duplicate is replaced by the retained real check-script negative. No test expectation was changed without a cited source.

## 2026-10-14 check.repair

Read both reviews for reviewed head `fcb19c9689ff49bd24bdb48fe0f8ceef92c83cf3`. References below distinguish A-F1 from B-F1/B-F2.

Repaired A-F1 in commit `2afc9f637`: removed only the deleted page-line-missing test's timing entry. Before: the JSON contained `".claude/hooks/tests/page-line-missing.test.ts": 72` while the named file was absent. After: parsed JSON has no such key, and the file remains absent. `git diff --check` passed. No test-file path matched the change, so no Test-Change trailer was required.

The timing table is an input to the planned hooks:selftest proof, so B reruns that proof on the repair head: `akrogon run-check --name 'selftest-repair-B' -- bun run hooks:selftest`, run `6c09060d-e816-4a51-bdc1-40d32815366c`. Result will be recorded before handoff. The guard source and scanned files are unchanged, and no owned test's assertion or execution body changed, so earlier guard and cost evidence is retained. B runs neither akrogon verify nor merge_checks in this repair phase.

### Handed to A

- B-F1: exception is correction of test expectations. Restoring the deleted prerequisite-negative assertions corrects the leaf's own criterion-2 proof. Plan D3's explicit deletion also needs A's implementation reconciliation with the locked brief/design. B adds no reproduction test for a product bug that was not established.
- B-F2: exception is correction of test expectations. Restoring scratch-absence assertions and correcting their report mapping repairs the leaf's own criterion-2 proof, not a proven product defect. A must correct the expectations and show the resulting proof detects the missing cleanup.

No operator actions remain. No live grants were used. No code outside the single A-F1 timing entry changed.

### Repair proof and handoff

Planned hooks:selftest proof passed on `2afc9f6375a72a59be595a290c8629fc2793ec74`: exit 0, 3706 pass, 0 fail, 113.68 s, 24115 assertions. Run `6c09060d-e816-4a51-bdc1-40d32815366c`; log `implementation/check-selftest-repair-B-1792004847263-3802725.log`. This existing planned proof was not written by B and confirms the timing-registry repair. No retry was needed. Final worktree is clean. A-F1 is complete. B-F1 and B-F2 remain handed to A under the exceptions above, so the requested destination is check.fix.

## 2026-10-14 repair recheck

Verdict: **fix**. Prior reviewed base remains `3008d9008bf73b20cba2d208b96dd3b945db2534`. Reviewed repair range: `2afc9f6375a72a59be595a290c8629fc2793ec74..79f5e3e6eebff765711aacc278b51b9146fd0336`. B's prior timing repair is already verified; reviewed only A's new commits and their evidence. The report records no check.fix branch refresh, and the prior head is an ancestor, so no refreshed-branch range-diff is needed. No merge-rejection replay applies.

### Earlier findings

- B-F1 resolved: prereq-fails exercises the actual extracted recording and symlink gates in-process and invokes the actual fixture script for the no-browser case. Owner tests call those same gates. The original symlink fallback and failure behavior is preserved. The repaired hooks timing log records all four negatives passing.
- B-F2 resolved: all seven removed cleanup-table cases have absence assertions in their own cleanup sites. Worker brief-2 records targeted green runs for the ledger, workers deployment/build-tree cleanup, workers setup and renderer cleanup. B additionally ran the pages network case, which exercises network-fixture's new afterEach assertion: 1 pass, 0 fail. Lens's real escaping-symlink boundary also passed: 1 pass, 0 fail.
- A-F1 remains resolved: the deleted page-line-missing timing entry stays absent.

### F3 — Fix: restored no-browser test leaks its temporary bin directory

Introduced by repair commit `61c76b5a6`: `prereq-fails.test.ts:49-61` allocates `prereq-fails-bin-*` in pathWithoutChrome, then returns only the environment. Its browser test never removes the directory, on success or failure.

Actual source: the ordinary `bun run hooks:selftest` command in package.json runs this restored test. The checkout wrapper forwards process.env and checks checkout changes; it does not clean this outside-checkout temporary directory. Thus each direct hooks:selftest invocation leaves another directory and four symlinks on the host. The leaf's success/failure scratch-cleanup outcome and the criterion-2 repair apply to this newly restored prerequisite proof too.

Representative execution: `akrogon run-check --name 'recheck-browser-scratch-cleanup' -- sh -c 'bun test ./.claude/hooks/tests/prereq-fails.test.ts -t "headless-chrome case fails"\nproof_status=$?\npython -c "import os; from pathlib import Path; root=Path(os.environ[\"TMPDIR\"]); print(\"Browser prerequisite scratch remaining after test:\", [p.name for p in root.glob(\"prereq-fails-bin-*\")])"\nexit "$proof_status"'` ran the existing real browser-negative test, which passed, then listed `Browser prerequisite scratch remaining after test: ['prereq-fails-bin-VCp3Qu']`. Exit 0; run `ac52bc5a-e9ca-4c66-9bc9-13bae05ec45c`; log `implementation/check-recheck-browser-scratch-cleanup-1792006181918-1694242.log`. This is observed output of the real test, not a fabricated input. Akrogon's outer run-root cleanup removed the proof's remaining directory afterwards; direct hooks:selftest has no such outer cleanup.

Repair the ownership at its source: keep the allocated bin path accessible to the browser test and remove it in finally, including when the child run or assertion fails. Do not add a separate sweep, runner or fallback.

### Verification and deliberate breaks

The post-repair timing suite log `implementation/check-selftest-timings-1792005913057-1173493.log` has 3710 pass, 0 fail on the latest code-changing commit `88d49d0e0`. Its owned-file junit sum is 6694 ms, below 15000 ms. The subsequent `79f5e3e6e` commit changes metadata only. Current required cheap evidence is `implementation/check-cheap-1792005986697-1396697.log`; no code change requires repeating it.

The report lacked deliberate-break evidence for the rewritten assertions. B obtained it with existing focused tests, after running the configured locked setup:

1. Temporarily replaced requireStage1Recording's missing-path throw with return. `akrogon run-check --name 'recheck-prereq-deliberate-break' -- bun test ./.claude/hooks/tests/prereq-fails.test.ts -t 'stage-1 prereq throws'` exited 1: the real expectation failed with `Received function did not throw`. Restored the helper byte-for-byte from HEAD, then the same test under name recheck-prereq-restored exited 0, 1 pass. Logs: `check-recheck-prereq-deliberate-break-1792006107440-1538952.log` and `check-recheck-prereq-restored-1792006118407-1544347.log` in implementation/.
2. Temporarily removed the site-fixture afterEach rm call, keeping its new assertion. `akrogon run-check --name 'recheck-cleanup-deliberate-break' -- bun test ./.claude/skills/dev-cf-pages-deploy/test/deploy-core.test.ts -t 'dry run writes shaped deploy log'` exited 1: `Expected: false; Received: true` in the cleanup assertion. Restored the helper byte-for-byte from HEAD, then the same test under name recheck-cleanup-restored exited 0, 1 pass. Logs: `check-recheck-cleanup-deliberate-break-1792006118641-1544472.log` and `check-recheck-cleanup-restored-1792006125192-1550363.log` in implementation/.

Additional unchanged real boundaries passed via run-check: recheck-network-cleanup (network-deploy.test.ts, filter `satellite-network deploys every domain-ready affected site in order and renders STATUS`) and recheck-lens-symlink (integrations/tests/lens-closure-proof.test.ts, filter `symlinked evidence path`). Logs: `check-recheck-network-cleanup-1792006143180-1594926.log` and `check-recheck-lens-symlink-1792006142169-1594929.log` in implementation/.

These deliberate reds need no retry. No temporary source changes remain, no helper files were created, no commits were made in this review, and the worktree is clean at the reviewed head. No operator actions or reusable Nits remain.

### Repair Test-Change trailers

- `61c76b5a6` lists prereq-fails.test.ts, csp-spine.test.ts, manifest-enforcement.test.ts and integrations/tests/lens-closure-proof.test.ts, citing B-F1 and preservation of the actual prerequisite checks. These correspond to the repaired finding.
- `88d49d0e0` lists site-fixture.ts, network-fixture.ts, concurrent-ledger-write.test.ts, workers deploy-core.test.ts, workers setup-core.test.ts and run-render-sites.test.ts. Its `brief acceptance criterion 1` source is implementation/brief-2.md's first acceptance criterion, requiring post-removal absence assertions. These correspond to B-F2.
- `79f5e3e6e` carries an additional trailer for the newly added harness/prereq.ts. The commit changes no file; new files require no trailer. No old-file changes lack the required cited source.

No documented behavior changed in this repair. No AREA file or lesson removal is in the repair range. F3 is the only remaining blocker and is introduced by the repair, as required for recheck scope.

## 2026-10-14 check.repair: F3

Starting head: `79f5e3e6eebff765711aacc278b51b9146fd0336`. Repaired head: `44d7e748290b0678df286763522147f385b9cf78`.

The earlier coverage repair restored pathWithoutChrome's allocation but returned only its environment, so its caller could not clean up the bin directory. Searched hooks tests for pathWithoutChrome and prereq-fails-bin: one helper and one caller, both in prereq-fails.test.ts. Inspected the other temporary prerequisite directories in that file; they already have finally cleanup. The repair fixes ownership at the single allocation rather than adding a sweep: the browser test allocates bin, passes it to pathWithoutChrome, and removes it in finally. Setup, child execution and assertions are all inside that try/finally.

Commits, both confined to F3:

- `d8d32be92`: reproduction assertion added to the existing real no-browser fixture test. It asserts its temporary PATH directory is absent after completion. Test-Change cites B-F3's real hooks:selftest source and leak.
- `44d7e7482`: move bin ownership into the test and remove it in finally; keep the reproduction's absence assertion. Test-Change cites B-F3 and success/failure cleanup. No existing expectation was weakened, and no new test file, helper file, runner or dependency was added.

Evidence:

- Red before fix: `akrogon run-check --name 'f3-cleanup-red' -- bun test ./.claude/hooks/tests/prereq-fails.test.ts -t 'headless-chrome case fails'` exited 1, 0 pass / 1 fail, `Expected: false; Received: true` at the new absence assertion. Run `e2e6b685-e33c-4597-8845-ba8ce88412e7`; log `implementation/check-f3-cleanup-red-1792006319030-2015937.log`.
- Green after fix: same test under name f3-cleanup-green exited 0, 1 pass / 0 fail, 3 assertions. Run `a4745a37-bcb5-41f1-bdec-ebc6cf11b73f`; log `implementation/check-f3-cleanup-green-1792006335084-2056611.log`.
- Failure cleanup: temporarily forced the existing status assertion to expect 0, ran the same real no-browser case through run-check name f3-failure-cleanup, then listed prereq-fails-bin directories before outer runner cleanup. The deliberate assertion failed as expected (exit 1), and the read-back printed `Browser prerequisite scratch remaining after failed assertion: []`. Run `b69e9025-0fad-4359-a79b-8336e57400a5`; log `implementation/check-f3-failure-cleanup-1792006360110-2119742.log`. Restored the file byte-for-byte from repaired HEAD afterwards. This deliberate red is complete proof of failure cleanup and needs no retry.
- Criterion 1 guard: the planned `akrogon run-check --name 'reruns-guard' -- bun test ./.claude/hooks/tests/selftest-reruns.test.ts` exited 0, 1 pass. Run `71c2ba2a-8302-44dc-8ca3-c886b9556110`; log `implementation/check-reruns-guard-1792006360286-2121285.log`.

The changed owned file requires current full hook and timing proof. B started `akrogon run-check --name 'selftest-f3' -- bun run hooks:selftest --reporter=junit --reporter-outfile=/home/ivan/Work/infra/tamdoma/framework/issues/open/test-cpu/hooks-selftest/selftest-reruns/implementation/selftest-f3-junit.xml`, run `e60a2cb9-ee4a-4f35-b286-454135fc0400`. This uses the planned hooks:selftest runner with the existing junit reporting arguments to obtain both current suite and cost evidence in one execution. Result and owned-file sum will be appended before phase submission.

No Fix is handed to A and no operator action remains. Earlier F1/F2 repairs and A-F1 are retained. B writes no additional tests beyond F3's reproduction, and runs neither akrogon verify nor merge_checks. No unrelated code or document changed.

### Final F3 proof and cost decision

Re-read brief.md, plan.md and design.md, including the updated standing cost rule at line 36, after the operator's contract-change message and before computing the cost result. No idle-host condition is applied. The proof was already executing when the message arrived; host load was sampled near its completion at 21:34:37 CEST (1-minute load **25.02**) and after completion at 21:34:57 (**22.22**). No waiting for load reduction occurred.

Run `e60a2cb9-ee4a-4f35-b286-454135fc0400` exited 0: **3710 pass, 0 fail, 24121 assertions, 111.62 s**. The existing planned full hook suite, which B did not write, passes on repaired head `44d7e748290b0678df286763522147f385b9cf78`. Log: `implementation/check-selftest-f3-1792006484442-2154325.log`; junit: `implementation/selftest-f3-junit.xml`.

Parsed junit testsuite times: prereq-fails 457.469547 ms; prereq-fails-repair 378.361086 ms; scratch-writer-cleanup 159.728301 ms; selftest-reruns 10.923102 ms; scratch-writer-isolation 5463.972492 ms; verify-aliases 184.651669 ms. Total **6655.106197 ms**, under **15000 ms**. Complete green run under cap passes under the new operator rule; no retry is required. This is current evidence for all changed criterion inputs, with earlier unrelated proof retained.

F3 is resolved. The final worktree is clean and git diff --check passes. Both F3 commits have the required Test-Change trailer. No Fix, handoff, operator action or reusable Nit remains. Requested destination: merge.

## 2026-10-14 merge attempt 2b3b95c6-6024-4bd0-a588-d9801eb4de31

The command already rebased this leaf onto `96e0b9d35aa7c55ba28562f9ae8aa92c7411c5d2`, producing recorded top and current HEAD `0823424ea96e6b55165a76c9be95a7f5020c87f8`. Worktree clean. B did not fetch, rebase or commit. Independently ran `git range-diff 3008d9008..44d7e7482 96e0b9d35..0823424ea`: all nine leaf commits map with `=`, with no changed diffs or conflict resolutions. Prior acceptance and repair evidence remains applicable to the leaf changes.

Started the authoritative stack verification: `akrogon verify --attempt 2b3b95c6-6024-4bd0-a588-d9801eb4de31`. Setup completed with exit 0; log `implementation/check-setup-1792006559469-2430597.log`. The full merge command is still running; its receipt and phase results will be appended before completion. Read the completion owner's epic/issue indexes and all eleven current leaf briefs under test-cpu. No missing environment values or new live grants are required by this leaf.

### First merge verify: red, one unchanged-head retry

First verify exited 1 on recorded rebased base `96e0b9d35aa7c55ba28562f9ae8aa92c7411c5d2` and tested head `0823424ea96e6b55165a76c9be95a7f5020c87f8`. Failing configured merge command: `akrogon run-check --name 'verify' -- sh -c 'flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c '\''bun install --frozen-lockfile --backend=copyfile'\'' && akrogon guard own-modules && sh -c '\''bun run framework:verify'\'''`. Log: `implementation/check-verify-1792006985095-2430597.log`.

Failure inside framework:verify:rest-b's `test:emdash-kit` (`bun test ./.claude/skills/dev-build-astro/test/emdash-kit/`): `(fail) (unnamed) [6160.20ms]`, `a beforeEach/afterEach hook timed out for this test`, between cache-response.test.ts's final passing case and the next e2e.spec.ts header. The leaf diff touches no dev-build-astro file, EmDash dependency, package configuration or shared runtime helper used by that lane; the changes remove child reruns and add test-local prerequisite/cleanup checks. No plausible causal path from this diff to that unrelated hook timeout was found. This is not classified as a base defect.

Under the merge skill's unrelated-red rule, B started exactly one retry of `akrogon verify --attempt 2b3b95c6-6024-4bd0-a588-d9801eb4de31` in the same worktree with unchanged HEAD. First exit status was preserved directly before reporting. Retry run start: `b212855b-5299-4c7f-bedf-d5381994b764`. Its result will be appended before phase submission. No code, timeout, test expectation or concurrency configuration was changed.

### Merge retry: green, inconsistent first run

The identical retry exited 0 and printed `verify merge 0823424ea96e6b55165a76c9be95a7f5020c87f8: green`. Setup log: `implementation/check-setup-1792007026650-3120055.log`. Full merge log: `implementation/check-verify-1792007411657-3120055.log`; run `d54e3039-8b83-43a1-9c36-a4788ff57ada`. Mark verification **inconsistent**: the first complete run was red on the unrelated EmDash hook timeout; the one permitted retry on identical HEAD was green. Both runs, their exit statuses and logs are recorded above. No further retry or repair is needed. No advisory commands are configured. Final HEAD remains the recorded top and the worktree is clean.

`akrogon phase selftest-reruns merged --slot B --check --attempt 2b3b95c6-6024-4bd0-a588-d9801eb4de31` exited 0 with `ok`: the command accepted the green receipt and Test-Change trailers for the tested top. Completion-owner briefs are gathered from test-cpu's epic and issue indexes and all eleven leaf briefs. B now submits that tested top through the command-owned merge/push operation.
