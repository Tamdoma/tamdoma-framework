# verify-load merged notes (A, B, C), 2026-11-23, HEAD cd021adb3d

Sources: slots/verify-load-A.md, -B.md, -C.md, written blind. Tags name the slots whose own notes hold the line.

## Q1. History-free proof without the nested rerun (#849)

- O1 Delete the nested test `test:satellite-content exits 0` (B,C). Run the gate test on a scratch repo with one site commit and the marker, no `materializeFramework` copy (B,C). Delete the two tests that still read git history in the suite: `chrome-label-context.test.ts:144-145` and `writer-contract-context.test.ts:282-283`, both `git show ${AKROGON_BASE ?? 'HEAD'}:context-build.ts`, leaf base-versus-head proofs kept as permanent tests (B). Proof once in the leaf report: a grep of the suite's paths for history reads, and one scratch-consumer run of the suite, not kept (B). Cost: two base-comparison tests lost.
- O2 Keep the nested consumer-shaped run and delete the direct rest-b run (A). Cost: the nested run is the top timing-out test at merge, 20 kept red logs, 15 timeouts, 157 s median and 266 s p90 against 300 s, while the direct suite takes 28-55 s (B, b6c3d733e1 body). This evidence defeats O2.
- O3 Direct run with `GIT_DIR=/dev/null` or `GIT_CEILING_DIRECTORIES` (C). `GIT_CEILING_DIRECTORIES` does not hide a `.git` in the working folder, and `GIT_DIR` breaks the four tests that `git init` scratch roots (A,B).
- O4 Extend `no-test-respawn.test.ts` `TEST_DIRS` to `.claude/hooks/tests` (C). A source-text pin for a cause O1 removes (B).
- Differ: C says the suite has 0 git calls left. B cites two, confirmed by A at the lines above.
- Pitfalls: a deleted test holds an assertion nothing else covers. Charting probe: read both bodies against their owning leaf briefs (B). The gate needs a framework file in the scratch root. Charting probe: run the gate with a marker-only repo as cwd (B). A later leaf adds a history read. Signpost 5a at review, accepted risk (B).

## Q2. Lane limit on the merge path

- Fact (A,B,C): `TAMDOMA_VERIFY_JOBS` never reaches the merge verify. akrogon forwards `passForwarded`, repo `env` and `pass_env` only (`verify.ts:907-926`, `issues/config.yaml:7`). Unset, core runs 13 lanes with `bun run --parallel` (`run-verify-stages.ts:240`, package.json:193).
- O1 Set it in `issues/config.yaml` `merge_checks.verify` as `env TAMDOMA_VERIFY_JOBS=<N> bun run framework:verify`, as its own leaf after Q1, only if a measure still shows load reds. First N is 6, weak basis (B). C picks the same line after benchmarking unset, 6 and 4, plus `pass_env` as override and `process.execPath` at `run-verify-stages.ts:77`.
- O2 Delete the unwired limit machinery as behavior-neutral removal (A). Cost: rebuilt if the verify's own lanes prove to be the load.
- O3 No lane change in this chart. Record it Off route with the measure that would reopen it (A's fallback).
- Evidence: host load is 20-40 on 32 cores with no merge running, and 171 of 184 merge verifies since 11-21 ran with no other merge verify, so most pressure comes from outside the verify (B). Admission by host load was removed by the operator on 2026-10-14 (akrogon `admission.ts:338-340`) (B, confirmed by A).
- Differ: B and C want the cap connected. A doubts a cap moves reds caused by outside load (B's own Q2x asks the same).
- Pitfalls: the cap does not cap `hooks:selftest`'s `--parallel=8` inside one lane (B,C). A first N has no measured basis (A,B). A conditional leaf is not a handoff-ready contract (A).

## Q3. Where #851 lands

- O1 `process.execPath` at the two `capture-audit.ts` spawns that use `scriptEnv(consumer)`, `:196` (`seedTechPack`) and `:313` (`promote-deliverable.ts`) (A,B,C). The spawn at `:594` inherits the parent env and is not in the class (A checked). Proof: the existing `backlink-capture-seeds.test.ts`, run once with bun absent from PATH, in the leaf report (B,C).
- O2 A shared `spawnConsumerBun` helper in `satellite-replay-consumer.ts`, routing other stripped-env callers, plus `run-verify-stages.ts:77` and `verify-history-free.test.ts:33` (C). B: `scriptEnv` has 2 live callers, so a helper serves two lines.
- O3 Report `build.error` in `fail()` (A, C's map). B: with `process.execPath` the ENOENT cannot occur, so the branch guards a removed failure.
- Pitfall: `createReplayConsumer` spawns `bun` by name at `:220`. Charting probe: run the test with an empty PATH and an absolute bun, see which spawn fails first (B).

## Q4. #850 after measuring

- O1 No change now (A,B). `chain-evidence.test.ts` passes on HEAD in 4.5-4.7 s (A,B,C). Every chain red in kept logs fell on 11-22, before the temp folder moved to RAM, and came from `chain-recorded-audit.test.ts`'s `chainTest` respawn wrapper, not the file #850 names (B).
- O2 Lazy-import Playwright and fontkitten in `capture-chain-evidence.ts:28-29`, 529 ms per child start (C). B: it changes a product script to fit a test clock.

## Q5. akrogon gaps

- G1 red logs lost when a leaf closes under a still-open issue: file (A,B,C). 20 of 97 red logs, including the only red since the revert (B).
- G2 `tested_top` on red rows: file (A,C). Drop (B): `verify-runs.jsonl` already holds `sha` and `tree` per run, so a second copy breaks signpost 1a.
- G3 admission by host load: file (A,C). Drop (B): the operator removed it on 2026-10-14, so reopening it is the operator's call, not a seed.

## Question the fork does not ask

- `capture-review.test.ts` "satellite record keeps the prior fixture when the verifier exits nonzero" timed out in 19 kept red logs, 104 s median and 184 s p90 at merge (B). C counted 23 merge reds and asked the same. It builds a replay consumer with `git archive`, `tar` and `bun install --frozen-lockfile` (`satellite-replay-consumer.ts:200-220`), and 18 test files build one (B). This is the second load source in the same lane.
