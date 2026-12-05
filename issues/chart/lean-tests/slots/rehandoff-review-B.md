# Re-handoff review, slot B

Spot-checked: `deploy-trim-3`, `hook-lane-trim-*`. Akrogon read at 6461ba43.

## F1 (check 2, blocking): a leaf with no code change cannot pass

`akrogon` `src/phase.ts` `requireNonEmpty` runs on the move to `check.review` and in `batchGuards`. It throws `Empty leaf branch: no changes against <target>`. The report cannot supply the diff, because `requireNoIssueFiles` refuses any `issues/` path on the branch. A `*-trim-rest` leaf whose lists all say `none` is refused and then blocks `verify-root-collapse` for good. A part whose files are all kept untrimmed hits the same refusal.

Better shape: write each `-rest` leaf in this handoff (cut-rule 4a) and stop it at once with `akrogon stop <slug>`. A door pending step reads the part reports when the last part lands. A non-empty list means `akrogon start <slug>`. All `none` means the door retires the leaf as in plan item 2 and drops it from `verify-root-collapse` `blocked-by`. Try `akrogon stop` on one never-started leaf first: `stopLeafWork` stops a leaf slice that may not exist.

## F2 (check 1): criteria 1 and 6 contradict

Criterion 1 allows three end states per listed file. Criterion 6 leaves unjudged files at the cap, so a capped leaf fails criterion 1 as written. Add a fourth state: handed to `<area>-trim-rest`. Name the clock. Akrogon has no cap: use the implement `visit_start` row in `issues/timings.jsonl`.

## F3 (check 1): 8,000 lines does not fit 60 minutes

`satellite-chain-test-audit` (39 files, 8,001 lines) took 198 minutes from implement start to review start (`issues/timings.jsonl`, `visit_start` rows), with workers, under the heavier rule. Most parts will hit the cap, and one `-rest` leaf gets the leftovers of up to six parts in one turn.

- Pack near 4,000 lines. `satellite-content-trim-4` (11,941) and `satellite-plan-trim-3` (10,048) already break the 8,000 limit.
- `deploy-trim-3` is one file, `dev-cf-workers-deploy/test/deploy-core.test.ts` (15,421 lines, R11 C). Criterion 6 hands off whole files, so `-rest` restarts it from the top with the same cap. Split it by top-level `describe` blocks named in the design, or make the cap record name the last judged case.

## F4 (checks 4, 5): area clauses and their owners are gone

The design says "the shared fixture folders assigned in this leaf's brief". No draft brief assigns one. The old `## What` "Also" sentences are dropped for three retired audits:

- deploy: trims of `integrations/tests/fixtures/dataforseo/` and `pagespeed/recorded-psi-200.json`, and `run-fixtures.ts` protected. `deploy-trim-1` owns `run-fixtures-proof.test.ts` and may delete a runner whose last reading test it deletes.
- shared-workflow: the Formspark runner set, `session-trace.ts` kept for step-bench, the eight `run-*-proof.ts` runners.
- hook-lane: the runner double runs (cut-rule correction B2, B3). Every draft design says "Excluded double-run lines (owned by `hook-lane-test-audit`)", a slug plan item 2 retires.

Custom-runner verdicts (old A6, wiring 2a) are no longer a criterion. Fix: put each clause in the part that lists the files, and name the part holding `scratch-root-inventory.test.ts` in every exclusion line.

## F5 (check 4): `verify-lane-split` criteria

- Criterion 2 passes on any split, since a lane with fewer files is always shorter than the old script. `test:emdash-conversion` already runs `--parallel=4` inside `framework:verify:core` beside about 15 scripts, so more lanes can slow verify and still pass. Measure `framework:verify:core` wall time before and after.
- Criterion 3 cites `framework:verify`, the `merge_checks` command. shapes.md `## Preflight and validation` refuses that. Use the lane script's own exit.
- flaky 1a keeps browser, server and build tests in one serial group. The design does not keep them out of parallel lanes.

## F6 (checks 3, 4): plan item 4 leaves `verify-root-collapse` stale

Its `brief.md` `## What` "Consumes" sentence names the four retired slugs and nothing about lane names or `*-trim-rest`. shapes.md wants the consumed output per `blocked-by` entry in the dependent's brief, and cut-rule 2 forbids editing emitted contracts. The leaf is unstarted: supersede it under a new slug, or get the operator's word for the edit.

## F7 (check 5): P1-P11 cannot be read

Designs cite `issues/chart/framework-lean/forks/semi-signposts.md`. It is untracked and says only "P1-P11 approved" with no list. Copy the list and the N3 and N1 lines into each design (shapes.md `## Leaf files`).

## F8 (check 3, minor): retirement leftovers

`stopped.yaml` keeps the retired keys: `startCommand` is the only remover and needs `findLeaf`. Remove them by hand.
