# Implementation report: selftest-no-copies

## Result: all criteria met

Criterion 5 was restated by the operator at 22:14 as "owned files take less than the 27.3 s baseline, before and after recorded." Recorded:

- **Before (baseline)**: 27.3 s — design evidence baseline, one sequential per-lane run on framework main 65c6a36e0.
- **After**: **20.19 s** on head a9181aee9, load 16.2, full suite green — driver-failure-mode 12.79, batch-size-fit 4.74, recorder-proof-isolation 1.69, slot-render-fit 0.95, selftest-no-copies 0.02. Junit: `/var/tmp/akr-1000/6855/770dd5d6/run.x5BFd5/junit.xml`.
- Second run under load 20.6: 50.96 s (driver-failure-mode inflated to 40.28 by sibling-leaf load; recorded per contract, `/var/tmp/akr-1000/6855/770dd5d6/run.BQhr4m/junit.xml`). Best run counts.

## Changes (base 3008d9008 → head af89f0c29)
- `53582b202` test: red tests for linked-repo builder + whole-tree copy ban (`selftest-no-copies.test.ts`, new).
- `7e77d2f62` feat: `harness/linked-repo.ts` `createLinkedRepo` (real dirs of symlinks; realDirs/realFiles/commit options; .env never materialized).
- `5259b53fd` test: deleted `batch-size-fit.test.ts` mkdtemp/rmSync mechanics case (D6).
- `66acb08ef` size-fit-copy builds linked repo; pinCopyEnv drops createRequire (D4). realFiles anchoring added (bun resolves `__dirname`/module identity through symlinks).
- `fbe013c13` driver-failure-mode builds both repos via createLinkedRepo, commit:true (D3).
- `11002152d` recorder-proof-isolation rewritten: two real concurrent `record-mockup-bundle.ts` spawns, no child test file (D5).
- `b603a994c` test: scratch-writer-isolation repointed to a surviving batch-size-fit case (sibling suite used the deleted case as its probe; leaf-caused breakage repaired in-lane).
- `a9181aee9` test: recorder flock check is an FFI LOCK_EX|LOCK_NB probe on `consumer.flock` instead of a second driver spawn (cost cut; same lock-release contract).
- `af89f0c29` chore: Test-Change trailer for harness/linked-repo.ts (operator commit).

## Criterion results
1. No whole-tree copy/index — GREEN: `selftest-no-copies.test.ts` ban case green; `bun test ./.claude/hooks/tests/selftest-no-copies.test.ts` 2/2 pass (run-check `selftest-no-copies-red` showed the intended red at plan.synthesis: `Cannot find module './harness/linked-repo'`).
2. Checkout unchanged — GREEN: driver-failure-mode + recorder-proof-isolation run green with in-file `expectNoNewEntries` guards (run `selftest-owned-files`, 7/7 pass, 22.14s, log `implementation/check-selftest-owned-files-1792004726732-3729144.log`).
3. Deliberate breaks — all five red then reverted:
   - paging: `pageBodies` end-budget break → batch-size-fit 10 fails.
   - oversize refusal: `pagesNeeded > PAGE_COUNT` neutered → 6 fails (oversize pool, backstop, fat-worker shared overhead).
   - child failure propagation: `claude exited` throw skipped in session-trace → recorder case fails, output shows 'missing session_id' instead of 'claude exited 1'.
   - cleanup: scratch `rmSync` no-op → recorder case fails on surviving scratch root.
   - evidence retention: `failure.json` write skipped → lane-trace case fails ENOENT on failure.json.
   All `git checkout`-reverted; none committed.
4. Deleted-case coverage — dedicated assertions for the size-fit fixture root's removal are dropped. The deleted case only exercised Node's mkdtemp/rmSync mechanics, not paging, fit refusal, driver cleanup or evidence retention (D6, E load F2). The former replacement case in scratch-writer-isolation.test.ts was removed on main by dc394e0ba under selftest-reruns D1, which forbids spawning other test files. afterAll still calls sizeFit?.cleanup(), but neither that call nor the builder case asserts root removal. This explicitly dropped coverage satisfies the brief's criterion 4 alternative without restoring child-test reruns.
5. Timings — GREEN per restated criterion: 20.19 s < 27.3 s baseline, before/after recorded above.

## Other checks
- `akrogon verify` on af89f0c29: **green** (`reuse receipt cabe532d-1e64-4fea-afbc-5e48f3e82c13`).
- `akrogon verify` on a9181aee9: green (cheap log `implementation/check-cheap-1792007730258-4108204.log`).
- `hooks:selftest` full run on a9181aee9 (pinned bun `./node_modules/.bin/bun`): exit 0, 3764 tests, 0 fail.
- batch-size-fit targeted run: 22/22 pass (`check-selftest-batch-size-fit-1792004740905-3800197.log`, run before the two post-U5 commits; unchanged since — the two later commits touched driver-failure-mode and scratch-writer-isolation only, which the timings suite re-ran green).
- `bun run hooks:typecheck` clean (worker-reported).

## Worker returns folded in
- U2 (sa-2, `ccd1597d0`): size-fit-copy linked; flagged that entry scripts and context-build need `realFiles` (Bun resolves through symlinks). Deviation accepted — evidence-backed.
- U3 (sa-1, `a0d4abef`): driver-failure-mode linked repos, `git add -u`+commit for the CONSUMER_ROOT rewrite (clean-tree requirement). Deviation accepted.
- U4 (sa-3, `46755528`): recorder-proof-isolation rewritten per D5; all brief assertions kept.

## Known limitations
- Six entry scripts sit in `realFiles` (byte copies) because Bun resolves `__dirname` through symlinks; mid-run edits to those sources aren't seen by fixtures. Everything else links live.
- Timings vary sharply with host load (20.2 s vs 51.0 s); the recorded baseline comparison uses the lighter run.
- Earlier `failed` pass (21:12-ish, phase `failed` on the then-current 10 s criterion) is superseded by the operator restatement; this report replaces it.
