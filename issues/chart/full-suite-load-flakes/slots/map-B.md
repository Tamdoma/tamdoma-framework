# Map B: full-suite-load-flakes

Slot B, 2026-11-19. Read: INTAKE, signposts Taken, verify-runs.jsonl merge rows and four surviving logs, the seven test files, earlier flake charts and closed leaves, LESSONS. Logs for the step-commit run and one ingest run are deleted; those rest on review-B notes plus my own reproduction.

## Headline

The seven named failures are four different mechanisms. Only three are "5000 ms default under load". Two are not load timeouts at all and can be reproduced deterministically today.

## Findings per test

- F1 `ingest-spider-findings CLI > criterion 1`. File `.claude/skills/test-audit-technical-seo/test/ingest-spider-findings.test.ts:688`. Script `test:technical-page-inventory` (`package.json:44`) has no `--timeout`, the test has none, and it spawns the CLI six times (`:50-56`, three bundles at `:19-23`, two runs each). Log: `(fail) [5652.50ms] timed out after 5000ms` (one-mockup-layout `check-verify-1795104459518-4006723.log:9018`). Passing retry took 4.38 s. Mechanism: Bun default deadline. No earlier leaf.
- F2 five `step-commit.test.ts` tests (`.claude/hooks/tests/step-commit.test.ts:340-440`, in `hooks:selftest`). Review note: `ENOTEMPTY` restoring `.git.bak` at `:353`, then four tests in a broken repo. Mechanism, reproduced with `GIT_TRACE2`: the fixture copies about 5,400 files then `git add .` (`:38-53`, `:87`), so the first commit starts `git maintenance run --auto --detach`, which spawns a background `git repack -d -l --cruft`. The test at `:344` renames `.git` away while repack still runs. Repack recreates `.git/`, and the rename back fails. Load only lengthens the repack. `GIT_TIMEOUT_MS = 2_000` (`step-commit.ts:231`) is not the cause. No earlier leaf touched this file. flaky-test-fixes fixed a different file (`git-ops.test.ts`, 530c64343).
- F3 `startLocalEmDash resolves after listen` (`.claude/skills/dev-build-astro/test/emdash-kit/local-dev.test.ts:77`). Log: `Dev server failed to start within 30s.` then `exited 1 ... before http://127.0.0.1:39311 listened`, no `EADDRINUSE`. Mechanism: Astro 7.3.3 hard-codes a 30 s readiness deadline in its background launcher (`astro/dist/cli/server.js`, `const timeout = 3e4`), and the kit launcher starts it with `--background --force` (`kit/emdash/local-dev.ts:90`), a cold start. Not a port clash, though `freePort()` (`:20-34`) is also a close-then-reuse race. Earlier leaf kit-fixture-dispose (f5404adba) fixed this file's `afterAll` hook only. Failed four times since 11-15.
- F4 `site-design chain stages > a broken fixture package` (`.claude/workspaces/seo/satellite-network/test/site-design-chain.test.ts:53`). Script `test:satellite-network` (`package.json:130`) has no `--timeout`. Log: `[5253.05ms] timed out after 5000ms`, sibling passed at 4459 ms. Three tests of this describe appear in `akrogon flaky`. chain-recorded-audit sized only the `chainTest` cases.
- F5 `route-buckets legacy fixture` (`.claude/skills/dev-build-emdash/test/route-buckets.test.ts:216`). Tests carry 300000, but the `afterEach` at `:24-29` removes the copied fixture under Bun's 5 s hook deadline. Log: `a beforeEach/afterEach hook timed out`. Same mechanism kit-fixture-dispose removed in emdash-kit. No earlier leaf here.
- F6 `design-phase close survives pruned handoffs` (`.claude/skills/design-satellite-homepage/test/design-prep.test.ts:1902`). Script `test:homepage-design` (`package.json:200`) has no `--timeout`. Each case chains `spawnSync("bun")` calls (`:1939`). Log: status `null` at `:1944`, `[5001.74ms]`. Six cases take 9.6 s solo at load 37. No earlier leaf.
- F7 `each split check is accepted only by its own empty-envelope run` (`.claude/hooks/tests/foundation-split-acceptance.test.ts:441`). Failed in 580 ms, not a timeout: `pretool refused ... phase-sequence ... uncovered=development-foundation-data-verify`. Mechanism: the fixture writes `phase_entered_at: Date.now()` (`:293`) and the handoff file microseconds later. `validate-phase-sequence.ts:347-351` drops a done log whose handoff `mtimeMs` is below `phase_entered_at`. File mtimes come from the kernel's coarse clock, which lags `Date.now()` by up to 0.5 ms here (measured: 887 of 20,000 immediate writes had `mtime < Date.now()`, tmpfs, HZ=1000). Twenty files share the `phase_entered_at ... Date.now()` fixture pattern. No earlier leaf.

Standing rules already taken: per-suite `--timeout` floors sized from measured runs, global raise foreclosed, bunfig timeout not honored (`issues/chart/merge-gate/forks/load-flakes.md:31`, `verify-load-flakes/CHART.md:25`). Proof rule 5a there: reproduce then pass, or remove the failing path. Prior load harness: `systemd-run CPUQuota=15%` (verify-load-flakes report `:28`).

## Forks

- K1 F2 fix point.
  - O1 fixture repo disables background maintenance at init (`maintenance.auto=false`, `gc.auto=0`). Removes the racing process. Recommended.
  - O2 initial commit adds only `README.md`. Fewer objects, but later commits can still cross the threshold.
  - O3 retry the rename. Guards the symptom.
  - Follow-on question: production `commitStepOutputs` also triggers detached maintenance in client repos. That is normal git and out of scope unless A wants it recorded.
- K2 F7 fix point.
  - O1 fixture takes `phase_entered_at` from the filesystem clock (stat of the state file it just wrote), so handoff mtime can never precede it. Recommended for the named file.
  - O2 change the comparison in `validate-phase-sequence.ts` to tolerate clock grain. Touches a production gate, wider blast radius.
  - O3 fix all 20 files with the pattern. Same defect class, only one has a recorded red. Recommend a shared fixture helper used by the named file now, the rest as a seed.
- K3 F3 fix point.
  - O1 kit launcher stops using Astro's 30 s background deadline: start the server itself and wait for listen under the caller's bound. Removes the deadline for clients on slow machines too. Changes shipped kit code and its byte-identical site copy (`local-dev.test.ts:72`).
  - O2 drop `--force` in the launcher so starts are warm. Smaller, but fb4406ee0 added "replace existing server" semantics on that flag, needs checking.
  - O3 test-only retry. Rejected by 3a.
  - This is the only leaf that edits product behavior. A should confirm it is in scope of "make tests deterministic".
- K4 F1, F4, F6 deadline.
  - O1 `--timeout` floor on the three scripts, sized from a `CPUQuota` run. Matches the standing rule.
  - O2 floor on all 63 unflagged `bun test` scripts. Removes the class but the operator foreclosed a global raise.
  - O3 run the CLIs in-process. Large rewrite.
  - Recommend O1 and record that this is the fourth chart on this class.

## Questions

- Q1 Is K3 O1 (kit launcher change) inside the operator's item 3?
- Q2 Does a `--timeout` flag cover `afterEach` hooks on the pinned Bun? If yes, F5 could ride K4. kit-fixture-dispose assumed no and moved disposal into the test body.
- Q3 Sha 6e484602f failed twice with disjoint tests and never passed. Did akrogon merge it?
- Q4 Other 11-19 merge reds not in the intake (`c3: WebSockets`, `consent-ad-signals legacy-fail`, `check-design-instructions`, `fragment arrival`, `design-prep home rebind`). In or out?

## Pitfalls

- R1 Raising a deadline for F2 or F7 would hide them. Their fixes must name the mechanism.
- R2 `(pass)` lines vanish in child `bun test` under agent env vars (LESSONS:273). Read results from `--reporter=junit`.
- R3 Isolated green reruns prove nothing about load (LESSONS:169). Each load leaf needs a throttled run.
- R4 Source-regex pins on hook shape go red on restructure (LESSONS:225). F5 must not add one.
- R5 F2's sibling rule: git-negative fixtures must sit outside any repo (LESSONS:38). Keep `os.tmpdir()`.

## Leaf split

No leaf consumes another's output. Five leaves, all parallel:

- L1 step-commit fixture has no background git (F2, K1). Proof: red-first by tracing `GIT_TRACE2` and asserting a detached `maintenance`/`repack` child exists before the fix and none after. No load needed.
- L2 split-acceptance fixture clock (F7, K2). Proof: red-first unit showing `mtime < Date.now()` occurs for an immediate write, then the fixture value is never above the handoff mtime over a loop.
- L3 emdash launcher readiness (F3, K3). Proof: red-first with a stub `astro` on PATH that listens after 31 s. Rests on Astro 7.3.3 behavior, a pre-existing key part: cite `server.js` in the leaf.
- L4 route-buckets disposal in the test body (F5). Proof: the kit-fixture-dispose witness shape, a slow removal no longer fails the case.
- L5 sized floors for `test:technical-page-inventory`, `test:satellite-network`, `test:homepage-design` (F1, F4, F6, K4). Proof: red under `systemd-run --user --scope -p CPUQuota=15%`, green after, durations recorded.

L1 and L2 both sit in `hooks:selftest` but edit different files. L4 could merge into L5 only if Q2 is yes.

Each leaf ends with one full `bun run framework:verify`. External operations: none. `systemd-run --user` must work on this host for L5.

## Most important

F2 and F7 are deterministic bugs in fixtures, not load. F3 is an Astro 30 s limit in shipped launcher code. Only F1, F4, F5, F6 are deadline problems.
