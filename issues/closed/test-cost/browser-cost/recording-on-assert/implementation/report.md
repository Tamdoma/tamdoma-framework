# Implementation report: recording-on-assert

Seat A (chart A on operator order, leaf stopped). Worktree `/home/ivan/.akrogon/worktrees/framework/recording-on-assert`, base `38ef05f8d`, head `fff3c81ca`.

## Commits
- `a29fd18db` red-first tests.
- `116b2563e` product change.
- `fff3c81ca` empty commit carrying the Test-Change trailers for 10 changed test files (the first `check.review` move was refused for missing citations).

## Change
`TAMDOMA_DIAGNOSTIC_RERUN=1` is the only switch that turns recording on.
- The 9 lane Playwright configs trace only under the switch. motion-probe and formspark no longer screenshot on failure.
- `--trace=on` removed from the emdash-kit, declared-surfaces and emdash-conversion package scripts. The two satellite replay scripts keep it because their checks read the trace.
- site-nav traces only under the switch.
- `page-measure.test.ts` passes `null` for the 5 PNGs no assertion reads.

## Red before the product change
- hero-small-h1 and action-activation exited 1: "default run recorded a trace.zip".
- site-nav e2e failed at `site-nav-e2e.test.ts:53`: expected no `traces/` folder, found one.

## Done-criteria
1. Met. Default runs wrote no trace.zip in hero-small-h1, action-activation, site-nav, emdash-kit, declared-surfaces and emdash-conversion. `page-measure.test.ts` passed.
2. Met. A deliberate break at `hero.spec.ts:34` run with the switch exited 1 and kept the failing test's trace.zip. The same break without the switch exited 1 with no trace and printed the rerun command. Break reverted.
3. Met. The trace.zip assertion in the hero-small-h1 and action-activation runners runs only under the switch.
4. Met. Checks below.

## Checks (logs in this folder)
| Check | Exit | Log |
| --- | --- | --- |
| test_changed | 0 | `check-test_changed-1791970466157-3013807.log` |
| cheap | 0 | `check-cheap-1791970493017-4190356.log` |
| selftest | 0 (3754 pass) | `check-selftest-1791970646204-13572.log` |

## Notes
- The emdash-conversion lane writes `.e2e-evidence/.last-run.json` into the repo with no `.gitignore` entry. Pre-existing. The copy from this run was removed.
- flaky-test-fixes edits the same `package.json:25-27` lines and both runners. Whichever lands second rebases.
