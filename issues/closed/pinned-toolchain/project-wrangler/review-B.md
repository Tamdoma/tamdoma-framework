# Slot B review, 2026-11-12

Verdict: **fix**.

Base: `1ade05db399bd8f8ab51cea4b91dcb5ec1dc5f3a`  
Reviewed head: `e45cdd832a4706015ab7bf56c490b4572234521a`

Initial review of the whole diff. No peer review was read. Source files stayed unchanged and no commits were made.

## Fixes

### F1. Require exact version equality

Location: `.claude/skills/_shared/libraries/wrangler-bin.ts:52`.

The probe parses a version and then uses `reported.includes(expected)`. Pages therefore accepts a binary printing `14.54.0` when its pin is `4.54.0`. The same defect accepts workers `4.143.10` for pin `4.143.1`. Previously both lane assertions compared the parsed version with `!==`.

This is the wrong-version scenario explicitly required by brief criterion 3, and also breaks criterion 5's workers mismatch behavior. The installed binary is the preflight input, and accepting a different version permits deployment with an untested CLI. The criterion supplies the blocking scenario. The offline reproduction is not claimed as evidence of a production incident.

Reproduction: place an executable shell script printing `14.54.0` at a fixture's `node_modules/.bin/wrangler`, bind the fixture with `TAMDOMA_WRANGLER_ROOT`, and call pages `assertWranglerVersion("4.54.0")`. It returns successfully. Compare parsed versions exactly and leave a regression at this assertion boundary. Existing wrong-version coverage uses only `9.9.9` and misses containment.

### F2. Preserve workers failed-probe messages

Locations: `.claude/skills/_shared/libraries/wrangler-bin.ts:50` and `.claude/skills/dev-cf-workers-deploy/scripts/libraries/wrangler-runner.ts:156`.

The shared probe discards stdout on failure. Workers then substitutes `wrangler --version exited <status>` for the previous `stderr || stdout`. For a failed probe printing `startup diagnostic\n` to stdout with empty stderr and exit 3, the message changes from `WRANGLER_VERSION_MISMATCH: startup diagnostic\n` to `WRANGLER_VERSION_MISMATCH: wrangler --version exited 3`. Empty stdout and stderr also change the prior message. Status remains 3, so the code/status preservation does not preserve the message.

This is the failed version-probe branch of brief criterion 5's byte-for-byte mismatch-halt contract and plan D5/D11, which explicitly retain stdout for that formatting. The criterion supplies the blocking scenario. Restore stdout in the probe's failed result and retain the existing workers mapping. Add a failure-branch parity regression. The current parity tests cover missing binaries and successful probes reporting a different version only. This finding does not request a different halt code for failed probes, the dissent design rejected.

### F3. Preserve the restored binary when resuming the live stage

Location: `.claude/workflow/scripts/run-satellite-update-replay.ts:2568`.

Real source: the existing CLI action `--from-stage live --evidence-dir <existing-run>` after the first live attempt fails in the build, cycle, E2E or cleanup. `main` reloads the same consumer (lines 2478–2508). `stageLive` skips only a completed record (lines 2824–2830), so a failed attempt runs preparation again.

First preparation moves the stub to `live/wrangler.seam-stub` and restores `wrangler.seam-hidden` to `.bin/wrangler`. A second preparation unconditionally moves that real binary over the saved stub. There is now no hidden binary to restore. The next assertion fails AC9 with a missing binary, preventing the documented resume and replacing its saved seam artifact with the real CLI.

Offline reproduction: create the exact post-materialization files, call `prepareLiveWrangler` and `assertLiveWrangler` successfully, then repeat those calls against the same consumer/evidence directory. The second preparation leaves both `wrangler` and `wrangler.seam-hidden` absent, and the second assertion fails AC9. This traces the real resume flow without launching a live stage. Preserve already-prepared state and add a same-consumer repeat case. Existing tests prepare only once. This is a regression in the changed stageLive integration, related to criterion 4 and the existing CLI resume contract printed by `--help` and the script header.

## Verification evidence

All logs below were read through `akrogon log`. The proof script ran entirely offline, used a temporary directory under `$TMPDIR`, and was removed with its fixtures on exit. Its exit 0 means the observations were captured, not that the three contracts passed.

- `check b-setup: 0 implementation/check-b-setup-1794487376807-1565505.log`. Ran configured setup under `flock` before the dependency-using proof. Frozen install reported no changes.
- `check b-contract-proofs: 0 implementation/check-b-contract-proofs-1794487413815-1582586.log`. First called the real root's pages assertion with PATH containing only a dedicated node/bun symlink directory, proving criterion 1's real installed binary preflight. Then reproduced F1, F2 and F3 as described above. F3 output included `bin exists=false, hidden exists=false` and the missing-binary AC9 diagnostic.
- `check b-area-paths: 0 implementation/check-b-area-paths-1794487438106-1588697.log`. One shell command listed the concrete repository-root paths named by changed `.claude/skills/AREA.md`. All 18 exist, including the new shared resolver.

Current implementation proofs retained, rather than repeating green suites on an unchanged tree:

| Criteria | Kept log under implementation/ | Observed result |
|---|---|---|
| 1–4, pages | `check-c4-pages-full-1794486930615-1282343.log` | 182 pass, 0 fail across 11 files, including deploy, shutdown, network, replay, renderer and dry-run cases |
| 4, replay helpers | `check-c4-replay-units-1794486907460-1282348.log` | 30 pass, 0 fail |
| 5, whole workers command | `check-c5-workers-full-1794486992018-1282346.log` | 580 pass, 0 fail across 11 files |
| 6, actual updater/registry/install | `check-c6-consumer-fixture-1794487110804-1282351.log` | consumer updated, `project-wrangler-ok version=4.54.0` |
| Configured cheap check | `check-cheap-1794487180526-1423251.log` | exit 0 in timings, runner completes |

The later pages command includes the planned deploy-core and C4 files. The workers command is exactly `bun run test:cf-workers-deploy`. The updater fixture is the planned direct invocation. These current runs follow the implementation commit and use the reviewed source tree. Subsequent citation commits contain no source changes. No planned test or runner was skipped, filtered or disabled by the diff, and no proof-command substitution was recorded or needed. The current proof commands do not catch F1–F3.

Read the recorded workers deliberate-break log `check-c5-guard-break-1794484370613-355997.log`: its two missing-binary byte assertions fail after `not found` becomes `absent`. The dry-run guard log `check-c4-dry-guard-break-1794484440894-427536.log` contains a failing dry-run test and a 31-pass/39-fail summary, but its wrapper recorded exit 0. It is treated as a deliberate-break trace, never a passing check. Later current pages coverage is green. No new suite failure or known-red claim arose in this review.

No covered live or paid operation was launched by B. The leaf declares no grants. The report acknowledges an unintended real API request during an earlier unwrapped test run and the subsequent fixture wrapping. Review used the corrected local seams only. No operator action is required for these fixes.

## Docs and scope audit

Opened the changed behavior's existing pages `SKILL.md`, quickref, preflight procedure and implementation, workers preflight procedure, the reference index, skills/workflow AREA entry points and satellite runbook. The pages halt code is registered in runtime, schema and quickref. SKILL.md and the preflight procedure have no exhaustive halt-code list requiring another entry. The existing live-stage and resume contracts ground F3. No dead concrete AREA pointer was found.

Traced pages site/pitch/network deployment and shutdown into the shared pages runner, plus satellite-live-wrangler's reuse of that runner. Workers retains its project-root runner. Root manifest pins `wrangler` exactly to `4.54.0`, the lock contains its closure, and a current frozen install plus the updater fixture verify materialization after the base refresh. No recording or pin file changed. No lesson file changed or retired.

The implementation adds an environment binding and a fourth probe result beyond the planned interface. This review's blocking claims are the concrete behavioral defects above. It does not reopen the recorded version/code decisions or request a full live replay.

## Test-Change trailers

Reviewed `1ade05db399bd8f8ab51cea4b91dcb5ec1dc5f3a..e45cdd832a4706015ab7bf56c490b4572234521a` against the path rule in akrogon's `src/test-files.ts`. The citations below appear in the two citation commits. The first product commit has no trailers. All changed existing paths matched by that rule have a source citation in the reviewed range. `package.json` and `bun.lock` are extra citations, outside that path rule. No existing regression assertion or fixture outcome was removed. Fixture invocation changes follow the brief's relocation requirement. The new parity assertions implement criterion 5.

- `Test-Change: package.json leaf adds the pinned wrangler devDependency that the done-criteria exercise (consumer materialization of node_modules/.bin/wrangler)`
- `Test-Change: bun.lock regenerated to record the wrangler package closure; criterion 6's fixture update replays it end to end`
- `Test-Change: .claude/skills/dev-cf-pages-deploy/test/_helpers/network-fixture.ts spawned run deploys under CLAUDE_PROJECT_DIR=<offline root>; PATH no longer carries bin_dir (leaf: wrangler resolves at node_modules/.bin)`
- `Test-Change: .claude/skills/dev-cf-pages-deploy/test/_helpers/site-fixture.ts fixture fake wrangler moved to <root>/node_modules/.bin; withFixtureWranglerRoot binds TAMDOMA_WRANGLER_ROOT for in-process calls; argv logging on the shim wrapper (leaf: project-local resolution)`
- `Test-Change: .claude/skills/dev-cf-pages-deploy/test/deploy-core.test.ts every deploy-entry call wrapped in withFixtureWranglerRoot; new cases for local-bin pass, WRANGLER_NOT_INSTALLED, WRANGLER_VERSION_MISMATCH, dry-run-no-binary (leaf criteria 1-4)`
- `Test-Change: .claude/skills/dev-cf-pages-deploy/test/network-deploy.test.ts new case runs the offline .bin wrangler with a PATH decoy (leaf criterion 4)`
- `Test-Change: .claude/skills/dev-cf-pages-deploy/test/offline-cloudflare/index.ts seam stub installs at <wranglerRoot>/node_modules/.bin and parks a pre-existing real binary as wrangler.seam-hidden (leaf: stub must intercept production's .bin resolution)`
- `Test-Change: .claude/skills/dev-cf-pages-deploy/test/offline-cloudflare/self-test.test.ts spawns the stub by absolute wrangler_path (leaf: no PATH shim)`
- `Test-Change: .claude/skills/dev-cf-pages-deploy/test/redeploy-reconcile.test.ts spawns the stub by absolute wrangler_path, PATH bin_dir prepends removed (leaf criterion 4)`
- `Test-Change: .claude/skills/dev-cf-pages-deploy/test/renderer-deploy-contract.test.ts runPerSiteDeploy wrapped in withFixtureWranglerRoot (leaf criterion 4)`
- `Test-Change: .claude/skills/dev-cf-pages-deploy/test/shutdown-core.test.ts runShutdownDeploy wrapped; new local-bin and dry-run cases (leaf criterion 4)`
- `Test-Change: .claude/skills/dev-cf-pages-deploy/test/wrangler-replay.test.ts replay spawns by absolute wrangler_path (leaf: no PATH shim)`
- `Test-Change: .claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts WRANGLER_VERSION_MISMATCH case asserts byte-exact message with reported version (leaf criterion 5)`
- `Test-Change: .claude/skills/dev-cf-workers-deploy/test/emdash-profile.test.ts byte-exact WRANGLER_NOT_INSTALLED and WRANGLER_VERSION_MISMATCH halt asserts at runner and preflight levels (leaf criterion 5)`
- `Test-Change: .claude/workflow/scripts/fixtures/satellite-update-replay/wrangler-kill-shim shim forwards to ./wrangler.real beside it instead of scanning PATH (leaf: production resolves .bin, so the shim replaces the binary in place)`
- `Test-Change: .claude/workflow/scripts/run-satellite-update-replay.test.ts new stageLive wrangler-probe cases: stub/real swap, AC9 on missing and mismatch, kill-shim byte-identical restore (leaf criterion 4)`

Judgments: every pages helper/test/seam citation maps to brief criterion 4's fixture-root binary and the maintained existing test outcome. The workers test citations map to criterion 5's exact-message requirement. The replay test/kill-shim citations map to criterion 4's consumer-local live-stage invocation and its preserved forced-failure proof. The manifest/lock citations map to criteria 1 and 6. These sources justify the changes. The green recorded runs do not establish the additional cases in F1–F3.

## Nits and operator actions

No separate Nit or operator action. Request `check.repair` with verdict `fix`.

## check.repair, 2026-11-12

Starting reviewed head: `e45cdd832a4706015ab7bf56c490b4572234521a`. Repaired head: `0bfcf5a9d118659514207288e573c7310eaab69d`.

Read both initial reviews. All actionable fixes are repaired. A/Fix 2 and B/F3 describe the same preparation/resume defect and share one repair. Each distinct bug has its own reproduction-test commit followed by its own product commit. Existing expectations, design decisions and live scope were unchanged.

| Finding | Reproduction commit | Product commit | Repair |
|---|---|---|---|
| B/F1 | `5dcf89a053` | `4dcbf5b972` | Compare the parsed version exactly in the shared probe. |
| B/F2 | `bb79e55dd1` | `aab76ac0e2` | Carry stdout on a failed probe and preserve workers `stderr || stdout`, including empty output. |
| A/Fix 1 | `fe8066050e` | `ef522ee61f` | Create the live evidence directory before parking the seam stub. |
| A/Fix 2 and B/F3 | `b0292abace` | `0bfcf5a9d1` | Only park the seam stub while its hidden real binary exists. Recover an interrupted kill-shim swap from `wrangler.real` through the existing restore helper. Leave an already prepared consumer and its saved stub intact. |

The existing hidden/real files identify the lifecycle states, so no new marker, state file or configuration was added. Searched every `resolveWrangler`, `prepareLiveWrangler` and `restoreLiveWrangler` caller. The comparison/diagnostic fixes sit in the shared probe and workers mapping. Preparation has one production caller, stageLive. Its repeated preparation and interrupted shim states are covered by one parameterized reproduction test. This is the first repair round, not a repeated repair failure.

### Red-before / green-after

Each narrow command below ran through `akrogon run-check --name <label> -- bun test <file> --test-name-pattern <name>`. Filters isolate the reproduction only. Full planned proofs below run without filters. All kept logs were read back using `akrogon log`.

| Finding | File and pattern | Red result | Green result |
|---|---|---|---|
| B/F1 | pages `test/deploy-core.test.ts`, `preflight rejects a version containing the pinned version` | 1 failed because preflight resolved instead of rejecting | 1 passed |
| B/F2 | workers `test/emdash-profile.test.ts`, `emdash preflight preserves failed version-probe output byte for byte` | 1 failed on the replaced diagnostic | 1 passed, checks both stdout-only and empty diagnostics |
| A/Fix 1 | workflow `run-satellite-update-replay.test.ts`, `prepare creates the fresh live evidence directory` | 1 failed with rename ENOENT | 1 passed |
| A/Fix 2 and B/F3 | same workflow file, `prepare resumes the same consumer` | all 3 interrupted/prepared states failed AC9 | all 3 passed, preserving real/stub bytes |

- `check repair-setup: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/pinned-toolchain/project-wrangler/implementation/check-repair-setup-1794487693254-1625004.log`
- `check repair-f1-red: 1 /home/ivan/Work/infra/tamdoma/framework/issues/open/pinned-toolchain/project-wrangler/implementation/check-repair-f1-red-1794487704829-1625540.log`
- `check repair-f1-green: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/pinned-toolchain/project-wrangler/implementation/check-repair-f1-green-1794487713357-1626069.log`
- `check repair-f2-red: 1 /home/ivan/Work/infra/tamdoma/framework/issues/open/pinned-toolchain/project-wrangler/implementation/check-repair-f2-red-1794487726510-1626846.log`
- `check repair-f2-green: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/pinned-toolchain/project-wrangler/implementation/check-repair-f2-green-1794487742662-1637995.log`
- `check repair-a1-red: 1 /home/ivan/Work/infra/tamdoma/framework/issues/open/pinned-toolchain/project-wrangler/implementation/check-repair-a1-red-1794487760488-1651228.log`
- `check repair-a1-green: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/pinned-toolchain/project-wrangler/implementation/check-repair-a1-green-1794487760897-1651794.log`
- `check repair-resume-red: 1 /home/ivan/Work/infra/tamdoma/framework/issues/open/pinned-toolchain/project-wrangler/implementation/check-repair-resume-red-1794487788791-1687330.log`
- `check repair-resume-green: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/pinned-toolchain/project-wrangler/implementation/check-repair-resume-green-1794487789451-1688235.log`

### Planned proof reruns

The shared probe changed, so rerun criteria 1–5, including the original tests B did not write. The updater fixture also reruns against the current committed release to account for its whole-tree release input. Setup ran first under the configured install lock. No grant, paid operation or Cloudflare mutation is needed for these planned proofs.

- Criteria 1–4: `check repair-c1234-pages: 0 implementation/check-repair-c1234-pages-1794487847058-1718148.log`, 156 pass / 0 fail, using the plan's six-file C4 command with no test filters. It includes the original C1–C3 deploy cases B did not write.
- Criterion 4, final workflow test source: `check repair-c4-replay-final: 0 implementation/check-repair-c4-replay-final-1794487960171-1857609.log`, 34 pass / 0 fail, using the exact planned replay test command. The original swap/probe tests B did not write still pass.
- Criterion 5: `check repair-c5-workers: 0 implementation/check-repair-c5-workers-1794487951183-1718181.log`, 581 pass / 0 fail, using the whole planned `bun run test:cf-workers-deploy` command. The original workers parity and deployment tests pass with the repair.
- Criterion 6: the first repaired release passed in `check repair-c6-consumer: 0 implementation/check-repair-c6-consumer-1794488052001-1718190.log`. The final release also passed: `check repair-c6-consumer-final: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/pinned-toolchain/project-wrangler/implementation/check-repair-c6-consumer-final-1794488173196-1877707.log`, printing `project-wrangler-ok version=4.54.0` after the real updater/install at final head `0bfcf5a9d118659514207288e573c7310eaab69d`.

The first `akrogon verify` on `d4c86fd50ad040c53c65472102940789234745bc` failed the cheap command with hooks:typecheck TS2769: my new test annotated file buffers as the broader `Buffer<ArrayBufferLike>`, incompatible with Bun's NonSharedBuffer assertion overload. This was caused by the repair, so no retry/known-red exception applies. The F3 product commit was amended to use `Buffer<ArrayBuffer>`. No test expectation changed. The full replay proof was repeated after that latest test edit.

Final `akrogon verify` on `0bfcf5a9d118659514207288e573c7310eaab69d` is green. Its configured setup and cheap checks completed, and `check cheap: 0 implementation/check-cheap-1794487990063-1857880.log` records the passing check. The rejected cheap log is `check-cheap-1794487911558-1762352.log` (exit 2). Both were read through `akrogon log`. No merge_checks were run. Pages and workers proof inputs were unchanged by the final workflow-test annotation correction, so their green results remain applicable.

### Handoff and deferred concerns

No Fix is handed to A. No operator action is open. A's N1 has no production setter identified, and N2/N3 are local unused-surface concerns already deferred in the initial review. B adopts no additional reusable Nit and makes no cleanup or lesson change for them. No new live proof or full live replay is requested by these repairs.

### Repair result

All fixes in both initial reviews are resolved. The planned proofs and final configured verification pass. The worktree is clean and `git diff --check` passes. No operator action, handoff or reusable Nit remains with B. Request merge on the final committed head.

### Phase guard citations

The first merge move was refused because the installed phase guard requires fresh `Test-Change` citations for the three changed frozen product inputs as well as test files. Added citation-only empty commits, separated by repair, without changing the source tree:

```text
669ddbcdd6 chore(pinned-toolchain): cite live preparation repair input
c3488ffce3 chore(pinned-toolchain): cite workers diagnostic repair inputs
c380846a3c chore(pinned-toolchain): cite exact version repair input
```

Final branch head: `669ddbcdd6eafe32eb55d6ad9828b751781da2cd`. Its tree is identical to the fully verified `0bfcf5a9d118659514207288e573c7310eaab69d` tree, confirmed by `git diff --exit-code 0bfcf5a9d..HEAD` and equal tree IDs. The green configured receipt and all final proofs remain applicable. No additional test run is needed for commit-message-only changes.

Actual phase result: `akrogon phase project-wrangler merge --slot B` printed `moved merge`.

## Merge attempt e4a32140-97c9-4a0d-a801-59f2aba382a4, 2026-11-12

Applied top: `bb97317f0bdf854e729791e32a1372ae38f395ed`. Rebase target: `b6ba9a77b2d0b6833d8ee74bc9f526d7c4f9522f`. Prior reviewed base/head: `1ade05db399bd8f8ab51cea4b91dcb5ec1dc5f3a` / `669ddbcdd6eafe32eb55d6ad9828b751781da2cd`. Worktree is clean and HEAD equals the supplied top. B did not fetch, rebase or change code.

The command handed over red merge receipt `991adc23-d3b7-4877-8545-24cc95d5d19e`. Exact failed configured command: `bun run framework:verify`, exit 1. Kept log: `implementation/check-verify-1794488816571-1978597.log`, read with `akrogon log`. Receipt failure: `(script) test:remote-image`. The injected negative control prints a deliberate `CONNECT cdn.shopify.com:443` failure. The later ordinary build prints `[FAIL] no network attempts during build: GET /; GET /` and `remote-image: 1 assertion(s) failed`, making `test:remote-image` exit 1. The full runner reaches its own summary and exits normally.

Judgment before retry: no cause identified in this leaf's diff. The remote-image runner, its proxy control, OptimizedImage template and fresh-root installer are unchanged. The test installs its own site dependencies in a disposable fixture, rather than using the root Wrangler dependency closure. The leaf changes deployment resolution, its seams/tests and the root Wrangler dependency. Main's only intervening changed path is `satellite-review-records.test.ts`. This is outside the leaf's done-criteria. Follow the shared unchanged-head retry rule before considering known-red coverage or a handoff.

Retry launched: `akrogon verify --attempt e4a32140-97c9-4a0d-a801-59f2aba382a4` on the unchanged applied top. Result: green, receipt `cf9bbf00-c9ac-4387-860b-86731a788e86`.

Applied-rebase audit: `check merge-range-diff: 0 implementation/check-merge-range-diff-1794488924495-2311177.log`, read through `akrogon log`, shows all 14 branch commits unchanged (`=`) between the prior reviewed range and the applied top. No conflicts or added product changes appeared. Gathered the completion owner's `ISSUE.md` and all three leaf briefs (`updater-install`, `drop-bun-pin`, `project-wrangler`) for any completion broadcast after landing.

### Merge retry result

Unchanged-head retry passed `bun run framework:verify` with exit 0. The ordinary remote-image build reports `[PASS] no network attempts during build` and `remote-image: all assertions passed`; its injected negative control still refuses the deliberate request. Pages: 183 pass / 0 fail. Workers: 581 pass / 0 fail. The full framework runner completes normally.

Disposition of initial red `991adc23-d3b7-4877-8545-24cc95d5d19e`: **inconsistent**, based on the required green retry on the identical applied head. No product repair, known-red cover or base-red issue filing is warranted. Passing merge receipt: `cf9bbf00-c9ac-4387-860b-86731a788e86`. Passing kept log: `/home/ivan/Work/infra/tamdoma/framework/issues/open/pinned-toolchain/project-wrangler/implementation/check-verify-1794489471051-2299917.log`, read through `akrogon log`; initial red log remains `check-verify-1794488816571-1978597.log`. No branch or source changes were made during merge.

`akrogon phase project-wrangler merged --slot B --check --attempt e4a32140-97c9-4a0d-a801-59f2aba382a4` returned `ok`, recording tested head `bb97317f0bdf854e729791e32a1372ae38f395ed`. Completion-owner briefs were gathered before the final merge call.
