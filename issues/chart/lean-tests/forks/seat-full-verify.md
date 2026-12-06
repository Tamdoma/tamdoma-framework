# Seats running a full framework:verify beside lands

## Question

The watch t1xw, 2026-12-06, operator's words: "consult with c-framework and tell it to consult with consultants and tell you what to do." Load reached 157 on 32 cores (79 C) because `verify-area-lanes`' seat ran a full `framework:verify` for criterion 3 timing (through `akrogon run-check -- sh -c 'exec bun run framework:verify'`, plan D5), and a land verify started on top of it. The door stopped that run (verify-area-lanes plan.md note 2026-12-06). Should a seat ever run a full `framework:verify`?

1. Rule.
   - (a) A's reading: no. A seat runs cheap and the named scripts its proof needs, one at a time. Full-suite times come from land verify logs (`issues/merge-attempts.jsonl`, `issues/verify-runs.jsonl`), read by the door after a land. A criterion that asks for a full before/after run is met from the land before and the leaf's own land. This is a lean-tests chart rule, carried into open leaves by door note. akrogon gets a seed to make `run-check` refuse a command that runs the repo's full merge checks under any spelling, because `run-check` already refuses the literal argv (plan D5).
   - (b) Allowed only when no land is running, with the seat waiting on a land lock.
   - (c) Allowed as now.
2. Which open leaves' contracts ask for a full run, and how does each read under the rule?

### Carries

- issues/open/lean-tests/test-trim/verify-area-lanes/plan.md D5 and its 2026-12-06 notes; forks/lanes-timing.md Taken.
- Open leaves under issues/open/lean-tests and issues/open/framework-speed-wins (brief and design criteria that ask for full verify, wall time or before/after timings: for example `verify-area-collapse`, `rejects-swap-*`).
- forks/merge-gate.md (V1 cap removed). Destination: "Full verify at merge stays."

## Findings

- B, C, D (slots/seat-verify-B.md, -C.md, -D.md) pick (a), repo-wide: it must cover framework-speed-wins too. `rejects-swap-landed`'s seat also ran a full verify at 14:43Z (B W1). The watch, not the door, stopped the lanes run (B W2). Land stage times are the `verify-stage` lines in each run's `check-verify-*.log`, found through `issues/verify-runs.jsonl`; `merge-attempts.jsonl` holds no stage time (B W4, C). Before/after from lands holds only when the base and tree match and co-landed changes are named; otherwise the observation is labelled, not credited (D).
- Seed: `run-check` matches three argv forms (akrogon src/run-check.ts:278-286), and two other spellings passed today, so "refuse any spelling" cannot be built as an argv list (B, C, D). B: a seat can set `AKROGON_RUN_SLICE=akrogon-land.slice` (src/scope.ts:18-24, run-check.ts:435), and plan-issue/SKILL.md lacks implement-issue's full-check-set line (SKILL.md:25). C: export the run scope to child processes, then the framework's own suite entry refuses core in a seat, which catches every spelling.
- Q2: four open leaves ask for a full run: `verify-area-lanes` (brief.md:15), `verify-area-collapse` (brief.md:37), `rejects-swap-landed` (brief.md:16, done, record stands), `rejects-swap-rest` (brief.md:16). None of the other open leaves does.

## Taken

- Taken 2026-12-06 by A (semi-autopilot; operator via watch t1xw: "consult with c-framework and tell it to consult with consultants and tell you what to do."), after B, C, D: (a), repo-wide. A seat never runs a full `framework:verify` or `framework:verify:core`, under any spelling. It runs cheap and the smallest named scripts its proof needs, one at a time. A criterion asking for a full run, a core or whole-verify wall time, or a before/after full pair is read as land runs: the before is the latest green land whose tree matches the leaf's base, and the after is the leaf's own land, both from `verify-stage` lines in the `check-verify-*.log` that `issues/verify-runs.jsonl` points to. The door reads them after the land, as a door step, not a gate. A batch land or a base mismatch is labelled as such. Per leaf: `verify-area-lanes` per its plan note; `verify-area-collapse` runs each new root script alone in the seat, and the door checks that every root ran a non-skipped case from its land log; `rejects-swap-landed` keeps its recorded run; `rejects-swap-rest` takes its before/after from lands. Carried by a reads-as line in test-trim/ISSUE.md and framework-speed-wins/ISSUE.md (a planner reads its issue file). akrogon seeds, sent to the akrogon door: S1 `run-check` refuses `AKROGON_RUN_SLICE` from a seat (B); S2 plan-issue carries implement-issue's full-check-set line (B); S3 `run-check` exports its scope (leaf or merge) to the child (C). After S3 lands, a small framework leaf makes `run-verify-stages.ts` refuse core when the scope is leaf (pending step). Rejected: (b) still doubles full runs and needs a lock; (c) caused load 157.
- Correction 2026-12-06 by A (watch t1xw stopped a leaked starvation harness): no seat starts a CPU load generator (busy loops, `stress`, hog processes in a scope) to force contention. A leak ran 6 hogs at about 83% CPU each for 3h26m (watch t1xw, hook-lane-trim-area seat). To force CPU scarcity for a flaky-cause proof, the seat limits the test's own run instead: `systemd-run --user --scope -p CPUQuota=<n>% -- <one test file>` inside `akrogon run-check`, with a `timeout`, so nothing outlives the run. This changes no criterion: C3's "failure shown under the forced cause" is met under a CPU quota on the test itself.
