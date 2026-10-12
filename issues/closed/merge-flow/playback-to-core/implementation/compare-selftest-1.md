# Compare record: hooks:selftest (first run)

- Command: `bun run hooks:selftest`
- Args/scope: whole folder `.claude/hooks/tests`, `--timeout=30000 --isolate`
- cwd: `/home/ivan/.akrogon/worktrees/framework/playback-to-core`
- Material conditions: `bun install` done (lockfile copyfile); TMPDIR defaulted to the akrogon scratch path (long) for run 1; Chrome + blepsis on PATH.
- Leaf revision at run 1: `93a455183` (base `349c15739`)
- Retry revision: `16dd3c421` (verify-aliases + launch-failure test corrected in between)
- Run 1 log: `/tmp/selftest2.log` (copied to `implementation/selftest-run1.log`)
- Retry log: `implementation/selftest-retry.log`

## Units failing in run 1 (7)

| Unit | Cause in diff? | Verdict |
|---|---|---|
| verify-aliases > framework:verify:core is six lanes … | YES — leaf adds `test:playback-probe` lane per brief criterion 2 | corrected by A (`78040bd45`), green standalone |
| capture-website.ts --case stop keeps named failure evidence at the caller holder | none — `session-trace.ts` missing session_id flake, untouched paths | retry |
| csp-spine stage 5 runPrep ships _headers ×2 | none — `SITEMAP_FINALIZER_STALE` preflight in `deploy-core.ts`, untouched | retry |
| verify-offer-tracking.ts --self-test routes scratch through os.tmpdir() | none — scratch ENOENT `operator-invariant.schema.yaml` | retry |
| apply-change-routes.test.ts (pinned leak `apply-change-routes-*`) | none | retry |
| unit-outcome-consumers create CLI re-emits unfinished units + sync sources | none — scratch path ENOENT | retry |

Retry: one rerun of the same command under `TMPDIR=/tmp` (operator-pinned: run-check uses `/tmp/akr-*`; the long scratch TMPDIR also hung `verify-motion-coverage.js` on Chrome's singleton socket path in run 1's sibling core run).

## Retry result

`retry rc=0` — 3670 pass / 0 fail in 276 s. Additionally, the `akrogon run-check verify` run (canonical `TMPDIR=/tmp/akr-*`) ran the identical selftest green at 3670/0 (verify-run1.log:9188-9191). All 6 no-cause units are `inconsistent` (green on retry + green under run-check): capture-website stop, csp-spine ×2, verify-offer-tracking, apply-change-routes, unit-outcome-consumers ×2. The verify-aliases unit is `new`-caused and repaired at `78040bd45` (green in retry). No base run needed.
