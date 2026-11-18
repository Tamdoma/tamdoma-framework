# Map D: verify-load-flakes

Slot D, 2026-11-18. Host: 32 cores, Bun 1.4.4. Scratch and logs: `/tmp/verify-load-flakes-d/`. Nothing written in the repo.

Summary: the three tests have three different causes, and CPU load is the cause of none of them directly.

- Test 1 is a race in the capture product, not in the test. Proven by a deterministic probe.
- Test 2 is one child `bun` start measured against Bun's unchosen 5 s default. The 5 s overrun is reproduced. The second failure (exit 1) is not explained.
- Test 3 was a real wiring defect, already fixed. No leaf.

## 1. Reproduction

| Code | Test | Fails under load? | How shown |
|---|---|---|---|
| RP1 | storefront `scroll-0` and `image evidence` | Not under CPU load: 0 fails in 12 runs | `bun test --isolate ./.claude/skills/test-verify/test/storefront-evidence.test.ts`, 4 copies x 3 rounds, 240 busy loops (48 intended plus 192 leaked from RP3, see P6), load average 278 to 294. Each run 59 to 68 s against 42.8 s idle. Log: `/tmp/verify-load-flakes-d/sf-summary.txt` |
| RP2 | same, mechanism | Yes, deterministic | `bun /tmp/verify-load-flakes-d/probe-srcset.mjs 2000`: fixture `/product` served with a 2 s delay on `gallery-640w.png`. Right after `set_viewport 360` the gallery image reads `currentSrc ""`, `complete false`, `naturalWidth 0`. These are the red run's values: `current_src "/product"` (empty `currentSrc` through `toLocal`), `loaded false`, `natural_width 0`, `state unobserved` (`~/.akrogon/verify-passes/39b716f2-85b6-46b3-8712-5f66ae91b4fb/err`, the 7-line diff before line 5741). With no delay the same read returns the old `gallery-320w.png`, then `gallery-640w.png` 1.5 s later |
| RP3 | reject-branch, whole file | No single case over 5 s | `bun test --isolate ./.claude/skills/admin-satellite-discard/test/reject-branch.test.ts`: idle 3.88 s for 14 tests. 64 loops: 6.6 to 7.3 s, 3 of 3 green. 128 loops: 8.2 to 9.2 s, 3 of 3 green |
| RP4 | reject-branch, the two red cases | Timeout: yes. Exit 1: no | Scratch copy with step timings and child stderr (`/tmp/verify-load-flakes-d/reject-scratch.test.ts`), 32 concurrent copies at load average 278 to 294: `runReject` child wall time n=384, median 1737 ms, p95 3588 ms, max 5109 ms. All 384 exited 0. Idle: 650 to 970 ms, of which fixture build is 15 to 130 ms |
| RP5 | all three, in a real verify | Passed under 10x CPU pressure | Attempt `07441b6b` (blind-capture-consumer, 14:01 to 14:15Z) records `pressure.cpu 211875585` against a merged median of 21977069 (`issues/merge-attempts.jsonl`). In its run `~/.akrogon/verify-passes/48048f05-cf12-438c-851c-b7cfc8ac31af/err` all five named cases pass: whole-network 1705 ms, all-open 734 ms, scroll-0 16825 ms, verify-aliases closure 174 ms |
| RP6 | verify-aliases | Not a load failure | See M3 |

## 2. Mechanism

### M1 Test 1: capture changes the viewport after the page has loaded (high confidence)

1. `measureOnce` opens and loads the page, then sets the width: `openPage` at `.claude/skills/_shared/libraries/page-measure.mjs:1346`, `setViewport` at `:1348`.
2. `navigate` waits for the load event (`/home/ivan/Work/infra/blepsis/scripts/cdp-core.mjs:1662`). The page loads at the window's own width (780 px in the probe), so the `sizes` rule picks `gallery-320w.png` (fixture `.claude/skills/test-verify/kit/fixtures/storefront-capture/dist/product.html:29`).
3. `set_viewport` is `Emulation.setDeviceMetricsOverride` (`cdp-core.mjs:2364`). At 360 px the same `sizes` rule now picks `gallery-640w.png`. Chrome starts a new fetch. Nothing waits for it.
4. `settlePage` waits for fonts and finite animations only (`page-measure.mjs:87-91`). It does not cover images.
5. `EXPR_IMAGES` runs later in the same visit (`.claude/skills/_shared/libraries/finished-site-review/site-capture.ts:625`, read at `:378-392`). It sees one of three states: old source, empty source mid-swap, new source.
6. `image evidence` fails at `storefront-evidence.test.ts:173` when the read lands mid-swap. `scroll-0` fails at `:266` when the default run and the `--no-card-measure` run land in different states. Both tests share one capture (`:78`), which is why they fail together and why `image evidence` shows 0.59 ms.
7. Probe hit log confirms the extra request: `/product`, `hero-1600.png`, `gallery-320w.png`, `favicon.ico`, then `gallery-640w.png` after the viewport change.

What load adds: only the width of the window in step 5. The race exists on an idle host. That is why 240 busy loops gave 0 fails in 12 and one slow image response gives 1 in 1.

### M2 Test 2: one child process start against a 5 s default nobody chose (timeout high confidence, exit 1 unexplained)

1. `test:satellite-update-discard` has no `--timeout` (`package.json:201`), and the case has no per-test timeout (`reject-branch.test.ts:276-301`). Bun's 5000 ms default applies.
2. Nearly all of the case's time is one `spawnSync(process.execPath, [script])` (`test/fixture.ts:430`). RP4: 650 to 970 ms idle, up to 5109 ms when the host is starved.
3. Red run `7a0e9268`: `killed 1 dangling process`, then `whole-network reject ... [5119.65ms]`, `this test timed out after 5000ms`, child status `-1` at `reject-branch.test.ts:284`. Green runs: 491 to 906 ms for the same case.
4. The next case, `all-open reject returns reenter null`, took 4283 ms and its child exited 1 (`reject-branch.test.ts:308`). The log does not say why: the assertion drops the child's stderr. 20 of 21 exit-code assertions in the discard tests do the same (`grep -c "expect(result.code).toBe(0)"` over `.claude/skills/admin-satellite-discard/test/*.test.ts`; only `reject-branch.test.ts:341` passes `result.stderr`).
5. Not reproduced in 384 loaded runs. Candidates I could not rule in: `LEDGER_LOCK_TIMEOUT` (`.claude/workspaces/seo/satellite-network/scripts/satellite-ledger.ts:183-198`), the hook-state 5 s lock (`.claude/hooks/infrastructure/hook-state-core.ts:735`, `:1052-1058`). Each fixture has its own root, so I see no shared file. Low confidence on any cause.
6. The stall was short and local. The whole discard suite took 45.99 s in the red run against 36.3 to 39.0 s green. One 0.6 s case took 8 times longer for about 9 s. Uniform CPU load does not produce that shape (RP3).

### M3 Test 3: real defect, fixed (high confidence)

- Red data: `unwired=[.claude/workflow/scripts/residue-close-docs.test.ts]` (`issues/closed/accepted-residue-close/accepted-residue-close/review-B.md:184-196`).
- The check that fired: `unwiredNewTests`, `.claude/hooks/tests/verify-aliases.test.ts:426-453`. It did its job.
- Fix: `2f1ce72a0d` (2026-11-18 13:55 +0100), `package.json` only, wires `test:residue-close-docs` into `framework:verify:rest-d`.
- Same case passes in every later run I read, including RP5.
- A's finding at open holds. Close per signpost 6a, no leaf.

## 3. Systems

### Stocks and flows

- S1 Flaky tests on record: 40 or more distinct entries in `akrogon flaky`. Top: `(script) test:remote-image` 13, `scroll-0` 9, font gate 7, `image evidence` 5.
- S2 Merge attempts since 2026-11-11: 184, of which 54 red (29%). All time: 945, of which 328 red (`issues/merge-attempts.jsonl`).
- S3 Cost per false red: one more verify, about 11 to 12 minutes. Attempt `bun-test-exit-cleanup` ran 13:13 to 13:38Z and ended red after two verifies.
- S4 Exposure to the 5 s default: 74 `bun test` scripts in `package.json`, 12 with `--timeout`. 394 test files start a process, 235 of them with no explicit timeout (rough grep, low confidence on the second number).
- S5 Inflow: `hooks:selftest` grew from 5497 to 5515 tests between 13:01Z and 14:01Z today. Core wall time went 629 s to 664 s over the same runs.

### Loops

- L1 Retry hides the cause (reinforcing). Red, retry, green, the check is marked `inconsistent`, the landing goes through. Nothing has to find the cause. `akrogon flaky` only prints (`/home/ivan/Work/infra/akrogon/src/flaky.ts:65`). The flaky stock grows until an operator notices slow landings, which is how this chart opened.
- L2 The "load" label blocks the fix (reinforcing). A red seen beside other reds is called load. The rule is then "cause not proven, no leaf" (`issues/chart/unnamed-verify-reds/CHART.md:28`, C5: these same two storefront tests at 4 flips). A load reproduction rarely fails (RP1), so the cause stays unproven and the count went from 4 to 9. The evidence says load is not the variable: red and merged attempts have the same median CPU pressure (22207093 against 21977069, S2 rows since 11-11), and RP5 passed at 10x.
- L3 Undiagnosable reds (reinforcing, feeds L2). An assertion on an exit code without the child's stderr produces a red that cannot be explained from the log (M2 step 4). Unexplained reds go to L2.
- L4 Unowned time bound (reinforcing). Each new test that starts a process inherits a 5 s wall-clock kill nobody sized. Under a stall it reds. The repair is one suite at a time: `2c4eb98406` on 2026-11-17 for `test:satellite-network-plan`, this chart today for the discard suite. Inflow (S5) is faster than these repairs.
- L5 Per-test repair leaves (balancing, too weak). verify-flake-repairs, flaky-test-fixes and this chart each drain a few entries. They start only after an operator notices.

### What removing one part fixes

- C1 No viewport change after load in `measureOnce` removes the image-state race for every capture consumer, tests and client runs alike. This is the essence of Test 1.
- C2 Failure messages that carry the child's stderr cut L3 for the discard suite. A red then names its cause in the log.
- C3 An explicit, sized time budget on spawn-based suites removes L4 for those suites. It needs an operator word because a blanket raise was foreclosed before (K3).
- C4 A consumer for `akrogon flaky` (a flip count that opens intake) would close L1. It lives in akrogon, outside this repo. Recorded in X3, not a leaf here.

## 4. Forks

### K1 How to fix Test 1

- O1 Set the viewport before navigating: `openBlankTab`, `setViewport`, `navigateTab` in `measureOnce`. Probe `/tmp/verify-load-flakes-d/probe-reorder.mjs 2000`: the page loads `gallery-640w.png` directly, no `gallery-320w.png` request, same values right after load and 3.5 s later, `innerWidth 360` holds across the navigation. Could break: screenshots or measured values in other consumers of `measureOnce` (5 non-test files import page-measure), and any recorded capture output that pinned the old load width. Which images lazy-load can change, see P3.
- O2 Add an image wait to `settlePage`. Could invite: a hang on a real site with a stalled image, so it needs its own bound, which is another timeout to tune. It guards the race instead of removing it.
- O3 Poll or relax the assertions in the test. This is loosening. Rejected by the operator goal.
- Pick: O1. It removes the environment change instead of waiting for its effects.

### K2 How to fix Test 2's timeout

- O1 `--timeout=30000` on `test:satellite-update-discard`, as `2c4eb98406` did for network-plan. Measured need: max 5109 ms for the one child at load average about 280 (RP4). Could invite: a real hang costs 30 s instead of 5 s. The assertions stay as they are, so nothing is loosened.
- O2 Call `rejectSatelliteGate` in-process. Removes the child start. Breaks the test's stated design, "Runs the real reject script as a subprocess (D9)" (`reject-branch.test.ts:5`), and the script reads its roots from process env.
- Pick: O1, sized from RP4.

### K3 Scope of the time-budget fix

- O1 Only the discard suite (K2). Leaves L4 running for the other 61 scripts.
- O2 Give every `bun test` script in `framework:verify` an explicit `--timeout`, in the same leaf, one `package.json` edit, no new check. Removes L4. Conflicts with "Foreclosed: retries, capacity limits, a global timeout raise" (`issues/chart/merge-gate/forks/load-flakes.md:35`) and "no blanket timeout raise" (`issues/chart/verify-revisit/forks/cut-rules.md:36`). Could invite: slow tests go unnoticed.
- Pick: O2, but only with an operator word, because it reverses a recorded foreclosure. Without that word, O1.

### K4 The unexplained exit 1

- O1 The leaf makes every exit-code assertion in the discard tests carry the child's stderr (20 sites), and records the exit 1 as open. The next occurrence names its cause.
- O2 Hold the leaf until the exit 1 is reproduced. 384 loaded runs gave none.
- Pick: O1. It adds evidence, changes no expected value.

### K5 Test 3

- Pick: no leaf. Close with `2f1ce72a0d` (M3).

### K6 How the leaf proves "reliable under load"

- O1 N green runs under CPU load. RP1 shows this passes with the bug present.
- O2 Mechanism proof. Test 1: a capture of a fixture whose srcset image answers slowly gives the same image evidence as a fast one, and that case fails on the current order. Test 2: the measured child time under load sits inside the budget.
- Pick: O2.

### K7 Leaf count

- Pick: one leaf, three independently checkable outcomes (K1, K2 with K4, K3 if granted). Evidence does not demand a second leaf.

## 5. Pitfalls

- P1 Fixing Test 1 inside the test (a wait, a retry, a looser compare). Removed by K1 O1: the fix is in `page-measure.mjs`, the assertions stay.
- P2 K1 O1 shifts other capture outputs. Removed by: the leaf runs full `framework:verify` and names every recorded capture file whose bytes change.
- P3 The fixture's lazy image sits close to Chrome's lazy-load distance, and its position depends on whether the unsized gallery image has loaded (`product.html:29`, `.below-fold { margin-top: 1600px }` at `:17`). In `probe-reorder.mjs 2000` the delayed gallery let `lazy-below.png` load, which would fail `storefront-evidence.test.ts:180-181`. With no delay it did not load. Removed by: `width` and `height` on the gallery image in the fixture, so layout does not depend on load timing. Low confidence on the exact pixel margin.
- P4 Proving by repeated loaded runs (K6 O1). Removed by K6 O2.
- P5 Treating the two red cases of Test 2 as one cause. The timeout is explained, the exit 1 is not. Removed by K4 O1.
- P6 Load tests on the shared host hit live landings. My first load runs leaked 192 busy loops from 15:12:00 to 15:18:45 CET (a failed group kill). They are stopped (`pgrep` count 0). They overlapped the last minute of verify run `48048f05` and no later run: `7bb02c6d` started at 15:18:55. Removed by: load tests outside merge windows, or in a cgroup.
- P7 `--timeout` is a floor that a per-test timeout overrides (`issues/chart/merge-gate/forks/load-flakes.md:31`). The storefront cases already carry 240 s and 480 s, so K2 and K3 do not touch Test 1.

## 6. Outside the intake

- X1 Product effect of M1: on a real site with a slow srcset image, the 360 px capture can record that image as `unobserved` with no source. K1 O1 fixes it. No extra leaf.
- X2 Attempt `07441b6b` (blind-capture-consumer) went red with 20 `hooks:selftest` fails, 17 of them in `root-state-guard` (`run-with-root-state-guard.test.ts:176`, guard status 1), plus `print-plan builds the recorded research inputs before planning [57963.28ms]`. Its CPU pressure was 10 times the median, and slot load tests were running in that window. I did not examine the cause. Check before any retry verdict. Low confidence on load or diff.
- X3 `akrogon flaky` has no consumer (L1, C4). It belongs to the akrogon repo.
- X4 `resolve-gate.ts:129-134` has no `.catch`: a failure exits through an unhandled rejection. Relevant to reading the exit 1 once stderr is printed.
- X5 Core wall time and test count are rising within one day (S5). verify-speed territory.
- X6 Prior rule "cause not proven, no leaf" kept C5 open for a week (L2). The cause was findable by reading the op order and probing one request, without any load.
