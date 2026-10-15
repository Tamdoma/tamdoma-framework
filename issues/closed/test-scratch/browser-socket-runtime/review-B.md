# Review B

Date: 2026-10-15. Phase: initial check.review, blind.
Base: `176e96f2d3a3c4de2fbebd2dcb2bc8d9224c8a77`.
Reviewed head: `69af6896be0b785ace377a187a9bdb4f1ac58615`.
Trailer target: `origin/main` at `f9c3599ff5b2865cf1fb0fe5274564ccdda8df8d`; target..HEAD contains the same 11 leaf commits as base..HEAD.
Verdict: **fix**.

Read brief, design, plan, implementation report, check-issue/ponytail instructions, all 12 changed files and the affected live blepsis contracts. Debate is off, so positions-B/rebuttal-B are absent as expected. No code changes or commits in this pass.

## Fixes

### F1. Concurrent broken-link sweeps abort valid launches

Location: `.claude/skills/_shared/libraries/browser-owner/index.mjs:131-137`.

Realistic source: concurrent framework runs/worktrees share the user's XDG_RUNTIME_DIR. The reaper deliberately removes real runtime directories while leaving their pm-* links (reaper removal loop and the changed browser-owner tests document this). Two subsequent page-measure launches, or an anchor and a launch, can therefore sweep the same broken link. Both observe ENOENT from stat; one unlinks it, and the other's unguarded unlinkSync throws ENOENT. launchIsolatedBrowser calls mint before its launch try block, so it fails instead of launching Chromium. This is a reachable concurrency defect in the shared helper, affecting criteria 1 and 3.

Evidence: invoked the actual exported mintBrowserRuntime/removeBrowserRuntime from 16 independent Node processes against one temporary fake XDG directory containing 1,000 broken user-owned pm-* symlinks. Each process waited for the same start file, minted once and removed its pair. No fs mocks or browser changes. Result:

```text
{"success":1,"failed":15}
Error: ENOENT: no such file or directory, unlink '.../xdg/pm-dead-131'
    at unlinkSync (node:fs:2439:11)
    at mintBrowserRuntime (.../browser-owner/index.mjs:137:5)
```

Reproduction procedure: Python TemporaryDirectory under inherited TMPDIR; create `xdg/`, seed `pm-dead-0` through `pm-dead-999` with symlink targets `<root>/gone`; start 16 `node --input-type=module -e` processes with the fake XDG and TMPDIR, all running the following; create START_FILE, collect each exit status, and remove the temporary directory. All probe resources were removed.

```js
import { existsSync } from 'node:fs';
import { mintBrowserRuntime, removeBrowserRuntime } from './.claude/skills/_shared/libraries/browser-owner/index.mjs';
while (!existsSync(process.env.START_FILE)) {}
try {
  const runtime = mintBrowserRuntime('review-');
  removeBrowserRuntime(runtime);
  console.log('ok');
} catch (error) {
  console.error(error.stack);
  process.exitCode = 1;
}
```

Repair the unlink race at the shared sweep boundary, accepting only the specific already-removed ENOENT state. Preserve other errors and the ownership/live-target rules. Add a regression for concurrent sweeping.

### F2. The post-mint-throw test kills browsers belonging to other runs

Location: `.claude/skills/_shared/libraries/page-measure-runtime.test.ts:171-199`, especially line 199.

Realistic source: running this test alongside page-measure in the registered checkout/default branch or another pre-leaf worktree. Those real launchers use the old long-TMPDIR fallback and have live `/tmp/page-measure-*/browser-profile` profiles. The test enumerates every such runtime and sends SIGKILL to matching processes, including directories already in its `before` snapshot. Exact profile matching does not establish ownership when the profile list itself includes foreign runs. Consequence: unrelated measurement/browser work is killed. This breaks the existing browser-owner isolation contract and the design's cleanup scope of the runtime that this launch minted.

Representative real-source proof: after the configured locked setup, launched the registered checkout's actual launchIsolatedBrowser with a long TMPDIR. Kept its owner alive, read that browser's /proc cmdline, and evaluated the new test's directory-selection and exact NUL-token matching rules against it. Did not execute the unsafe sweep or signal foreign browsers.

```json
{"source":"registered checkout real launchIsolatedBrowser with long TMPDIR","runtime":"/tmp/page-measure-CxkB0i","pid":1443842,"cleanup_line_199_would_include_runtime":true,"cleanup_line_180_matches_live_browser":true}
{"owner_exit":0,"remaining_runtime":false}
```

The controlled browser was closed through its own closeBrowser and its runtime was confirmed absent. Restrict failure-test cleanup to the browser/profile that this child actually launched, including failure of the assertions. Never include all pre-existing `/tmp/page-measure-*` entries. This is proof machinery repair, not a change to a locked expected product outcome.

### F3. Criterion 6 has no recorded cleanup proof

Source/criterion: brief criterion 6 and the plan's proof-map row 6 require before/after listings for the four anchors and a process absence check after mpa-navigation. The report records pass counts and `mpa-navigation: ok`, but provides no before/after path listings, minted runtime identities or mpa profile process read-back. The saved check logs contain no corresponding anchor cleanup captures. Passing gates do not establish that their teardown removed the runtime/link or stopped detached Chromium.

Record the planned four commands with the required before/after `/tmp/bc-sb-*`, `/tmp/bl.*`, `/tmp/swi`, `/tmp/mpa-br-*` and minted pm-link/runtime listings, plus the exact-profile process read-back after mpa-navigation. Use the existing commands and shell/proc inspection, adding no guard test or runner. This is a material verification gap in the leaf's cleanup outcome. Resolve F2 before replaying page-measure-runtime on a shared host.

## Verification assessment

- `implementation/check-bsr-runtime-green-1792055182919-244848.log` records 5 pass / 0 fail after the runtime test, page-measure and mint-helper changes. The criterion-5 log `check-bsr-crit5-green2-1792055195883-351505.log` records 2 pass / 0 fail after its test correction. Both logs start around 09:06 UTC, before the 09:10 reaper-sharing commit, contrary to the report's "post-8700f6df7" label. The final cheap verification separately covers that reaper change through browser-owner; these focused logs prove the earlier exercised runtime outcomes, not that every proof ran on the final SHA. The F1/F2 repairs require fresh affected proofs regardless.
- `implementation/check-cheap-1792059024714-523466.log` and the implementation report record the required `akrogon verify` green receipt on reviewed head 69af6896b. Its package command includes browser-owner. No planned test or runner was skipped/disabled by the diff. The cheap set does not include the four criterion-6 standalone commands. No full check rerun was needed for this read-only review, and none was substituted with an ad-hoc run.
- The planned baseline-red evidence covers criteria 1-5, including the edge cases, and the current saved focused runs postdate the last changes to those tests. Consumer test changes retain their assertions against the real directory, consistent with the new public pair.
- Inspected `.claude/skills/AREA.md`, `docs/reference-index.md` and the unchanged behavior page `.claude/skills/_shared/subroutines/connectors/browser-automation.md`. No documented behavior changed. No AREA.md occurs in the reviewed diff, and no lesson lines were removed.
- Inspected live blepsis `cdp-core.mjs`: runtime/profile resolution at 67/299, per-op pin compatibility at 414, daemon socket path at 174, HTTP navigation restriction at 1381 and excluded Chrome TMPDIR at 563-564 agree with the intended integration.
- The concurrency probe uses only Node/Python standard libraries. The browser proof first ran the configured `flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c 'bun install --frozen-lockfile --backend=copyfile'` successfully. No external services or operator-only access were needed. No checks failed in this review, so the unrelated-red retry rule was not invoked.

## Test-Change trailers

Checked path classification against the installed akrogon `src/test-files.ts`: all changed existing test files and mpa-navigation/run.js qualify. Listed trailers in base..HEAD and assessed their cited sources:

| Commit | Trailer path(s) / source | Judgment |
| --- | --- | --- |
| 671ba1b1b | page-measure-runtime.test.ts: replace fallback expectations with brief criteria 1-4. page-measure.test.ts: add real-dir/pin and dead-link cases. | Valid brief source for replacing obsolete fallback assertions. |
| 470d097ba | simple-banner.test.ts, scratch-writer-isolation.test.ts, mpa-navigation/run.js: brief criterion 6. page-measure-lifecycle.test.ts and browser-owner.test.ts: returned realDir and cleanup migration. | Valid brief/design sources. Existing cleanup checks retained against real paths. |
| 10a6e48eb | `none — no test file touched`. | Product-only commit, no required test-file trailer. |
| 5172fe105 | page-measure-runtime.test.ts: observe daemon socket after first real target op. | Valid live blepsis source, socket assertion retained. |
| b4e645431 | page-measure-runtime.test.ts: fake XDG outside padded TMPDIR. | Valid short-XDG design premise, long-TMPDIR assertion retained. |
| 9e7d50498 | page-measure-runtime.test.ts: replace about:blank navigation with loopback HTTP. | Valid real blepsis HTTP-only restriction, socket outcome retained. |
| 2b984223e | page-measure.test.ts: short fake XDG outside padded TMPDIR. | Same valid fixture correction. |
| 69af6896b | browser-owner.test.ts: remove link via tmpDirs instead of fake pid 0. | Valid harness source: kill(0, SIGKILL) kills its process group. Real browser kill/removal checks retained. |

F2 concerns newly added cleanup code, independently of these trailer justifications. No reusable Nits retained. No operator actions.

## 2026-10-15 check.repair

Reviewed both initial reviews at 69af6896be0b785ace377a187a9bdb4f1ac58615. A has no Fixes. Repaired B F1 and F2. F3 is handed to A under the missing-capture rule. Repair head: `f34b8aa9cc7d0aa9cced04cbdca01d01c8f5052f`. No branch refresh or base change.

### F1 repaired

- Reproduction commit `0fb06b373`: added one actual-filesystem concurrency test with 16 independent processes. All start after reporting ready, then sweep the same 1,000 broken links, mint, and remove their own pair. Child failures preserve stderr. The test cleans its own processes and temporary directory. The Test-Change trailer cites F1's real source, concurrent framework runs sweeping links left by reapers.
- Before fix: `akrogon run-check --name repair-f1-red-current -- bun test ./.claude/skills/_shared/libraries/browser-owner/runtime.test.ts` exited 1. Log `implementation/check-repair-f1-red-current-1792059865749-2365488.log`: 0 pass / 1 fail, multiple `ENOENT ... unlink .../xdg/pm-dead-*` at index.mjs:137. The earlier `repair-f1-red` log is the same failure before the final test typing adjustment; the current log is the proof used here.
- Fix commit `2797933ba`: use the existing standard-library `rmSync(entryPath, { force: true })` for the already-selected broken symlink. Absence after another sweeper removes it is accepted. Other removal failures still propagate. The selection rules and target cleanup are unchanged.
- After fix: `akrogon run-check --name repair-f1-green -- bun test ./.claude/skills/_shared/libraries/browser-owner/runtime.test.ts` exited 0, 1 pass / 0 fail, both assertions green, 16 successful mints and an empty fake XDG. Log `implementation/check-repair-f1-green-1792059865974-2365775.log`.
- Follow-up F1-only commit `f34b8aa9c` adds this test file to the existing test:browser-owner command so the cheap checks keep running it. No new runner or dependency.
- Acceptance beyond the B-authored regression: the original planned real-browser socket/sweep/refusal tests and criterion-5 pinning test passed on the repair head, as listed below.

### F2 repaired

- Reproduction commit `47028d00c`: strengthened the existing post-mint-throw case with a second real browser already live before the failing launch. It must still answer /json/version afterward. The preload rejects /json/list only after that second browser has launched. Existing cleanup outcomes and assertions are retained. The Test-Change trailer cites the real F2 source and pre-existing profile selection.
- Unsafe red proof was confined to a private PID namespace and private /tmp. Exact command: `akrogon run-check --name repair-f2-red -- bwrap --bind / / --unshare-pid --proc /proc --dev /dev --tmpfs /tmp bun test --test-name-pattern 'a throw between runtime mint' ./.claude/skills/_shared/libraries/page-measure-runtime.test.ts`. Exit 1, 0 pass / 1 fail: the pre-existing browser's /json/version returned `ECONNREFUSED`. Log `implementation/check-repair-f2-red-1792059922241-2481536.log`. Host processes were invisible in that namespace, so this proof could not kill another host run. bwrap was already installed and used only to contain the unsafe red proof, not added to project tests or dependencies.
- Fix commit `9e2a751f5`: delete the global /proc kill routine and both calls that fed it shared temp profiles. The existing product launch catch stops its browser, and the test child's existing owner reaper handles orphan cleanup on exit. The second browser closes through its own closeBrowser. The Test-Change trailer cites F2; no existing expected product outcome was corrected.
- Same isolated command with `--name repair-f2-green` exited 0, 1 pass / 0 fail. Log `implementation/check-repair-f2-green-1792059937349-2514057.log`. The planned full runtime command also passed afterward without isolation, on the committed repair head.

### Current proof results

Configured locked setup ran successfully before dependency-using proofs. These are the plan's existing commands through run-check, all at committed head f34b8aa9c. They reran because the shared mint helper changed. No merge_checks ran.

| Command after `akrogon run-check --name <name> --` | Result | Saved log under implementation/ |
| --- | --- | --- |
| `bun test ./.claude/skills/_shared/libraries/page-measure-runtime.test.ts` | exit 0, 5 pass, 0 fail; 33.67s | check-repair-runtime-1792059998708-2574304.log |
| `bun test --test-name-pattern 'launch registers the real dir\|dead runtime link' ./.claude/skills/_shared/libraries/page-measure.test.ts` | exit 0, 2 pass, 0 fail | check-repair-criterion5-1792059965830-2574291.log |
| `bun test ./.claude/skills/dev-build-emdash/test/simple-banner.test.ts` | exit 0, 1 pass, 0 fail; all gates green | check-repair-banner-1792060002869-2574309.log |
| `bun test ./.claude/hooks/tests/scratch-writer-isolation.test.ts` | exit 0, 10 pass, 0 fail | check-repair-scratch-1792059969211-2574296.log |
| `bun run test:mpa-navigation` | exit 0, 10 Playwright cases and all 13 gates pass; expected negative checks rejected | check-repair-mpa-1792059976633-2574287.log |
| `bun test ./.claude/skills/_shared/libraries/page-measure-lifecycle.test.ts` | exit 0, 2 pass, 0 fail; both profile process counts 0 and real paths absent | check-repair-lifecycle-1792059969898-2574300.log |
| `akrogon verify` | exit 0, `verify cheap: 0`, `verify leaf f34b8aa9cc7d0aa9cced04cbdca01d01c8f5052f: green`; browser-owner includes the F1 regression | check-cheap-1792060025568-2653815.log |

No unrelated red checks occurred, so no retry disposition was needed. Intentional regression-red runs are the F1/F2 evidence above. The two `akrogon ... --help` discovery attempts returned unsupported-option errors; neither was a proof or check. No .env file was opened or written. Local Chromium/blepsis and temporary filesystem work are authorized by the existing plan/design; no external-service grant or operator action was needed. Test-owned temporary files and browser instances were cleaned by their fixture teardown/owner scope; no probe scripts were left in the worktree.

### Handed to A

- **F3:** criterion 6 lacks only the planned cleanup captures, which existing `bun test`/`bun run test:mpa-navigation` commands and shell `/tmp`/XDG listings plus exact-profile `/proc` reads can produce. This is the skill's missing-case/capture/recording exception. Record before/after the four named /tmp prefixes, each command's minted pm-link and real runtime identities and absence, and the mpa profile's process absence. The four commands now have fresh green execution logs above, but these do not replace the missing captures. No runner, dispatcher, session pool or fixture machinery is missing.

### Lessons and remaining scope

Recorded the reusable F1 shared-removal race and F2 cleanup-target ownership lessons in the registered checkout's learnings/LESSONS.md and history files `2026-10-15-concurrent-broken-link-sweeps.md` and `2026-10-15-browser-cleanup-profile-ownership.md`, left uncommitted for the operator. These are judgment lessons because determining shared-path concurrency and target-list ownership requires source tracing. No reusable B Nits retained, and A's N1/N2 remain deferred at their original bar. No operator actions or other Fixes remain for B.

Next requested destination: check.fix for A to record F3.

## 2026-10-15 re-check after check.fix

Verdict: **ready**. Prior reviewed base/head: `176e96f2d3a3c4de2fbebd2dcb2bc8d9224c8a77` / `69af6896be0b785ace377a187a9bdb4f1ac58615`. Re-reviewed repair commits through `f34b8aa9cc7d0aa9cced04cbdca01d01c8f5052f`. A changed only authoritative proof/report artifacts after B's repair, so f34b8aa9c..HEAD is empty. No branch refresh or rejected merge was reported, so range-diff and rejected-merge rerun evidence do not apply. Worktree clean. No code changed or committed during this re-check.

### Findings closed

- **F1 closed:** inspected the shared sweep's `rmSync(entryPath, { force: true })`, the real concurrent-process reproduction and package wiring. Selection still requires a user-owned broken pm-* symlink. The saved red/green evidence in the repair entry remains current, and the committed regression runs in cheap checks (6 browser-owner tests pass).
- **F2 closed:** the shared-temp profile kill routine and both invocations are gone. The regression keeps another real browser alive and checks its actual HTTP endpoint before closing it. Existing file/link cleanup assertions remain. Its red/green evidence and full runtime suite run are current for the unchanged test/helper inputs.
- **F3 closed:** reviewed A's `implementation/criterion-6-captures.md` and report addition alongside the actual receipts `check-bsr-c6-banner2-1792060402777-3457566.log` (1 pass), `check-bsr-c6-swi-1792060411933-3549137.log` (10 pass) and `check-bsr-c6-mpa-1792060429545-3573669.log` (10 Playwright cases, all 13 gates pass). These add the missing before/after captures for the three anchor commands. The fourth command, page-measure-runtime, already records its real minted identities and contains the before/after /tmp-entry and private-XDG assertions in `check-repair-runtime-1792059998708-2574304.log` (5 pass). Its afterEach removes every private fixture root. Combined with the live read-backs below, this covers all four criterion-6 commands without another runtime run.

### Independent live read-backs

Used Python standard-library lexists checks so a broken symlink counts as present. At re-check:

| Captured command | Recorded link | Link / real-dir presence |
| --- | --- | --- |
| banner | /run/user/1000/pm-dd90a083 | false / false; real dir run-jiV71Z/bc-sb-xcWqhk |
| scratch-writer | /run/user/1000/pm-7d0fd2c7 | false / false; real dir run-lSXxxz/swi-TsZFoX |
| mpa | /run/user/1000/pm-c1615bab | false / false; real dir run-GiWVE9/mpa-br-QFJS4w |
| runtime suite success | /tmp/bsr-xdg-PiGobF/pm-f3731ad2 | false; entire recorded real run root run-2K8ium absent |
| runtime suite launch failure | /tmp/bsr-xdg-mAUvkT/pm-f70b4231 | false; same real run root absent |

The run roots above are under `/var/tmp/akr-1000/6855/6d613a31/`. Enumerating /tmp found no bc-sb-*, bl.*, swi or mpa-br-* entries. Independently scanned /proc cmdlines using exact `--user-data-dir=/var/tmp/akr-1000/6855/6d613a31/run-GiWVE9/mpa-br-QFJS4w/browser-profile` token equality: matching PIDs `[]`. This supplies direct process-absence evidence, rather than relying on the capture's inference that removing a run root means its browser cannot remain alive.

### Repair scope and verification

Inspected only the five repair commits / four changed files since the prior reviewed head. `git diff --check 69af6896b..HEAD` passed. No AREA.md or lesson deletion is in the repair diff. Reopened the unchanged browser-automation connector behavior page: no documented behavior changed. No new defect was introduced by the repair.

Repair Test-Change trailers checked: `0fb06b373` names runtime.test.ts and F1's concurrent framework-run source; `47028d00c` and `9e2a751f5` name page-measure-runtime.test.ts and F2's pre-existing browser/profile source. They justify adding the reproduction and removing unsafe cleanup, with existing expected product outcomes preserved. The other repair commits touch product code or package command wiring, not existing test files.

The recorded `akrogon verify` receipt for unchanged committed head f34b8aa9c remains green (`implementation/check-cheap-1792060025568-2653815.log`). A's capture commands also passed. No code or test input changed afterward, so no repeated full checks were needed. No check failure, operator action, unresolved Fix or reusable B Nit remains. Previously recorded lessons remain in the registered checkout for operator review. Requested destination: merge.

## 2026-10-15 merge attempt 1864c934-f35f-41c0-955a-fc4cd000a54f

Applied memberless top: `065e130469f4eead397df3ecd098c76690157cdf`, built on `origin/main` at `f9c3599ff5b2865cf1fb0fe5274564ccdda8df8d`. Command-owned pre-stack head: `f34b8aa9cc7d0aa9cced04cbdca01d01c8f5052f`; prior reviewed base: `176e96f2d3a3c4de2fbebd2dcb2bc8d9224c8a77`. Worktree clean and HEAD equals the prompted top. B did not fetch, rebase or commit during merge.

Independently ran `git range-diff 176e96f2d3a3c4de2fbebd2dcb2bc8d9224c8a77..f34b8aa9cc7d0aa9cced04cbdca01d01c8f5052f f9c3599ff5b2865cf1fb0fe5274564ccdda8df8d..065e130469f4eead397df3ecd098c76690157cdf`: all 16 commits map with `=`, with no changed patches or conflict resolutions.

`akrogon verify --attempt 1864c934-f35f-41c0-955a-fc4cd000a54f` exited 0 and printed `verify merge 065e130469f4eead397df3ecd098c76690157cdf: green`. Fresh-checkout setup passed (`implementation/check-setup-1792060581381-3923752.log`), and the full configured merge check passed (`implementation/check-verify-1792060878282-3923752.log`). The merge configuration covers cheap checks through the full verify command. No advisory commands are configured, no inconsistent retry was needed, and no repair was made.

`akrogon phase browser-socket-runtime merged --slot B --check --attempt 1864c934-f35f-41c0-955a-fc4cd000a54f` returned `ok`, accepting the tested top and Test-Change trailers.

Gathered the completion owner `test-scratch/ISSUE.md` and both browser-socket-runtime and scratch-lifetime briefs. scratch-lifetime is already merged, so this memberless landing can close test-scratch. No external-service proof mutations or new grants were needed; the configured local checks used their existing fixture cleanup. Completion push is delegated only to the following akrogon phase call, as required.

Completion call exited 0, printing `moved merged` and `issue complete test-scratch`. origin/main resolves to tested head `065e130469f4eead397df3ecd098c76690157cdf`; authoritative issue folder is now `issues/closed/test-scratch/`. The command also reported `checkout pending: Entry 'learnings/LESSONS.md' not uptodate. Cannot merge.; 29 behind origin/main; commit or finish the overlapping edit`. The push and issue completion succeeded. The registered checkout's uncommitted lesson edits remain for the operator, as required by the review workflow; B did not overwrite or commit them. Leaf worktree remains clean.
