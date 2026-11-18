# Map E: verify-load-flakes

Slot E, independent map, 2026-11-18. Scratch logs in `/tmp/verify-load-flakes-e/`.

Bottom line: two root mechanisms, one leaf. Test 1 samples browser image state before the shown image has loaded, because capture resizes the viewport after navigation and its settle step never waits for images. Test 2 does subprocess-heavy work under bun's default 5000 ms per-test limit. Test 3 is not a flake at all and stays out. No assertion needs to change.

## 1. Reproduction

All runs 2026-11-18, this host (32 cores, 123 GB, `nproc`/`free -h`; load average 4.2 to 14.5 before I started).

### Test 1: storefront evidence (browser race)

- Isolated, passes: `bun test --isolate ./.claude/skills/test-verify/test/storefront-evidence.test.ts`, 15:12 CET, 9 pass 0 fail, 45.6 s. Scroll-0 case 15309 ms, image case 0.28 ms (it reads the shared capture) (`/tmp/verify-load-flakes-e/storefront-isolated.log`).
- Under my synthetic load, did not fail today: same file pinned to CPU 0 with 6 `yes` hogs on CPU 0, 3 pass 70.3 s (`storefront-load.log`). One 8-lane parallel run mimicking core also passed both cases (`parallel-lanes.log`, scroll-0 18090 ms), but other agents were landing in this checkout during that run, so it proves little (see section 6, X1).
- In real verify it fails regularly: `akrogon flaky` 2026-11-18 lists `scroll-0 evidence is identical with and without card measurement` 9 times and `image evidence records size, srcset choice, lazy state, bytes and remote flags` 5 times, latest 2026-11-17T21:07:55Z.
- Red run 39b716f2 (2026-11-18T13:26:02Z, `~/.akrogon/verify-passes/39b716f2-.../err:4196-4197`) shows the exact failure. The image case fails at `storefront-evidence.test.ts:173` with `srcset image not recorded`. The scroll-0 diff at `:266` shows one run recorded the gallery image as `current_src: "/product"`, `loaded: false`, `state: "unobserved"`, `natural_width: 0`, `bytes: "unavailable"`, and the other run recorded the same image as `current_src: "/assets/gallery-640w.png"`, `loaded: true`, `bytes: 7923`. The PNG hashes compared equal, so only the image state differed (err lines 5680-5741).

### Test 2: reject-branch (5000 ms default timeout)

- Isolated, passes fast: `bun test --isolate ./.claude/skills/admin-satellite-discard/test/reject-branch.test.ts`, 15:11 CET, 14 pass, 4.1 s. Whole-network case 273 ms, all-open case 234 ms (`reject-isolated.log`).
- Under CPU starvation, fails, and a different case fails first: 24 `yes` hogs pinned to CPU 0, test pinned to CPU 0 (`taskset -c 0`), 15:11 CET, exit 1. One case timed out at 5050 ms (`this test timed out after 5000ms`), whole-network took 3171 ms, all-open 2714 ms, total 31 s against 5.8 s of user CPU (`reject-load24.log`). The work did not grow. The wall clock did.
- Real red run 7a0e9268 (2026-11-18T13:13:58Z, err:3327-3328) matches: whole-network timed out at 5119 ms while its sibling cases in the same file took 512 to 1492 ms (err:2785-3291).

### Test 3: verify-aliases (not a flake)

- A's finding checks out. The red was a real defect: `unwired=[.claude/workflow/scripts/residue-close-docs.test.ts]` (`issues/closed/accepted-residue-close/accepted-residue-close/review-B.md:190`), fixed by commit 2f1ce72a0 (adds `test:residue-close-docs` and puts it in `framework:verify:rest-d`, `git show 2f1ce72a0 -- package.json`).
- Today it passes in 85 ms: `bun test --isolate --timeout=30000 --test-name-pattern "framework:verify closure preserves" ./.claude/hooks/tests/verify-aliases.test.ts`, 15:11 CET, 1 pass (`aliases-isolated.log`).
- It cannot hit the 5000 ms class anyway: `hooks:selftest` sets `--timeout=30000` (`package.json:8`). Test 3 belongs in no leaf.

## 2. Mechanism

### Test 1: capture measures an image that its own resize just restarted

1. `measureOnce` navigates first, then resizes: `openPage` at `.claude/skills/_shared/libraries/page-measure.mjs:1346`, `setViewport(browser, target, width)` at `:1348`. Blepsis `navigate` waits for the load event (`page-measure.mjs:669`), but at the browser's starting width, not the capture width.
2. The fixture gallery image chooses its file from the viewport width: `sizes="(max-width: 400px) 100vw, 320px"` with 320w, 640w and 960w candidates (`.claude/skills/test-verify/kit/fixtures/storefront-capture/dist/product.html:29`). Resizing to 360 makes the browser discard the loaded candidate and fetch gallery-640w.
3. Nothing then waits for that fetch. The one settle step waits only for fonts and finishes animations (`page-measure.mjs:87-91`, `JS_SETTLE_BODY`; `settlePage` at `:1313`, called at `:1362`). No image or network wait exists in it.
4. The evidence then samples whatever state the image is in: `loaded = img.complete && natW > 0` and `state: loaded ? 'loaded' : 'unobserved'` (`.claude/skills/_shared/libraries/finished-site-review/site-capture.ts:381,392`), read by `routeScrollEvidence` at `site-capture.ts:626`. Under load the local server and decode are starved, so the sample lands before the fetch finishes.
5. The test amplifies the race. Both named cases read one shared lazy capture (`storefront-evidence.test.ts:78`), so one bad capture fails both. The scroll-0 case then requires two independent captures to have byte-equal image state (`:266` area, per-test timeout 480000 at the end of that case). Time is not the problem; these cases already allow 240 to 480 seconds (`storefront-evidence.test.ts:124,154,189`).

This is a production evidence defect, not only a test defect. The same capture feeds finished-site review judgments, where an unloaded lazy image is by rule `unobserved`, not a failure (`.claude/skills/test-verify/subroutines/verify/finished-site-review.md:91`). An eager hero image caught mid-fetch records the same value, so a live review can silently lose its image evidence. Confidence high on "measured before load finished" (the red-run diff shows it), medium on the resize being the restart cause (the code order and the 640w choice fit, and no other image in the fixture has a `srcset`).

### Test 2: subprocess work under a 5 second wall-clock budget

- `test:satellite-update-discard` is `bun test --isolate ./.claude/skills/admin-satellite-discard/test/` with no `--timeout` (`package.json:201`), and `reject-branch.test.ts` sets no per-test timeout (grep finds no `timeout` in the folder's tests), so bun's 5000 ms default binds. It runs inside `framework:verify:rest-c` (`package.json:186`).
- Every case builds a two-site fixture with snapshots (`fixture.ts:356,370-371`) and runs the real reject script as a subprocess (`fixture.ts:430`, `:580`). Isolated that is 0.2 to 0.5 s per case. Under verify's parallel load the same cases take 0.5 to 1.5 s and the unlucky one crosses 5 s (run 7a0e9268 err lines above).
- The sibling failure in that run, `all-open reject returns reenter null [4283ms]` with no timeout note (err:3456), looks like a cascade from the timed-out case. What exactly it tripped on is not shown in the excerpt. Low confidence.

### What loads the machine

`framework:verify` runs cheap then core (`package.json:187`). Cheap starts 22 scripts in parallel (`package.json:182`), core starts 17 lanes in parallel (`package.json:183`), and the parallelism nests: `hooks:selftest` adds `--parallel=8` (`package.json:8`) and `test:render-satellite` adds `--parallel=4` (`package.json:215`). Several lanes launch their own browsers. Core wall time is about 640 s whether red or green (39b716f2 red 640.4 s and 7a0e9268 red 635.0 s in each pass's `out`; 040b1105 green 657.1 s). A lane cap exists but nothing sets it: `TAMDOMA_VERIFY_JOBS` is read in `.claude/hooks/scripts/run-verify-stages.ts:144`, and with it unset the stage runs as one uncapped child (`run-verify-stages.ts:240`). It landed today (commit f9c52f7519, 2026-11-18) and my grep found no caller setting it.

## 3. Systems

Stocks, counted 2026-11-18 from `package.json`: 77 scripts run `bun test`, 65 of them without `--timeout`, so they depend on per-test limits or bun's 5000 ms default. 12 scripts carry a timeout floor, each added after its suite hurt (the pattern set in `issues/chart/merge-gate/forks/load-flakes.md` Taken 2a). The flake stock is also recorded and old: `akrogon flaky` shows 53 rows with counts adding to 153, including rows like `(log gone)` at 35 that nobody can act on.

- R1, load makes load. More tests make verify longer, more parallel lanes hold the wall time near 640 s, contention pushes wall-clock-bound cases over their budgets, the landing goes red, and the fix is a full rerun (intake: about 25 minutes instead of 12), which loads the shared host again while other landings do the same.
- R2, retry absorbs the signal. "A different test fails each run, and the retry usually passes" (INTAKE.md). My starvation run reproduced exactly that shape: the first case to cross 5 s was not one of the two named ones. A process whose normal answer is "run it again" never creates pressure to remove the race or the budget.
- R3, budgets are granted after injury. A new heavy suite starts at the 5000 ms default and earns a floor only by flaking in a landing. Test 2's suite is the current instance (52 tests in the folder, `package.json:201`). The next subprocess-heavy suite replays it.
- B1, the no-double-run guard works but guards the wrong stock for this problem. `verify-aliases.test.ts` keeps every test file running exactly once, so work does not duplicate. It says nothing about how much runs at the same instant.
- B2, the lane cap is built and unused. `TAMDOMA_VERIFY_JOBS` can bound lanes, but with no caller setting it, the loop above runs at full width. Whether to turn it on is a real fork (F3), not something this leaf should smuggle in, because a 2026-10-10 decision foreclosed capacity limits until records showed stalls (`merge-gate/forks/load-flakes.md` Taken, Foreclosed line).
- B3, the flaky list is a record, not a control. Scroll-0 reached 9 recorded failures before this chart opened. Nothing in the list forces a cause out, and misclassified entries (Test 3 arrived here as a "flake") spend charting time.

The essence is two sentences. Capture samples browser state that its own settle never ordered. Wall-clock budgets are sized for an idle machine and granted per suite only after a flake. Removing the resize-after-navigate order removes the Test 1 class for every capture consumer at once. Giving the discard suite the same timeout floor its heavy siblings already have removes the Test 2 class for all 52 of its tests, not the two named ones. Neither change adds a check, a retry or a lane.

## 4. Forks

### F1: How does image evidence stop racing?

- O1: Set the viewport before navigating in `measureOnce` (`page-measure.mjs:1346-1348`). The split helpers already exist for this order (`openBlankTab`, `navigateTab`, `page-measure.mjs:1280-1288`, whose comment says callers can set the viewport first). The browser then picks the right `srcset` candidate during the load that `navigate` already waits for, so the restart never happens. Could break: every capture's first paint now happens at the final width (screenshots already happen after settle at that width, so the visible change should be small). Needs one proof that blepsis holds the viewport across `navigate`.
- O2: Extend the settle body (`page-measure.mjs:87-91`) to wait until every image the browser has started loading is complete. Covers images swapped by page scripts too. Could break: if it also waits for lazy images, it destroys the `unobserved` evidence the review depends on (`finished-site-review.md:91`, test expects it at `storefront-evidence.test.ts` lazy case) and can stall a capture on an image that never loads. Needs careful scoping to started loads only.
- O3: Change the test only (accept `unobserved` for the gallery image, or drop image fields from the scroll-0 equality, or rerun the capture inside the test). Rejected. That loosens exactly what the operator said not to loosen, and it leaves live site reviews recording missing evidence.
- Pick: O1. It removes the self-inflicted second fetch instead of waiting it out, and it fixes the production evidence at the same point. Fall back to O2 only if the proof shows the viewport does not survive `navigate`.

### F2: How does the discard suite stop timing out?

- O1: Add `--timeout=30000` to `test:satellite-update-discard` (`package.json:201`). Sized from measurement: 0.2 to 0.5 s isolated, 3.2 s worst case under 24-hog starvation, 5.1 s in the real red run. This is the same named-suite floor `hooks:selftest`, `test:cf-workers-deploy` and others already carry, and it follows Taken 2a of the earlier load-flakes fork instead of a global raise, which that fork foreclosed. Note `bunfig` `[test] timeout` is not honored, so the flag must sit in the script (same fork, Findings).
- O2: Per-test timeouts on the two named cases (`reject-branch.test.ts:276,303`). Leaves the other 50 tests in the folder at 5000 ms, and my repro failed a third case first. The class survives.
- O3: Make the fixture cheaper (`fixture.ts:370-371` builds two full sites per case). Worth doing some day, too big and too risky for this leaf, and even a fast fixture still races a wall clock under arbitrary contention.
- Pick: O1.

### F3: Does this leaf touch lane parallelism?

- O1: No. Fix the race and the budget, leave all 17 core lanes as they are. The earlier fork foreclosed capacity limits, and this chart's approved scope is the named tests.
- O2: Set a default `TAMDOMA_VERIFY_JOBS` for merge verify. The mechanism landed today (f9c52f7519) and core wall time is flat near 640 s red or green, which hints the longest lane, not CPU count, sets the wall, so a cap might cost less time than feared. Low confidence, and the caller that would set it (akrogon) sits outside this repo. This needs the pressure records that fork asked for, not a guess.
- Pick: O1 for the leaf. Record O2 as the next lever if flakes persist after F1 and F2 land, judged on per-pass `/proc/pressure` records, which I did not find in the two red passes' `record.yaml` files.

### F4: Does Test 3 enter the leaf?

- Pick: No. It was a deterministic wiring defect, already fixed by 2f1ce72a0, and it passes in 85 ms today (section 1). Including it would create work with no defect to remove. The useful residue is process only: the intake grouped it with flakes, so future flake claims should name the failure text, not only the test name.

### Proposed leaf shape (one leaf, per approval)

1. `page-measure.mjs`: viewport before navigate in `measureOnce`, with the proof below. No changes to either named test file's assertions.
2. `package.json:201`: `test:satellite-update-discard` gains `--timeout=30000`.
3. Proofs, following the earlier fork's bar (reproduce then pass, or path removed):
   - Reject suite under the exact starvation command from section 1 (24 hogs, `taskset -c 0`) goes from red to green.
   - Storefront: repeated captures at 360 under CPU load record the gallery image `loaded: true` with `current_src` ending `gallery-640w.png` every time, the lazy below-fold image stays `unobserved`, and the scroll-0 PNG hashes still match. Because my synthetic load did not reproduce this one today, the leaf should also state the removed path (resize after navigate, `page-measure.mjs:1346-1348`) as its proof leg.
   - One full `framework:verify` green, with load average recorded beside it.

## 5. Pitfalls and what removes each

- P1: Raising the storefront cases' timeouts. They already allow 240 to 480 s and the failure is wrong content, not elapsed time. Removed by F1, not by any number.
- P2: Waiting for all images in settle (O2 done carelessly). Kills lazy `unobserved` evidence and can hang captures. Removed by picking O1, or by scoping any wait to images already loading.
- P3: Trusting that blepsis keeps a viewport set on `about:blank` through `navigate`. Removed by the F1 proof: one capture at 360 must show the 640w candidate loaded.
- P4: Fixing only the two named reject cases. The named cases are whichever cases were running when contention peaked. Removed by the suite-level floor in F2.
- P5: Putting the timeout in `bunfig.toml`. The earlier fork probed it: not honored. Removed by using the CLI flag in the package script.
- P6: Adding retries anywhere (`akrogon` rerun, in-test rerun, capture rerun). Foreclosed by the 2026-10-10 decision and by the operator's words for this chart, and it would hide the production evidence race. Removed by fixing the order and the budget instead.
- P7: Shipping F1 without checking the other capture consumers. `capturePage` and `measurePage` share `measureOnce` (`page-measure.mjs:1422-1430` area), and the nav-chrome captures copy the same open-then-resize order (`:1451` onward). The leaf should say whether they change too or name why they do not need to.

## 6. Outside the intake (recorded, not leaves)

- X1: My 8-lane parallel run today (15:14 CET) produced failures in `test:render-satellite` and `test:homepage-design` in this shared checkout while other agents were closing issues in it (`git status` showed open-issue files being deleted mid-run). Not attributable to load or to a defect. Recorded only so the log in `/tmp/verify-load-flakes-e/parallel-lanes.log` is not misread later.
- X2: `current_src` can lie. When `img.currentSrc` is empty, `toLocal('')` returns the page path, so the evidence records `current_src: "/product"` for an image that has no chosen file yet (`site-capture.ts:373-382`). F1 makes this rare for eager images. Recording it honestly (empty stays empty) is a separate small fix, not needed to pass these tests.
- X3: The flake long tail clusters on the same browser machinery: `capture waits for the current document load...` 10 times, `(script) test:remote-image` 13 times, font-gate cases 7, 5, 3, 3 and 2 times (`akrogon flaky`, 2026-11-18). Whether F1's order change helps them is unproven. A before-and-after count from `akrogon flaky` after this leaf lands would show it without widening the leaf.
- X4: Both test harnesses here drive subprocesses with `spawnSync` (`storefront-evidence.test.ts:46`, `fixture.ts:430`), the area of the closed bun-spawnsync-stall chart. Nothing in today's runs points at a stall (all my runs finished, timings were CPU-shaped). Recorded as checked, not implicated.

Most important: remove the resize-after-navigate order in `page-measure.mjs:1346-1348` and put `--timeout=30000` on `test:satellite-update-discard` (`package.json:201`). That is the whole leaf. Test 3 needs nothing.
