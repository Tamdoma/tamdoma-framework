# Intake: merge-gate

## Scope
A leaf that passed its checks fails at merge only for reasons merge alone can reveal, a red merge run frees the serial merge turn early, and gate runtime is visible per run.

Grouping approved by operator 2026-10-10 ("1a").

## Provenance
- GitHub: Tamdoma/tamdoma-framework#207
- GitHub: Tamdoma/tamdoma-framework#208
- GitHub: Tamdoma/tamdoma-framework#209
- GitHub: Tamdoma/tamdoma-framework#211
- GitHub: Tamdoma/tamdoma-framework#212
- Operator: 2026-10-10 chart-issues door, "Let's chart out the remaining issues that haven't been charted out yet."

## Source: Tamdoma/tamdoma-framework#207
# Akrogon merges bounce back to check.fix on about half of attempts: 34 bounces in 36 h, mostly from failures first seen at merge

Source: Tamdoma/tamdoma-framework#207
URL: https://github.com/Tamdoma/tamdoma-framework/issues/207

Unverified intake.

## Observation
Over 2026-10-07 to 2026-10-08, framework leaves moved `merge -> check.fix` 34 times (from `issues/log.jsonl`). Since `verify-lanes` merged (2026-10-08 16:14 UTC), 7 of 16 merge results bounced. Throughput was 1.92 merged leaves per hour. Each bounce costs one full `framework:verify` run (15-35 min) on the single serial merge slot, plus a check.fix round.

An agent read each bounce's `review-B.md` / `implementation/report.md` and classified the cause:

| Class | Count | Meaning |
|---|---|---|
| DEFECT | 12 | Real bug in the leaf, first caught by the full merge-time suite |
| DRIFT | 10 | Leaf correct on its old base, broken by newer main |
| BASE | 9 | main red or flaky under load |
| INFRA | 3 | missing worktree `node_modules`, one SIGTERM |

Framework-side mechanisms within those classes:
1. **Failures first seen at merge (10 of 12 DEFECT).** These leaves failed in suites only `framework:verify` runs:
   - biome lint ×4: family-membership-resolver `noImplicitAnyLet`, landing-writing-brief `noShadowRestrictedNames`, csp-effective-policy-check `useIterableCallbackReturn`, and gate-run-receipts `.temp` clones.
   - `test:schema-version-bumps` ×2: placeholder-binding-scope, selection-active-set.
   - Satellite, audit and factory suites ×3: unit-outcome-evaluator, motion-coverage-probes, log-facts-reader.
2. **Load flakes inside full `framework:verify` (7):**
   - Deploy EPIPE ×2: candidate-binding-check at 2026-10-08 11:16, lens-review-hub-publish at 12:40.
   - 5 s timeouts and audit-satellite fixtures ×3: apply-change-routes, hot-suite-concurrency, and declared-surfaces-contrast at 20:44.
   - blepsis "No page list cached" ×1.
   - Nested `bun test --isolate` zombie stall ×1.

   Separately, Bun 1.4.3 was pinned without renderer `runtimes.json` records, which caused 2 more (lens-review-hub-publish 07:47, verifier-function-repairs 08:27).
3. **Rebase-fragile recorded proofs (9):**
   - The receipt's `source_revision` must be an ancestor of HEAD, and a rebase rewrites it: shape-batch-retire ×3, gate-run-receipts.
   - Recorded gate logs and receipts were invalidated when the sibling contracts from log-facts-reader and gate-run-receipts merged: gate-run-receipts 00:10, finished-site-review 09:48 and 16:31, schema-machine-plan.
   - A skill-tree hash pin broke: declared-surfaces-contrast 14:22.

## Location
- Framework akrogon checks: `issues/config.yaml` `checks` (parity, contracts, test, test_changed, selftest) and `merge_checks.verify: bun run framework:verify`.
- Suites and lanes inside `framework:verify`.
- Recorded-proof receipt and gate-log contracts.

## Reproduction
Observed across 34 merge attempts over 36 h with up to 20 concurrent leaf seats. Steps to reproduce a single case are in each cited leaf's `review-B.md`. A generic reproduction was not provided.

## Expected behavior
A leaf that passed check fails at merge only for reasons merge alone can reveal. Failures in suites cheap enough to run earlier, flakes, and proofs invalidated by a rebase should not consume merge runs.

## Urgency
High. The single merge slot is the bottleneck. About one bounce per merged leaf keeps the merge queue at 9-12 leaves and holds throughput near 2 leaves/h. Batching cannot raise throughput while about 40% of runs fail, because one failing member fails the whole batch. Known workaround: none systemic. Seats repair each bounce in check.fix.

## Suspected cause
Supported hypothesis (agent):

**Main condition.** Merge is the first time the full suite runs. Leaves run only `checks` from `issues/config.yaml` before merge. Reviews say so outright: "framework:verify / merge_checks not run (deferred to merge per protocol)" (`placeholder-binding-scope/review-A.md:60`, `landing-writing-brief/review-B.md:224`). So seconds-cheap failures such as lint and `schema-version-bumps` surface only on a 15-35 min serial run.

**Contributing conditions.**
- Full `framework:verify` flakes under host load from parallel seats, and each flake bounces whichever leaf holds the merge slot.
- Recorded proofs bind to a commit SHA, a tree hash or a log format, so a rebase or a sibling merge invalidates them.

**Feedback.** Every bounce lengthens the queue. Merge attempts ran 50-235 main commits behind the reviewed base, which feeds the DRIFT class.

The orchestration side (queue drift, base-red handling, admission rate) is seeded separately in the akrogon repo.

- **Whose view:** reporter (rate too high, systemic) and agent (classification and mechanism).
- **Files read:**
  - Direct: `issues/config.yaml`, `issues/log.jsonl`.
  - Via the classifying agent, per bounce: `issues/{open,closed}/**/<slug>/review-B.md`, `review-A.md` and `implementation/report.md`, `learnings/history/2026-10-08-bun-test-isolate-zombie-stall.md`, and `learnings/LESSONS.md`.
- **Not inspected or would disprove:** the per-bounce citations were produced by the agent and not re-opened line by line. Lint runtime and the cost of adding these suites to `checks` were not measured. A sample of DEFECT rows that pass lint and `schema-version-bumps` on their pre-merge head would weaken the main condition.
- **Related reports:**
  - Tamdoma/tamdoma-framework#199 (closed): framework:verify duration. This report covers failure rate, not duration.
  - Tamdoma/tamdoma-framework#115 (closed): verify drifted red unnoticed. It is the earlier instance of red suites found only by the full run.
  - Searched Tamdoma/tamdoma-framework, all states: author @me created >= 2026-10-06 (limit 30), "merge bounce check.fix" (limit 8), and "framework:verify merge" (limit 8).

## Source: Tamdoma/tamdoma-framework#208
# Parallel verify lanes race on test files written inside the repo: audit lane hit ENOENT on a deploy-core fixture

Source: Tamdoma/tamdoma-framework#208
URL: https://github.com/Tamdoma/tamdoma-framework/issues/208

Unverified intake.

## Observation
2026-10-08/09, after `framework:verify:core` moved to parallel lanes. `.claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts` wrote a `.contracts-negative-*.ts` fixture beside the source and deleted it. The audit lane (`test-audit-satellite-network/test/run-fixtures.ts`, `discoveredClosedSetSurfacePaths`) walked the tree at the same time and hit ENOENT on the vanished file. This bounced `hero-role-fields` at merge. Fixed for that one test in `5b7da1ff5` (fixture moved to `mkdtemp` in `os.tmpdir()`).

## Location
framework `framework:verify:core` parallel lanes. Other tests still create files inside the repo: 22 `*.test.ts` files write under `.temp/` relative to the repo root, and `mkdtemp` under a repo path appears in `.claude/hooks/tests/verification-gates.test.ts`, `.claude/hooks/tests/fixtures/size-fit/size-fit-copy.ts`, `.claude/skills/dev-build-emdash/test/route-cli.test.ts`, `.claude/skills/dev-build-emdash/test/launch-sequence.test.ts` (and `write-satellite-content/scripts/verify-network.ts`).

## Reproduction
Intermittent, under parallel lanes. One confirmed bounce.

## Expected behavior
Not provided by the reporter.

## Urgency
Medium. Each hit costs a 12 min merge run plus a check.fix round and looks like a leaf defect.

## Suspected cause
Agent view, supported hypothesis: the parallel lanes share one working tree, and some tests write temp files into it while other suites scan it. Nothing keeps test scratch files out of scanned paths.
Files read: `deploy-core.test.ts`, commit `5b7da1ff5`, grep results above.
Not inspected: whether the tree scanners skip `.temp/`, and whether any of the listed writers race a scanner today. Disproved for those files if every scanner ignores `.temp/` and their mkdtemp roots.
Related reports: Tamdoma/tamdoma-framework#207 (load flakes class). Searched Tamdoma/tamdoma-framework all states: "parallel lanes race ENOENT" (none), "test fixture temp repo" (#127 unrelated, #207).

## Source: Tamdoma/tamdoma-framework#209
# A red framework:verify run takes as long as a green one: lanes keep running after the first failure

Source: Tamdoma/tamdoma-framework#209
URL: https://github.com/Tamdoma/tamdoma-framework/issues/209

Unverified intake.

## Observation
`framework:verify` runs every lane with `--no-exit-on-error`, so a run that fails in its first minutes still runs to the end. Seat command records since verify-lanes (2026-10-08 16:14 UTC onward, runs over 60 s): 18 red runs, most between 560 and 890 s (median about 12 min), against 37 green runs with median about 12 min. At the merge turn a red result only sends the leaf back to `check.fix`, so the rest of a red run is waiting time for every queued leaf.

## Location
`package.json` scripts `framework:verify`, `framework:verify:fast`, `framework:verify:core` (`bun run --sequential|--parallel --no-exit-on-error ...`, origin/main lines 163-167). Used as `merge_checks.verify` in `issues/config.yaml`.

## Reproduction
Introduce a failure caught by `framework:verify:fast` (e.g. a typecheck error) and run `bun run framework:verify`. The run continues through all core lanes before reporting red.
Seen on every red merge run since 2026-10-08.

## Expected behavior
At the merge turn a red result is known as soon as the first lane fails, so the merge turn is freed for the next leaf. A full failure list stays available where seats repair the leaf.

## Urgency
Medium. 18 red runs × about 10 min of avoidable runtime is about 3 h of serial merge-turn time over about 18 h. Higher when the queue is long. No workaround at the merge turn.

## Suspected cause
Agent view: `--no-exit-on-error` was chosen so one run lists every failure, which suits repair but not the serial merge gate. One script serves both purposes.
Files read: `package.json` (origin/main), `issues/config.yaml`.
Not inspected: how many red runs failed in `:fast` versus late core lanes. Would disprove: red runs failing mostly in the last-finishing lane.
Related reports: Tamdoma/tamdoma-framework#199 (closed, verify duration), Tamdoma/tamdoma-framework#207 (late discovery at merge). Searched Tamdoma/tamdoma-framework all states: "no-exit-on-error" (no related result).

## Source: Tamdoma/tamdoma-framework#211
# framework:verify has no runtime budget: it grew from about 15 to 36 minutes before anyone measured it

Source: Tamdoma/tamdoma-framework#211
URL: https://github.com/Tamdoma/tamdoma-framework/issues/211

Unverified intake.

## Observation
Before verify-lanes, the full gate grew from about 899 s to 2,178 s and was noticed only after merges slowed (seat command records: median 34.5 min, max 52 min over 144 runs before 2026-10-08 16:14 UTC). It is now median 10.9 min (7 runs on 2026-10-09). Nothing records per-lane duration or warns when the gate or a lane passes a time limit, so the same growth can return unnoticed as suites are added.

## Location
`package.json` `framework:verify*` scripts, `.claude/hooks/scripts/run-with-root-state-guard.ts` (wraps the gate). No duration output or budget check found.

## Reproduction
Add a slow suite to a lane and run `framework:verify`. The run passes with no duration warning.

## Expected behavior
Gate and lane durations are recorded per run, and a run over an agreed budget is visible before it slows merges.

## Urgency
Low now, medium over weeks. The gate is the serial merge-turn cost, and the last slowdown cut merges per hour roughly in half before it was found. Workaround: scrape seat transcripts, as done on 2026-10-09.

## Suspected cause
Agent view: duration is not an output of the gate, so growth has no feedback signal until throughput drops.
Files read: `package.json` (origin/main).
Not inspected: `run-with-root-state-guard.ts` output format. Would disprove: an existing per-lane timing report.
Related reports: Tamdoma/tamdoma-framework#199 (closed, the slowdown itself), Tamdoma/akrogon#66 (merge metrics missing in akrogon records; this report is the framework gate side). Searched Tamdoma/tamdoma-framework all states: "framework:verify duration" (#207, #199).

## Source: Tamdoma/tamdoma-framework#212
# Pre-merge checks omit lint, typechecks and schema-version bumps, and test_changed runs no affected suites

Source: Tamdoma/tamdoma-framework#212
URL: https://github.com/Tamdoma/tamdoma-framework/issues/212

Unverified intake.

## Observation
`issues/config.yaml` `checks` (what seats run before merge) are parity, contracts, test, test_changed and selftest. Lint (biome), the typechecks and `test:schema-version-bumps` are only in `merge_checks` (`framework:verify`). 6 of 12 classified DEFECT bounces over 10-07..08 were in those three classes: 4 biome lint and 2 schema-version bumps. They run in seconds inside `framework:verify:fast`.
`test` and `test_changed` both run `bun run hooks:parity && bun run contracts:verify`, the same commands as the parity and contracts entries. So `test_changed`, the only per-change test command workers run (akrogon brief-template:37), never runs the suites affected by the change. `.claude/workflow/scripts/run-test-changed.ts` exists but is not wired.

## Location
Framework `issues/config.yaml` `checks` and `merge_checks`. `package.json:163-167` (`framework:verify`, `:fast`, `:core`). `.claude/workflow/scripts/run-test-changed.ts`.

## Reproduction
Make a change with a biome lint error or a missing schema-version bump. Every pre-merge check passes. `framework:verify` fails at merge and the leaf bounces to check.fix.
Frequency: 6 of 34 bounces in two days.

## Expected behavior
Failure classes that a seconds-long check can catch are caught before the serial merge turn. The per-change test command runs suites the change affects.

## Urgency
High. Each of these bounces costs a full 11-35 min merge run plus a fix round on the serial turn. Workaround: none. Seats that run `framework:verify` early do so against protocol.

## Suspected cause
Agent view, shared by both consults. The `checks` list was built from parity and contracts and never extended as verify grew lanes. `test_changed` was a placeholder for a selector that was written but not connected.
Files read: `issues/config.yaml`, `package.json`, `biome.json`, `run-test-changed.ts` (existence only).
Not inspected: run-test-changed.ts correctness. Would disprove: lint/typecheck run elsewhere before merge.
Related reports: Tamdoma/tamdoma-framework#207 (late discovery, names the cause but no config change), #199 (closed, earlier merge-failure intake), #210 (merge_covers unset), Tamdoma/akrogon#71 (skills defer the gate). Searched Tamdoma/tamdoma-framework all states: "test_changed checks" (#207, #199).

## Source: operator 2026-10-10
1a | 2a | 3b | 4a - seed it in blepsis and move the issue there. | My comments, you need to take the systems thinking approach to all of these problems. We want to fix these issues from a systemic level, even if it reuires a deeper die or dive or a bigger rewrite to make sure that everything works. Look at the stock and flow analysis of every problem and see whether the reinforcing loops are reinforcing bad behavior if we continue like this with the current system, or if the balancing loops are balancing from for wrong targets and are not optimizing the system. Consult with slot B and C both are active in this herdr tab.

## Source: operator 2026-10-10 (load flakes)
Add a fork to chart merge-gate: fix the framework#207 load flakes in the tests (deploy EPIPE ×2, 5 s timeouts ×3, blepsis "No page list cached" ×1). The isolate stall is already closed by bun-spawnsync-stall. Source: akrogon chart merge-load-flakes, fork flake-cause 1a.

## Source: operator 2026-10-10 (priority)
I'd start with merge gate first, because that's the most important? Prioritize by what makes the entire system better first and faster.

I mean when it comes to merging, that's the priority. So always prioritize the machinery that makes faster merges and better working.

## Agent findings
Opening map by A, B and C at abf845de2, 2026-10-10: [map-merged](slots/map-merged.md), [map-A](slots/map-A.md), [map-B](slots/map-B.md), [map-C](slots/map-C.md), rebuttals [B](slots/map-rebuttal-B.md) and [C](slots/map-rebuttal-C.md) (C arrived late, read 2026-10-10 after the systems round).
Systems pass A, B, C 2026-10-10: [merged](../shared-contracts/slots/systems-merged.md), rebuttals [B](../shared-contracts/slots/systems-rebuttal-B.md) and [C](../shared-contracts/slots/systems-rebuttal-C.md). Cross-chart decision: [systemic structure](../shared-contracts/forks/systemic-structure.md).
