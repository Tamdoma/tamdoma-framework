# Implementation report: browser-lane-pool

Seat A (chart A on operator order, leaf stopped). Worktree `/home/ivan/.akrogon/worktrees/framework/browser-lane-pool`. One unit, U1, run serial-solo.

- Prior base `287d22b1d`, head `02f60aa93`.
- New base `f56003b97`, head `e705ca154`. The rebase had no conflicts.

## Commit
- `e705ca154` (was `02f60aa93`): `browser.pw_launches` in `site-nav-e2e-run.ts` counts real `chromium.launch` calls. The file's `chromium` wraps Playwright's and adds one to `pwLaunches` per launch, so every launch in the file is counted. Test-Change trailer names the file. No existing expectation changed, and the value stays 1.

## Done-criteria
1. Met. site-nav runs its 10 sites on a fixed pool of 1 browser per stage, so a normal run launches 2:
   - Capture stage: `launchIsolatedBrowser`, `browser.capture_launches=1`, `browser.capture_contexts=10`.
   - Playwright stage: `launchTestBrowser`, `browser.pw_launches=1`.

   The lane passed in 92 s (`check-site-nav-green-1791979117882-3817950.log`). More than one browser is not chosen: shared-test-browser measured about 109 s on 1 browser against about 156 s on 10. Commits `287d22b1d..f56003b97` touch none of site-nav's proof paths, so it was not rerun.

   Red proof, a deliberate second `launchTestBrowser` in stage 7: on base the old check stayed green, `1 pass` (`check-site-nav-break-base-1791978912106-3112527.log`). With the fix it went red, `ASSERT browser.pw_launches: launches=2` (`check-site-nav-break-d3-1791979019657-3565405.log`). The break was reverted.
2. Met on `f56003b97`.
   - `test:variant-review`: `self-test ok: 22 cases` (`check-variant-review-1791982785422-454055.log`).
   - `variant-review-shared-browser.test.ts`: 2 pass (`check-variant-review-shared-1791982831905-593836.log`).
   - `test:e2e:emdash-kit`: 15 passed (`check-emdash-kit-e2e-1791982895180-716906.log`).
   - No concurrency input was added: `SELF_TEST_CONCURRENCY = 4` on one shared launch, emdash-kit `workers: 1`, no pool input in site-nav.
3. Not met yet. `cheap` is red only in the leaf worktree (Checks). `test_changed` has not been rerun on the new base.

## Checks on `e705ca154` (`akrogon run-check`, one at a time)
| Check | Result | Log |
| --- | --- | --- |
| cheap | exit 1: `test:changed-reads` map entry `emdash-kit/site/`. Every other sub-script passes. | `check-cheap-1791982921411-768539.log` |
| test:changed-reads, worktree | exit 1, same violation | `check-changed-reads-1791983360075-1404189.log` |
| test:changed-reads, fresh copy of `e705ca154` | exit 0 | `base-c0e7ffdc-96c6-4ada-ac05-a3b1c270e438.log` |
| test:changed-reads, fresh copy of `f56003b97` | exit 0 | `base-a29fd285-4184-492a-98e2-1c2fa1752d10.log` |
| test_changed | not rerun, stopped after the `cheap` red | none |
| selftest | old base: exit 0, 3762 pass | `check-selftest-1791980624439-1990087.log` |

The `test:changed-reads` red also hits deploy-test-setup on the same base. Local untracked state in leaf worktrees changes the scanner's result. A fix on main is in progress. `compare-test_changed.yaml` and `compare-variant-review-shared.yaml` belong to the old base and are no longer needed.

## Plan deviation
None. On the old base criterion 2 rested only on the two lane runs because the shared-browser test was red there. It now passes.

## Refresh onto 1394befa2
- New base and head: `1394befa2`, `89c940937`. No conflicts. Leaf checks are now `verify` (`issues/config.yaml`). The `test:changed-reads` red is gone with the selector (37aae4944).

| Check on `89c940937` | Result | Log |
| --- | --- | --- |
| verify, fresh checkout, host shared with a second verify (load about 45) | red: `test:emdash-kit` "beforeEach/afterEach hook timed out" (5 s default). Outside the leaf diff, which only touches `site-nav-e2e-run.ts`. | `check-verify-1791989156232-2055503.log` |
| verify, fresh checkout, run alone | pass, 555.0 s | `check-verify-1791989748944-3820672.log` |
