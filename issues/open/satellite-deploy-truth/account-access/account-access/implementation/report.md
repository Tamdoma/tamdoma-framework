# Report: account-access implement

Serial-solo run (one wave, one unit). Base `a050863d7`, head `bd6e56806`.

## Changes

- `.claude/skills/dev-cf-pages-deploy/subroutines/validation/preflight/index.ts` — `assertWhoami` deleted. New `listWorkerScripts` issues the scripts list read through `requestCloudflareWorkersApi`, parses the envelope at the boundary (`success === true` and `Array.isArray(result)`, else `WRANGLER_PROJECT_FAILED` with `{status}`; non-ok keeps quota-exhausted → `CF_ACCOUNT_QUOTA_EXHAUSTED`, else `WRANGLER_PROJECT_FAILED` with redacted body + status) and returns `WorkerScriptRecord[]`. `assertProjectQuota` is now sync quota math over a supplied list; projection logic untouched. `runShutdownPreflight` input drops `wrangler`, gains `expectedAccountId` + `cfApiRetry`; it halts `CF_ACCOUNT_FINGERPRINT_MISMATCH` on receipt drift before `dryRun` return and any wrangler spawn, then runs version check + `listWorkerScripts`.
- `.claude/skills/dev-cf-pages-deploy/scripts/shutdown-core.ts` — passes `receipt.cf_account_id` and `SHUTDOWN_RETRY` into `runShutdownPreflight`.
- `preflight.md`, `shutdown.md` — whoami lines rewritten to the access read + receipt binding.
- Tests (committed first at `f4e86a3af`): `shutdown-core.test.ts` (new), `site-fixture.ts` (`createShutdownFixture`), `deploy-core.test.ts` (fingerprint test deleted, denied/malformed cases added, liveness mocks gain `/workers/scripts` envelope branch at `bd6e56806`), `network-deploy.test.ts` (no-whoami assertion), `package.json` runner line.

## Proof results

| Criterion | Command | Commit | Result |
|---|---|---|---|
| C1 shutdown | `bun test ./.claude/skills/dev-cf-pages-deploy/test/shutdown-core.test.ts -t "empty scripts list"` | bd6e56806 | `check impl-shutdown: 0` — green (all 5 in file run; whoami absent, empty list passes) |
| C1 deploy | `bun test ./.claude/skills/dev-cf-pages-deploy/test/network-deploy.test.ts` | bd6e56806 | `check impl-network: 0` — 8 pass incl. zero whoami argv in calls.jsonl |
| C2 | shutdown `-t "denied scripts list halts shutdown"` + deploy `-t "scripts"` | bd6e56806 | `check impl-shutdown: 0`, `check impl-deploy: 0` — `WRANGLER_PROJECT_FAILED`, no deploy argv |
| C3 | malformed cases, same files | bd6e56806 | `check impl-shutdown: 0`, `check impl-deploy: 0` — malformed 200 halts |
| C4 | `-t "receipt account drift"` | bd6e56806 | `check impl-shutdown: 0` — `CF_ACCOUNT_FINGERPRINT_MISMATCH`, `wrangler_invocations` `[]`, zero scripts fetches, dry-run also refuses |
| C5 | `-t "project quota projection"` inside `impl-deploy-full-2` | bd6e56806 | `check impl-deploy-full-2: 0` — 46 pass, quota projection unchanged |
| checks | `akrogon verify` (fresh checkout, `checks.cheap`) | bd6e56806 | `verify leaf bd6e5680...: green` |

Wall times: all test runs seconds; `akrogon verify` minutes (whole cheap suite, logged at `implementation/check-cheap-1792277858347-710147.log`).

## Incidents

- First full `deploy-core.test.ts` run red on 2 liveness tests (`check impl-deploy-full: 1`, log `check-impl-deploy-full-1792277805789-707727.log`): their fetch mocks answered `/workers/scripts` with `{status:"active"}` object `result`, which the new boundary parse correctly rejects as malformed. Cause was in the leaf's diff (new parse); mocks extended with the `/workers/scripts` envelope branch, committed in `bd6e56806` with `Test-Change` trailer. Rerun `check impl-deploy-full-2: 0` green.

## Limitations

- R1 stands: a non-JSON 200 body surfaces as a generic error from `requestCloudflareWorkersApi` (pre-existing, unchanged).
- No new live Cloudflare call; denial/malformed shapes are synthetic contract fixtures per the capture report's permission table.

## check.fix repair (2026-10-18)

Repaired B's three `Handed to A` items — all proof-case gaps on existing runners, no product change. Commit `b7d01329c` (before `bd6e56806`, after = `b7d01329c`).

- **F1 (C3)**: added `scripts envelope missing success` and `non-array scripts result` cases to `deploy-core.test.ts` and `shutdown-core.test.ts`. Deliberate breaks shown red: `success === false`-only acceptance → `check db1-missing-success: 1`; dropping `Array.isArray` → `check db2-non-array: 1`. Green on head: `check fix-files: 0`.
- **F2 (C2)**: denial bodies now embed the fixture token; caught `DeployHalt` asserts `context.status === 401`, message contains `10000` and `<redacted>`, and excludes the raw token, on both preflights. Deliberate breaks shown red: `{status}` context dropped → `check db4-no-status: 1`; `redact()` removed → `check db5-no-redact: 1`. Green on head: `check fix-files: 0`.
- **F3 (C4)**: `createShutdownFixture` gained `logWranglerCalls`, a wrapper-level argv log that catches the direct `wrangler --version` spawn bypassing the runner's invocation list; the drift test asserts the log file absent. Deliberate break shown red: compare moved below `assertWranglerVersion` → `check db3-drift-order: 1`. Green on head: `check fix-files: 0`.

Post-repair proof: `check fix-files: 0` (55 pass across both changed files on `b7d01329c`), `verify leaf b7d01329c...: green` (fresh checkout, `implementation/check-cheap-1792278148531-899241.log`). Criteria C1-deploy (network suite) unchanged inputs since `check impl-network: 0`; C5 quota inputs unchanged since `check impl-deploy-full-2: 0`.

## Human-only blockers

None. No env var beyond the existing `CF_TEST_*` fixture vars is required.
