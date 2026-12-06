# The full framework:verify at merge

## Question

1. Is the full `framework:verify` at merge necessary for the framework, and what does it catch that `framework:verify:cheap` plus the tests of the changed areas would not? Options from the watch: (O1) merge runs cheap plus the changed areas' tests, the full suite nightly or every N merges; (O2) one full run per batch of ready leaves, framework config and scripts only; (O3) cheap only at merge, full suite on a schedule; (O4) keep it, relying on test-trim, verify-lane-split and verify-collapse.
2. If a full run stays, how does it run once per batch of merges without changing akrogon (framework `issues/config.yaml` and scripts only)?
3. CPU cap during verify: the 20:09 UTC land run hit load 65 on 32 cores. Framework-side cap (`--max-concurrency`, `--parallel=N`, `TAMDOMA_VERIFY_JOBS` in `.claude/hooks/scripts/run-verify-stages.ts`) or none.

### Carries

Operator intent, relayed by the watch t1xw on 2026-12-05 at the operator's request: "The operator would rather not run `framework:verify` at all, if possible. ... If it is necessary, find how to run it only once per batch of merges **without changing akrogon at all**." Source: /home/ivan/.akrogon/watch/framework/verify-gate-relay.md (copied in INTAKE.md). Earlier operator answer this conflicts with: akrogon-review 2a, 2026-12-05 ("2a": full verify at merge stays; one shadow selector trial after the lane split). Destination line "Full verify at merge stays". cut-rule 2026-12-05 4a; flaky.md Taken; wiring.md Taken; the test-trim leaves handed off 2026-12-05 (verify-lane-split, verify-collapse rewire the verify commands).

## Findings

- Haiku fact check, 2026-12-05 (spot-checks pending by A): since 2026-11-01, 1,029 merge verify runs (verify-runs.jsonl scope merge; timings.jsonl shows 1,082, not reconciled), 463 red. After a red run: 95 next run green on the same leaf sha (flake upper bound), 139 green on a new sha (a fix), 88 red same sha, 120 red new sha, 21 no later run. 200 red merges had a green leaf `cheap` at the same sha. Failure logs survive for 5 of 463 red runs, so failing tests and cross-area breaks cannot be counted. Merge verify median 559 s, p90 771 s; leaf cheap median 22 s, p90 38 s.
- Akrogon: one `verify` per land attempt on the candidate (`src/land.ts` `landAttempt`); a batch has one holder (`src/next.ts` merge turn, `src/batch.ts` `buildStack`); no batch-size, per-batch verify or schedule setting in `src/config.ts`; `merge_covers` drops named `checks` from merge scope. `issues/merge-attempts.jsonl` has a `members` array (1 to 18 in about 78 records) with no writer found: unexplained.
- CPU: `akrogon.slice` CPUWeight=20, `akrogon-land.slice` CPUWeight=1000, no CPUQuota anywhere; framework scripts pass no `--max-concurrency`; `bun run --parallel` in cheap and core is unbounded; `TAMDOMA_VERIFY_JOBS` caps lanes in `run-verify-stages.ts` and is unset.

- Consultant notes and rebuttals: slots/merge-gate-merged.md with `## After rebuttals` (B, C, D, 2026-12-05). The fork Findings counts above are superseded there: about 985 completed head runs, 433 red; failure names are stored on most red runs; release publishes on every push to main with no tests.

## Taken

- Taken 2026-12-05 (operator, after "go" to 1d and the final check in slots/merge-gate-final-shape.md): "q1 o2 | q2 - drop the plan, go with the plan that's coming from the akrogon charting agent." Q1 O2: releases keep publishing on every push to main (wiring 3a stands). Q2: 1d is dropped; the full `framework:verify` stays at every merge, made cheaper by the akrogon door's charts verify-fixture-builds (V2, one build per test site per run) and verify-input-cache (V3, skip a lane whose declared inputs are unchanged since a green run; merge-run-shape answer (b)). Q3: the CPU cap is the akrogon door's V1 machine setting (`CPUQuota=1600%` on akrogon-land.slice); no framework process-cap leaf from this fork (a lane cap adds about 200 s unless the longest lane starts first, t57w). No leaves from this fork. akrogon-review 2a and the destination line "Full verify at merge stays" hold. Cleanup 2026-12-05 (operator: "scrap your plan and clean it up"): the akrogon-review 2a shadow selector trial pending step is removed; V3's shadow trial (log what it would skip, skip nothing) replaces it.
- Correction 2026-12-06 (operator, in the door: "c-akrogon did, I did it with the agent"): the V1 CPU cap (`CPUQuota=1600%` on akrogon-land.slice) was removed at 07:36Z by the operator with the akrogon door. Q3 now reads: no CPU cap. `verify-area-lanes` criterion 3 still runs in akrogon-land.slice and records the quota value it finds, which is now none.
