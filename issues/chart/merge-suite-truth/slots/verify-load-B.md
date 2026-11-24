# Fork notes: merge-suite-truth / verify-load, slot B

All evidence read 2026-11-23 on HEAD `cd021adb3d`. Tier `practitioner` means a record, log or source in this repo or akrogon (`~/.akrogon/releases/ddff2ddccc/src`).

Two corrections to my own map come first, because they change the picks.

- K1. Red logs are mostly kept. Of 97 red merge verify logs since 11-21, 72 sit in the closed issue's `evidence.tar.zst`, 5 are on disk and 20 are gone. My map said 92 were gone.
- K2. I read the 77 kept logs. Two tests cause most timeouts, and one has no seed (Q1, Q6).

## Q1. History-free property without the nested rerun

**Pick O1: remove the input, prove once in the leaf report.** Three deletions in one leaf.

1. Delete the test `test:satellite-content exits 0` in `verify-history-free.test.ts`.
2. Delete the two tests that still read git history inside the suite: `chrome-label-context.test.ts` ("contexts without chrome-copy writers carry only the display-rule delta over the base build") and `writer-contract-context.test.ts` ("routes and a prose-less batch are byte-for-byte the base build"). Both run `git show ${AKROGON_BASE ?? 'HEAD'}:context-build.ts`. They are leaf base-versus-head proofs kept as permanent tests, the class the #690 leaf deleted.
3. The schema gate test keeps its assertions on a scratch repo that holds only a `git init`, one site commit and the marker file. The gate reads the marker and git refs, not the framework tree, so `materializeFramework` goes.

After that no file in the suite reads a git object, so the cause is absent. Proof, once, in the leaf report: a grep over the suite's paths for `'show'`, `merge-base`, `AKROGON_BASE` and `origin/` lists only `git init` in scratch roots, plus one scratch-consumer run of `bun run test:satellite-content` (the #690 criterion, run once and not kept).

Cost: two base-comparison tests are lost. Outside akrogon they compare HEAD with itself. Under akrogon each leaf that edits `context-build.ts` must add a shim to them. Three leaves already did (comments in `chrome-label-context.test.ts`).

**Rejected.**
- O2, run the direct lane inside one scratch consumer. One 468 MB copy and one `git add -A` of 22135 files stay in every verify. The question removes the copies.
- O3, hide history with git env on the direct lane. `GIT_CEILING_DIRECTORIES` does not hide a `.git` in the working folder, and `GIT_DIR` breaks the four tests that `git init` scratch roots.
- O4, a new pattern in `no-test-respawn.test.ts`. It is a source-text pin for a cause that O1 removes.

**Evidence** (all `practitioner`).
- The nested test is the top timing-out test at merge: red in 20 kept logs, 15 as timeouts. When it passes at merge it takes 119 s minimum, 157 s median, 266 s at p90, against a 300 s limit (126 passes in kept logs). The direct suite takes 28-55 s (commit b6c3d733e1 body).
- "Each of these was one leaf's base-versus-head proof kept as a permanent test": `issues/closed/verify-history-free/verify-history-free/brief.md`.
- Git reads left in the suite: `chrome-label-context.test.ts:144-145`, `writer-contract-context.test.ts:282-283`.
- Gate skip reads only the marker: `schema-producer-gate.ts:196`.
- Grep in the leaf report as proof has precedent: `issues/closed/verify-load/client-skill-verify/brief.md`, done-criterion 1.

**Pitfalls.**
- P1. A later leaf adds a new history read. Removed by signpost 5a at review, not by a test. Consumers hit it first, as #690 did. That risk is accepted.
- P2. One of the two deleted tests holds an assertion nothing else covers. Charting probe: read both test bodies against their owning leaf briefs (a254f7d2e5) before the leaf is cut.
- P3. The gate needs a framework file in the scratch root. Charting probe: run the gate from the checkout with a marker-only repo as `cwd`.

## Q2. Lane limit on the merge path

**Pick O1: set it in the merge command, in `issues/config.yaml`.** `merge_checks: verify: env TAMDOMA_VERIFY_JOBS=<N> bun run framework:verify`. One line, on the merge path only, visible in git, no change for consumers or leaf `cheap` runs. It lands as its own leaf after Q1, only if the measure below still shows load reds.

**Value: not derivable from the record. First value 6, decided by the leaf's measure.** With the limit unset the runner builds no lane plan (`run-verify-stages.ts:240`), so no log holds per-lane times. 6 is half of core's 13 lanes (`model-knowledge`, weak).

**Measure, before and after, from records that already exist.**
- M1. Red merge verifies whose tree later goes green unchanged. 17 of 97 since 11-21. Since 18669087e4: 1 red in 3 merge verifies, cause unknown because that log is gone.
- M2. Timeout share per red log. In 77 kept logs: 18 all-timeout, 26 mixed, 26 with none.
- M3. `pressure.cpu` per attempt in `merge-attempts.jsonl`, divided by attempt length.
- M4. Green wall time. Median 591 s on 11-23.
- Before: the next merge verifies on HEAD after Q1 lands. Three runs since the revert are too few. After: the same four numbers with the limit set. The done-criterion is M1 and M2, not wall time.

**Rejected.**
- O2, `pass_env` plus an operator export. The value then lives in whichever shell starts akrogon. `constructedEnv` copies it only when set there (`run-check.ts:78`).
- O3, a default inside `run-verify-stages.ts`. It changes consumers. The lane-limit brief fixed "Unset, every lane starts at once, as today".
- O4, regroup lanes in `package.json` again, as 01569d27e7 did (19 to 13). It is hand tuning with no measure.

**Evidence** (`practitioner`).
- Akrogon runs a check through `sh -c` forms: `run-check.ts:227`.
- A land run holds its repo for the whole attempt, so same-repo leaf checks do not run beside it: comment above `withAdmission`, `admission.ts`. 171 of 184 merge verifies since 11-21 ran with no other merge verify.
- Host load with no merge running: `/proc/loadavg` 20-40 on 32 cores.

**Pitfalls.**
- P4. The limit caps lanes, not the heaviest lane. `hooks:selftest` runs `--parallel=8` inside one lane and holds both top timing-out tests. Removed by Q1 and Q6, not by the limit. This is why Q1 goes first.
- P5. The cap also applies to the 25 light members of `cheap`. Charting probe: one `env TAMDOMA_VERIFY_JOBS=6 bun run framework:verify:cheap` wall time against unset.
- P6. `env VAR=N` breaks an akrogon command parser. Charting probe: read `run-check.ts` around line 227.

**Extra question.** Q2x: is the load from outside the verify (agent sessions) or from its own lanes? M3 on an idle host against a busy host answers it. If it is outside, the limit will not move M1.

## Q3. Where #851 lands

**Pick O1: both `capture-audit.ts` call sites.** `seedTechPack` (`:196`) and the `promote-deliverable.ts` spawn (`:313`) use `process.execPath` in place of `"bun"`. These are the only two callers of `scriptEnv` outside its own test. Cost: two lines. Proof: the existing `backlink-capture-seeds.test.ts`, run once with bun absent from the default path, in the leaf report. No new test.

**Rejected.**
- O2, the one reported site. `:313` has the same fault and fails next.
- O3, every bare `bun` spawn in tests (about 200 files). Those inherit `PATH`. Only a spawn under an env built from `env: {}` fails.
- O4, change `scriptEnv`. It returns an env and cannot name the binary. Adding `PATH` there would defeat the test's empty env.
- O5, a `build.error` branch in `fail()`. With `process.execPath` the ENOENT cannot occur, so the branch guards a removed failure.

**Evidence.** `practitioner`: INTAKE `## Source: Tamdoma/tamdoma-framework#851` (trace at `capture-audit.ts:205:59`), `satellite-replay-consumer.ts:42-44`, grep of `scriptEnv(` (5 hits, 2 live). `createReplayConsumer` also spawns `bun` by name at `:220` and did not fail in the report, because the trace got past it.

**Pitfalls.** P7. `:220` fails on another consumer layout. Charting probe: run the test with an empty `PATH` and an absolute bun, read which spawn fails first.

## Q4. #850 after measuring

**Pick O1: no change now.** Measured on HEAD: `chain-evidence.test.ts` runs 6 tests in 4.53 s at load 20 on 32 cores. Every chain red in the kept logs (9 runs) fell on 11-22 between 01:26 and 19:48, before the temp folder moved to RAM. None on 11-21, none since.

**If it recurs on HEAD, the change is a removal.** The reds come from `chain-recorded-audit.test.ts`, not the file #850 names. Its `chainTest` wrapper (`chain-test.ts`) respawns `bun test --isolate <file> -t <name>` under `timeout --signal=KILL 15s`. The limit then covers a second bun start and the static Playwright import, and the kill leaves "exit null" with no cause. Removal: the wrapper and `chain-timeout.test.ts`, which tests a test's limit.

**Rejected.** O2, raise the limit (signpost 5a, reverted once in 18669087e4). O3, lazy imports in `capture-chain-evidence.ts`: it changes a product script to fit a test clock.

**Evidence** (`practitioner`): my run above, kept logs (each failure at 16.0 s, "CHAIN_TEST_FAILED ... exit null"), `chain-test.ts` `chainTest`.

**Pitfalls.** P8. The wrapper exists so a hung chain cannot stall the suite. Charting probe before any removal: read the leaf that added it.

## Q5. Akrogon gaps

**Pick: file one seed, drop two. No leaf here depends on any.**

- G1, file: red merge logs are lost when a leaf closes under an issue that is still open. 20 of 97, in three issues (`review-by-template` 9, `checkpoint-approval-by-agent` 6, `handoff-inputs-checked` 5), including the only red since the revert. Closed issues keep theirs in `evidence.tar.zst`.
- G2, drop: `tested_top` on red rows. `verify-runs.jsonl` already holds `sha` and `tree` per run. A second copy breaks signpost 1a. The field is set only after a green verify (`phase.ts:761`).
- G3, drop: admission by host load. The operator removed it on 2026-10-14 (comment above `withAdmission`: "the memory reading, the 48 GiB limit, per-run reservations and the 30 s start spacing were dropped by the operator"). I withdraw my rebuttal R4. Reopening it is an operator decision, not a seed.

**Evidence.** `operator` for G3 (decision recorded in source), `practitioner` for G1 and G2.

**Pitfall.** P9. M1 and M2 in Q2 need red logs. G1 hides them only for leaves under open issues, so the measure reads logs before the leaf closes.

## Q6. A question the fork does not ask

`capture-review.test.ts`, "satellite record keeps the prior fixture when the verifier exits nonzero", timed out in 19 kept red logs. It is the second most frequent failure and no seed names it. It passes at merge in 104 s median, 184 s at p90, against a 300 s limit. It builds a replay consumer: `git archive`, `tar`, then `bun install --frozen-lockfile` (`satellite-replay-consumer.ts:200-220`). 18 test files build one. It belongs in this chart as a charting probe: which of the 18 need a real install, and which can share one.

## Smallest change set, in order

1. Leaf A: the Q1 deletions plus the Q3 two-line fix. Signpost 5a already decides it, so it needs no measure.
2. Measure M1-M4 on HEAD after leaf A.
3. Leaf B, only if M1 and M2 still show load reds: the Q2 config line, and the Q6 probe result.
4. #850: no leaf. One akrogon seed (G1).
