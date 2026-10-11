# Silent pass notes, slot C, 2026-10-11

Blind. Read: INTAKE, silent-pass.md Question and Carries, sandbox and flake Taken, live source, logs under /tmp/akrogon-1000/recording-consumers-ae8dc99fbced (grep only). One scratch probe of bun's exit code, deleted after. Nothing in the checkout run.

## Q1 Checks that pass when they could not run

Count (code sweep over `.claude/`, every cited line read today; gate = everything under `bun run framework:verify` plus the leaf checks in issues/config.yaml):

| site | lane | missing dependency | what happens | what the gate sees |
| --- | --- | --- | --- | --- |
| `test-audit-satellite-network/test/run-fixtures.ts:3045` `if (chromeBinary === undefined) return 'pass' as const` | core, test:audit-satellite-network (package.json:30, :164) | Chrome binary on PATH | case recorded `pass` (capture(), :97-104) | green, no marker |
| `.claude/hooks/tests/manifest-enforcement.test.ts:440-442` `console.log('[SKIP] ...'); return;` | fast via hooks:selftest and every leaf selftest check | symlink or junction permission on the filesystem | test body returns early | counted pass, text marker only |
| `.claude/hooks/tests/csp-spine.test.ts:384-385, :425` `describe.skip` / `test.skip` when the stage-1 recording is absent | fast via hooks:selftest and leaf selftest | fixture `fixtures/csp-spine/recordings/stage-1` | suite skipped | bun prints `N skip`, exit 0 |

Three sites. Two pass silently, one skips. None fails and none turns verify red: bun exits 0 with skipped tests (T2 today: a file with `test.skip` and `describe.skip` printed `2 skip, 0 fail`, exit 0), `bun run --no-exit-on-error` only propagates non-zero member exits (merge-verify.log:6164), and run-verify-stages.ts reads stage exit codes only (:101, :112-114). The third site is dormant today: the stage-1 recording is committed (`fixtures/csp-spine/recordings/stage-1` exists) and the green selftest logs print no skip line (`3527 pass, 0 fail`), but the branch stays armed for the day the recording moves.

Not counted, checked: run-fixtures.ts:71-72 skips real Lighthouse only under `--integration`, which verify does not pass; `_shared/libraries/page-measure.test.ts:62-108` and `satellite-site-capture.test.ts:189-208` register their real-Chrome test only when Chrome exists, but no verify script runs those files; lead-trigger run.js:227-229 turns a skipped generator into `failed = true` (loud); review-variants.mjs:585-600 and run-fixtures.ts:3027-3040 assert the loud BROWSER_UNAVAILABLE path on purpose. Leaf checks parity and contracts: no dependency branch found.

Loud contrast, same dependency: page-measure.mjs:346-355 `process.exit(3)` when no browser launches. It is the opposite failure: attempt 7d0af76f's fast stage died at 101 s with code 3 and 99 of 235 selftest files never ran (solo-7d0af76f-verify.log:3412-3414). Not a silent pass, but it hides every result after it.

Pick: fail closed by deleting the three branches, not by teaching the gate to read skips.
- run-fixtures.ts:3045: drop the `return 'pass'`; the case fails with "no Chrome binary on PATH". Core already needs a browser for test:variant-review and test:render-satellite, so a Chrome-less host is red there anyway; this case only stops lying about it.
- manifest-enforcement.test.ts:436-443: drop the junction fallback and the `[SKIP]` return; on Linux `symlinkSync` works, and a permission failure is a failure. The fallback came in with 07ec49da8 (a fold of 83 files), not from a recorded need.
- csp-spine.test.ts:383-385, :423-427: replace the `describe.skip` switch with a hard assertion that the recording exists, since it is committed.
Reason: a check that cannot run has not passed; the gate's only sensor is the exit code, so the only honest states are pass and fail. Cost: three small edits, one run of hooks:selftest and test:audit-satellite-network. Sensor: no `return 'pass'`, `[SKIP]`, `describe.skip` or `test.skip` under gate paths (grep), and the bun summary line of every selftest log stays without a `skip` count.

Rejected:
- Report skipped and make the wrapper count skips as red. Keeps the branches and adds a parser of bun's summary text to run-verify-stages; the first site (`return 'pass'`) is not a skip at all, so the parser would miss the worst case.
- Make missing dependencies exit 3 like page-measure. That kills the whole bun process and hides the rest of the suite (the 99-file blast radius above). One test fails, the others run.
- Quarantine or retry. Off route.
- A lint rule against skip idioms. Two of three sites are plain control flow a rule cannot see.

Evidence: table lines read today; package.json:8, :30, :164; issues/config.yaml checks; run-verify-stages.ts:101, :112-114; T2 bun 1.4.2 exit 0 with skips; T1 solo-7a18301d-verify.log summary `3527 pass / 0 fail`, solo-7d0af76f-verify.log:3412-3414.

Pitfalls:
- The Chrome case runs headless Chrome in core on a host that has it; after the change a host without Chrome fails here and in three other core members at once. That is the correct signal, but the attempt record should name the dependency once, not four times. Removal: the failure message names `CHROME_PATH`/`CDP_BROWSER_BINARY` as the declared way in.
- The sweep used fixed patterns over `.claude/`; a bare `return` guarded by an env or binary probe in a long file (deploy-core.test.ts has many control-flow returns, none dependency-shaped at the lines read) can hide. Removal: the grep sensor above plus the bun skip line; both are cheap to rerun.
- Deleting the stage-1 skip makes the test depend on a committed 5-recording fixture staying committed. Removal: the hard assertion names the capture script that regenerates it.

## Questions the fork does not ask

- Should the attempt record carry bun's summary counts (pass, skip, fail) per check, so a skip count above zero is visible without reading logs?
- `issues/config.yaml` `env:` declares only DISPLAY, WAYLAND_DISPLAY, XDG_RUNTIME_DIR. The browser binary is found by PATH probe (page-measure.mjs:241-249). Should CHROME_PATH be a declared check input so "no browser" cannot happen by PATH narrowing? One line for akrogon.
