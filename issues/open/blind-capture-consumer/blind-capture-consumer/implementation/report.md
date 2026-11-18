# Implementation report: blind-capture-consumer

Base: `35456f79a5c7041873f12370771a4e7d79734ca3` (origin/main at final refresh; prior base `9797fd04e6` before the rebase). Committed head: `754dae3a260c97ff7bd3383e75f8862afdd9936d`. Delegated run: 3 waves, 5 workers, all landed by cherry-pick.

## Changed files and reasons

- `d801c48e97` (tests, pre-planned): `satellite-replay-consumer.test.ts`, `context-acceptance-consumer-lock.test.ts`, `recording-driver-inputs.test.ts`, `run-satellite-cadence-capture.test.ts`, new `backlink-capture-seeds.test.ts`, new `landing-inputs/` fixture tree — the plan's criterion proofs, committed before product code.
- `06661129a8` (U1): new `.claude/workflow/scripts/lib/consumer-exclusions.ts` (`CONSUMER_EXCLUDED_DIRS`/`RELS`/`GLOBS` + `CONSUMER_ARCHIVE_PATHSPECS`, one definition); `satellite-replay-consumer.ts` applies the pathspecs and refuses a non-empty `consumer/` destination naming the path; `context-acceptance-consumer.ts` applies the same pathspecs in place of `':!issues'`.
- `6a447c33e6` (U2): `capture-audit.ts` — `seedTechPack` exported, runs the driver-side `build-slice-technical-pack.ts` under `ROOT` (the consumer's fixture tree is excluded), `import.meta.main` guard on `main()`.
- `a4fb4834cf` (U3): `capture.ts` — `seedFamilyConsumer`/`seedStage6Consumer` stage the family tree and stage-2 composition from the driver checkout into the consumer's `FAMILY_REL`/`REC_REL` paths; stage-10's planted test-file `rmSync` lines removed.
- `9f102c5744` (U4): 17 files — every per-driver strip list (`REPLAY_TEST_RELS`, `LOCAL_TEST_RELS`, `SPINE_TEST_RELS`, `STRIP_RELS` ×7, `TRIAL_MACHINERY`, `CAPTURE_MACHINERY`) and its loop deleted; `LANDING_FIXTURE_SOURCE` repointed to the committed `landing-inputs/` tree.
- `ab7f92f6d7` (A test correction): `run-satellite-cadence-capture.test.ts` — repo-membership assertion via `git cat-file -e HEAD:<rel>` instead of working-tree `existsSync`; sparse leaf worktrees do not check out `issues/` so the working-tree check was a wrong expectation. `Test-Change` trailer on the commit.
- `754dae3a26` (U5): `learnings/LESSONS.md` line 187 removed; history file appended `Applied 2026-11-18 by .claude/workflow/scripts/lib/consumer-exclusions.ts: consumer builders exclude judges for every caller`.

## Commands run and results

| Command | Commit | Result | Kept log |
|---|---|---|---|
| `bun test --isolate ./.claude/hooks/tests/satellite-replay-consumer.test.ts` | `754dae3a26` | 13 pass, 0 fail | `implementation/check-replay-consumer-tests-1795001813769-3505152.log` |
| `bun test --isolate ./.claude/hooks/tests/context-acceptance-consumer-lock.test.ts` | `754dae3a26` | 10 pass, 0 fail | `implementation/check-acceptance-consumer-tests-1795001821838-3507874.log` |
| `bun test --isolate ./.claude/hooks/tests/backlink-capture-seeds.test.ts` | `754dae3a26` | 1 pass, 0 fail | `implementation/check-backlink-seeds-1795001822054-3511537.log` |
| `bun test --isolate ./.claude/hooks/tests/recording-driver-inputs.test.ts` | `754dae3a26` | 4 pass, 0 fail | `implementation/check-driver-inputs-1795001825000-3513392.log` |
| `bun test --isolate ./.claude/workflow/scripts/run-satellite-cadence-capture.test.ts` | `754dae3a26` | 12 pass, 0 fail | `implementation/check-cadence-test-1795001825488-3513555.log` |
| `grep -rn "issues/chart" .claude/` | `754dae3a26` | only comments/README/transcript/kit-data hits remain; no `.ts` executable input path (`capture-shared.ts` clean) | `implementation/check-chart-grep-1795001829283-3517674.log` |
| `! grep -n capture-child-reads-replay-test learnings/LESSONS.md` | `754dae3a26` | no match; history file carries the `Applied` record | u5 worker log (see below) |
| `akrogon verify` | `754dae3a26` | **green** — full `checks.cheap` (`framework:verify:cheap`) on a fresh checkout | verify receipt `754dae3a26` |

Worker-kept logs cited in their returns: `check-u2-backlink-seeds-1795001411441-3316816.log`, `check-u3-driver-inputs-1795001445440-3338044.log`, `check-u4-cadence-test-1795001602238-3365118.log`, `check-u4-chart-grep-1795001605128-3365512.log`, `check-u4-typecheck-1795001609109-3365642.log`, u5 `check-u5-lesson-grep`.

## Criterion results

1. Excluded classes absent, kept paths present — proven by the new builder cases in both consumer test files (green above); `bunfig.toml` + preload kept; deliberate break covered by the list being the archive's only exclusion input.
2. `createReplayConsumer` refuses a non-empty destination naming the path, stale bytes untouched; `createAcceptanceConsumer` rebuild deletes a planted stale excluded file — proven by the new cases above; the existing lock/crash-recovery tests still pass.
3. Couplings: `offlineLedgerInitSpawn` preload resolves in a built filtered consumer; `seedFixtureNetwork` proven by the existing seed test (reads driver-side `FRAMEWORK_ROOT`, unaffected); `seedTechPack` materializes a real pack in a `.claude`-less scratch consumer; stage-2/6/10 seeds land under `FAMILY_REL`/`REC_REL`. All green, all offline, no paid call.
4. No per-driver strip list remains; `run-satellite-cadence-capture.test.ts` reads `CONSUMER_EXCLUDED_*` and asserts repo membership — green. The reviewing seat reads the diff.
5. `capture-shared.ts` names no `issues/chart/` path; remaining `.claude/` hits are comments, READMEs, kit data and transcripts — none an input path.
6. `LESSONS.md` line removed; `Applied` record appended to the history file.

## Worker returns (folded)

- U1 `5a511006b` → `06661129a8`: exclusions module + both builders; 13/13 + 10/10 green.
- U2 `c0fd590619` → `6a447c33e6`: seedTechPack driver-side; 1/1 green.
- U3 `fcb031d13a` → `a4fb4834cf`: stage-2/6 seed helpers; 4/4 green.
- U4 `ec9bbe1f5d` → `9f102c5744`: 17-file strip deletion + landing repoint; 12/12 green, typecheck green, grep clean. U4 reported a sparse-worktree failure of my own committed test (`excluded dir missing in repo: issues`) — root cause was my wrong working-tree expectation, corrected in `ab7f92f6d7`.
- U5 `db550d9dd8` → `754dae3a26`: lesson retired; grep clean.

## Refresh record

Initial base `9797fd04e6`; after the last unit landed: fetch + rebase onto `origin/main` moved the base to `35456f79a5`, replayed all 7 leaf commits cleanly; all proofs rerun on `754dae3a26`.

## Known limitations and unverified criteria

- Live capture runs (replay drivers against real consumers) were not executed — the plan proves the couplings offline by design; no paid call was made, per the brief and the exclusion on recapture.
- Committed recordings that already contain judge reads are not recaptured (design decision 8).
- `run-satellite-update-replay.ts`'s default `--evidence-dir` under `.temp/<HEAD>` now hits the replay refusal on a same-revision fresh rerun — intended behavior (no stale judge on retry); resume goes through `--from-stage`.
- No unverified criteria.

## Test corrections

- `ab7f92f6d7`: `run-satellite-cadence-capture.test.ts` — `fs.existsSync` working-tree check replaced by `git cat-file -e HEAD:<rel>`; sparse leaf worktrees do not check out `issues/`, so the working tree under-reports repo membership. `Test-Change` trailer on the commit. No other test changed after the planning commit.
- `<final commit>` trailer-only commit: `Test-Change:` citations for the 17 test-matched driver and fixture-script paths the strip-list removal and seed changes touch; each names the design line and reason.

Head at phase move: the trailer commit on top of `754dae3a26`.

## check.fix — 2026-11-18

Fix `F1` (review-B.md): criterion 1's kept set was proven only for `createReplayConsumer`; the acceptance exclusion case asserted excluded paths only and missed the backlink-portfolio recordings marker. Repaired by A under the missing-case exception on the existing `fixture()` helper — `267c9d391d`: the case now commits and asserts the hooks harness, plain hooks/tests script, production-read technical-seo fixture, satellite init preload and a valid bunfig/preload pair survive the build, and the backlink recordings tree joins the excluded markers. `Test-Change` trailer cites the review.

- Deliberate break: `.claude/hooks/tests/harness` added to `CONSUMER_EXCLUDED_DIRS` → `kept input missing: .claude/hooks/tests/harness/helper.ts` — `implementation/check-f1-break-1795002355175-3738614.log` (exit 1); reverted.
- Green run on the committed head: `check f1-acceptance-green: 0` — `implementation/check-f1-acceptance-green-1795002362038-3740289.log` (10/10).
- `akrogon verify` green on `267c9d391d` (prior reviewed base `35456f79a5`, prior reviewed head `808cc87182`; handed-off base unchanged `35456f79a5`, handed-off head `267c9d391d`; no rebase movement).

## check.fix round 2 — 2026-11-18

Fix `F2` (review-B.md): the F1 fixture wrote the pathname marker into `helper.ts`, so the synthetic consumer's configured preload was invalid TypeScript (`Unexpected .`). Repaired by `ba3eeb2ef5`: the fixture writes `export {};` into the selected preload and the case now runs a real `bun test --isolate` inside the built consumer, exercising the preserved bunfig+preload pair with the real `process.execPath` binary (not the fixture's PATH shim).

- Red on the rejected head's fixture bytes: `check f2-preload-red: 1` — `implementation/check-f2-preload-red-1795002621984-4036465.log` (`Unexpected .` at the preload's first byte).
- Green after: `check f2-acceptance-green: 0` — `implementation/check-f2-acceptance-green-1795002634090-4045016.log` (10/10).
- `akrogon verify` green on `ba3eeb2ef5` (prior reviewed base `35456f79a5`, prior reviewed head `267c9d391d`; handed-off base `35456f79a5`, handed-off head `ba3eeb2ef5`; no rebase movement).

## check.fix round 3 — 2026-11-18 (merge wake=red, attempt `07441b6b-870e-4604-91a9-ef73915f5f33`)

Rejected run: `48048f05-cf12-438c-851c-b7cfc8ac31af` (`bun run framework:verify`, exit 1) on rebased head `9079bbe702` — kept log `implementation/check-verify-1795011172544-3639253.log`. Prior reviewed base `35456f79a5`, prior reviewed head `ba3eeb2ef5`; rejected base `797448e0d4` (command-applied rebase), rejected head `9079bbe702`. Three leaf-caused failures, repaired:

- `F3` — `2bef58356c`: `buildResearchOutputs`/`buildOwnershipWhenAbsent` resolved `RECORDED_00_REL` under `consumer.root`; the archive exclusion drops the fixture-network tree, so `--print-plan` exited ENOENT. Both now read the recorded inputs from the driver checkout (`ROOT`), exclusions intact. Green: `check f3-print-plan: 0` — `implementation/check-f3-print-plan-1795011437790-4091336.log` (8/8).
- `F4` — `43f9aaa7e4` (test fixtures): `run-with-root-state-guard` copies `consumer-exclusions.ts` beside both copied consumer modules; `extract-worker-reads-proof` adds it to the copied source list. Green: `check f4-copied-modules: 0` — `implementation/check-f4-copied-modules-1795011448463-4099751.log` (51/51).
- `F5` — `43f9aaa7e4` (same commit): `recording-driver-cleanup`'s generated stage-2 runner now extracts `seedFamilyConsumer`, and `driverFunction` matches exported functions (the leaf's new helper is exported for `recording-driver-inputs.test.ts`). Green: `check f5-composition-harness: 0` — `implementation/check-f5-composition-harness-1795011458026-4105189.log` (13/13).

Rebase: none needed (already on current main). `akrogon verify` green on `43f9aaa7e4` (handed-off base `797448e0d4`, handed-off head `43f9aaa7e4`).

### F6 record (rejected-head reproduction)

Focused reproducing commands and their results:

- F3 — `akrogon run-check --name f3-print-plan-rejected -- bun test --isolate ./.claude/hooks/tests/satellite-live-replay-cases.test.ts`, run at rejected head `9079bbe70266a3d87a831bf2cdcf1c1fe392c179` on base `797448e0d4da27fa4d9833c942fe1d7f265a4d12` in a detached worktree: **red**, exit 1 — `ENOENT … consumer/.claude/workspaces/seo/satellite-network/test/fixture-network/00-network/operator-ranking.json`, `print-plan builds the recorded research inputs before planning` fails — `implementation/check-f3-print-plan-rejected-1795011736164-131455.log`. Same command on repaired head `43f9aaa7e4`: green — `implementation/check-f3-print-plan-1795011437790-4091336.log`.
- F4 — `akrogon run-check --name f4-copied-modules -- bun test --isolate ./.claude/hooks/tests/run-with-root-state-guard.test.ts ./.claude/hooks/tests/extract-worker-reads-proof.test.ts`: green on `43f9aaa7e4` — `implementation/check-f4-copied-modules-1795011448463-4099751.log` (51/51).
- F5 — `akrogon run-check --name f5-composition-harness -- bun test --isolate ./.claude/hooks/tests/recording-driver-cleanup.test.ts`: green on `43f9aaa7e4` — `implementation/check-f5-composition-harness-1795011458026-4105189.log` (13/13).

## Grant count lines

No grants in `readiness.yaml`; no paid or live operations ran — all proofs are offline `bun test` invocations plus greps.
