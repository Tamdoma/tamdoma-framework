# Review A: browser-lane-pool

Phase: check.review, initial blind review, 2026-10-14. No peer review read.
Base: `1394befa26da21553cddc7afcb442d2e1e407324`.
Reviewed head: `89c9409374e86d2cd46a2b477e418c6cc7ebae36`.
Verdict: **ready**. No Fix, Nit or operator action.

## Review

Read brief, plan, design, report, reference index, skills area, renderer contract, site-nav parent/child runner, browser-owner launch helper, variant-review launch flow and EmDash Playwright config. The diff changes only site-nav's launch-count instrumentation. No AREA.md or lesson changes. No documented behavior changed.

D3 counts actual calls through the real Playwright launch method, forwarding its options and promise without replacing browser behavior. `launchTestBrowser` still adds owner tags and calls that method once. All current stage-7 launch paths use the wrapper, and the assertion now runs after the stage and browser close. The existing ten-site interaction assertions, contexts, servers and cleanup remain. No case, timeout, trace rule or launch option was removed or weakened.

D1/D2 retain one capture browser and one interaction browser for site-nav, one shared variant-review browser with four concurrent cases plus the existing spawned CLI case, and EmDash workers=1. No concurrency input was added. Choosing one browser satisfies the brief without requiring justification for a larger value.

## Verification

1. Site-nav proof: the deliberate second stage-7 launch passed on the old counter (`check-site-nav-break-base-1791978912106-3112527.log`), failed with `ASSERT browser.pw_launches: launches=2` after the change (`check-site-nav-break-d3-1791979019657-3565405.log`), and the restored run passed in 91.90 s (`check-site-nav-green-1791979117882-3817950.log`). The parent checks launch counts and ten capture contexts. Current full verify reruns the ten-site case successfully in 101.13 s. The report names the fixed value, two normal-path launches and earlier 1-versus-10 measurements.
2. Current full verify includes variant-review's 22 passing self-test cases, the two shared-browser/failure cases, and EmDash E2E's 15 passes. Inspected the fixed constants and launch flows directly.
3. Accepted current-head `implementation/check-verify-1791989748944-3820672.log`, with base/head identified in the log, locked setup, own-modules guard and full framework verify. Fast exits 0 in 163.3 s and core exits 0 in 391.6 s. Authoritative check_end for run `c2242464-04ac-4089-8834-c5dbadf1b88d` records exit 0, 554.984 s. This configured full check includes cheap and supersedes the removed test_changed command. The prior same-head EmDash hook timeout under concurrent verifies is followed by this complete green run, with no known-red waiver or filtered runner.

Computed `git range-diff 287d22b1d..02f60aa93 1394befa2..HEAD`: the feature commit compares equal. The current full verify covers refreshed inputs, so no additional rerun is needed. Worktree clean and `git diff --check` passes. No code edits or commits. Requesting merge with slot A verdict ready.

Phase result: `env -u TMPDIR akrogon phase browser-lane-pool merge --slot A --verdict ready` exited 0 and returned `recorded`. Slot A's ready verdict is recorded; the leaf awaits the other initial review and has not moved to merge.
