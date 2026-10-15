# Implementation report: deploy-test-setup

Seat A (chart A on operator order, leaf stopped). Worktree `/home/ivan/.akrogon/worktrees/framework/deploy-test-setup`, base `287d22b1d`, head `c71e694c0`.

## Commits
- `ec9a3f440` red-first test "gate wiring: fixture sites with identical inputs are captured once", Test-Change trailer.
- `c71e694c0` gate wiring cases with byte-identical site files share one browser capture. Captures in that loop drop from 58 to 43. Test-Change trailer.

## Done-criteria
1. Met. No case removed, merged or renamed. The head lane has base's 360 test names plus the new one. All 29 gate wiring cases still run their own verdict (behavior table below).
2. Met. The counter test was red before the change (one site captured 14 times, another 3 times) and is green at head.
3. Met with one red outside the leaf (Checks).

| Run | Revision | Load start / end | Lane time | Gate loop time | Log |
| --- | --- | --- | --- | --- | --- |
| base | `287d22b1d` | 6.1 / 16.1 | 222.5 s, 360 pass | 140.4 s | `check-cfwd-base-1791978933852-2925132.log` |
| head | `c71e694c0` | 11.1 / 5.4 | 190.0 s, 361 pass | 107.8 s | `check-cfwd-head-1791980889546-2516298.log` |

Both ran `akrogon run-check -- bun run test:cf-workers-deploy`. Load differed between runs, so the 32.5 s gate loop saving is the more reliable number.

## Checks (logs in this folder)
| Check | Result | Log |
| --- | --- | --- |
| cheap | pass | `check-cheap-head-1791981929672-3818501.log` |
| test_changed | red on one test only | `check-changed-head-1791981846874-2807344.log` |
| test_changed retry, that file alone | red | `check-adi-rerun-head-1791981903708-3739540.log` |
| base run | red | `base-24554831-42dd-49ed-ba89-1a2df68257c6.log` |

The red test is "review-variants self-test starts one shared browser plus one spawned-CLI case browser" in `variant-review-shared-browser.test.ts`, outside the leaf diff. It fails on main because the test reads `self-test.log` from the checkout while the runner writes it to a temp dir and deletes it. Records: `compare-variant-review-shared-browser.yaml`, `compare-variant-review-shared-browser-head.yaml`. A fix on main is in progress, after which this leaf is refreshed and test_changed rerun.

## Plan deviation
None. Open limitation from plan D3: join prep tests still cost about 58 s. Build and capture happen inside `runPrep`, which has no hook to share them, and `deploy-core.ts` is outside this leaf's owned paths.

## Behavior to case
Each case is `gate wiring: <fixture> verdict loads declared additions through the join reader`.
- 01-clean-added-offer: a clean declared offer passes.
- 02 to 09: shared CSS, shared layout, srcset image and JS file changes fail. A same-bytes asset rename (04) passes. An undeclared route, sitemap URL or form entry fails.
- 10: request-time routes are reported as not built.
- 13: wrong sitemap host fails.
- 14 to 21: relative asset rename, offer privacy route, text equal to a resource, support link with form query, parent-relative rename, commented redirect and inline style rename pass. A hidden content change (17) fails.
- 22 to 29: script content value, module export value, import inside a string, nested template and regex in a template hole fail. XHR open rename, PROPFIND rename and conditional fetch rename pass.
- 30 and 31: an unchanged fetched blob passes and a changed one fails.
- 11, 12, join prep and every other case are unchanged.

## Refresh onto f56003b97
- Prior base and head: `287d22b1d`, `c71e694c0`. New base and head: `f56003b97`, `98efb1b04` (commits now `1f7a0aff5`, `98efb1b04`). No conflicts.

| Check on `98efb1b04` | Result | Log |
| --- | --- | --- |
| test_changed | pass. The variant-review red is gone. | `check-changed-rebased-1791983707987-445555.log` |
| cheap | red in `test:changed-reads` only | `check-cheap-rebased-1791983746182-1660447.log:108` |
| `test:changed-reads` rerun | red, same error | `check-changed-reads-rerun-1791983764780-1687660.log` |

The `test:changed-reads` red is outside the leaf diff. It fails in every leaf worktree on `f56003b97` and passes in a fresh checkout of the same revision, so local untracked state changes the scanner's result. A fix on main is in progress.

## Refresh onto 1394befa2
- New base and head: `1394befa2`, `cd7d4116e`. No conflicts. Leaf checks are now `verify` (`issues/config.yaml`); the `test:changed-reads` red is gone with the selector (37aae4944).

| Check on `cd7d4116e` | Result | Log |
| --- | --- | --- |
| verify, fresh checkout of the exact head | pass. fast 203.8 s, core 483.9 s (host shared with a second verify) | `check-verify-1791989162078-2055504.log` |
