# Design: cheap-parallel

## Binding decisions, verbatim

Source: `issues/chart/check-speedups/forks/speedup-shape.md`, Taken, A's picks under autopilot 2026-10-25 (not operator words). Operator 2026-10-25: chart I1 and I2, autopilot (`issues/chart/check-speedups/INTAKE.md`).

- Q1 1a: each leaf is judged on its complete changed command (`bun run framework:verify:cheap` for cheap-parallel, `bun run test:playback-probe` for playback-pause-wait), by external wall time with the same timer on both sides. It passes when median(head walls)/median(base walls) ≤ 0.80 over at least three runs each. Runs alternate between two pinned worktrees, base and head. A pair is taken only when no `framework:verify` run or other timed proof is active on the host at pair start, and a pair that overlaps one is discarded and retaken. Loadavg and the `bun run` runtime version are recorded beside each run. Base and head both need valid functional results, and an unrelated base red is reported as a limitation, not as proof (B F3). Full-verify impact is recorded, not gated. Reason: it is the only attributable denominator, and the operator picked I1 and I2 knowing the merge-verify effect is ~5% and ~0%. Rejected: 1b leaf loop (not repeatable) and 1c merge-verify wall (no pick can clear it).
- Q2 2a: `framework:verify:cheap` runs its existing member list under `bun run --parallel --no-exit-on-error`, with no member added or removed and no count hard-coded. `test:browser-owner` stays in cheap and cheap stays the only stage before core (carried locks). The `verify-aliases.test.ts` sequential-prefix expectation changes deliberately, while the reach-once checks stay. Before the flag change the leaf traces each member's writes. A real producer/consumer dependency gets the smallest explicit ordering, never a retry or a second mode. Reason: measured −47% on the whole command, fewest moving parts, and it keeps the browser-owner membership pin. Rejected: 2b two lanes (projected gain near the bar, new aliases, breaks the pin), which would come back only as a re-chart if a dependency defeats 2a.
- Q4 4a: two independent leaves, cheap-parallel and playback-pause-wait, in one issue check-speedups, with no blocked-by. Reason: disjoint files and denominators. Rejected: one leaf (one red blocks both gains) and ordering (no input dependency). Standing dissent (B): a shared `flock` lock should serialize the two leaves' timed series. A rejects it because the pair-start check plus discard also covers merge verifies and needs no shared file.
- Correction 2026-10-25 (A, from leaf review B L3): a real producer/consumer dependency between cheap members ends cheap-parallel with its criteria reported unmet and the finding returned for re-chart; the leaf adds no ordering, alias or second mode. This replaces "gets the smallest explicit ordering" in Q2 2a, since ordering would need surfaces the leaf does not own. C found no such dependency in the members it checked.

Carried locks:

- Lock (verify-revisit `forks/lanes-and-guard.md` Q3 3a, A's autopilot pick 2026-10-24): `test:browser-owner` stays in cheap so a broken reaper fails before core starts browsers.
- Lock (merge-speed `forks/stages.md` O2, operator 2026-10-20): cheap stays the only stage before core.
- Lock (verify-revisit Q2 2a): verify-aliases fails when an executable check alias or a Bun test file is reached twice across cheap+core.

Excluded: Q3 (playback fix location) belongs to playback-pause-wait and does not apply here.

### Measurement rule

- Timer: one external wall-clock timer, the same on base and head, wrapped around the whole command. `bun run` prints no total for a script list.
- Trees: two pinned worktrees, one at the leaf's `AKROGON_BASE` and one at head, each installed with the repo `setup` command. Runs alternate base, head, base, head, with at least three runs per side.
- Quiet host: at the start of each base/head pair, check that no `framework:verify` run or other timed proof is active on the host (process list). A pair that overlaps one is discarded and retaken.
- Statistic: median(head walls) / median(base walls) ≤ 0.80.
- Invocation: each timed run sets `AKROGON_BASE` to the leaf's base SHA in both worktrees, as the akrogon check harness does. Without it `test:schema-version-bumps` exits 1 on any tree. (A,C)
- Record: each run's wall time, `cat /proc/loadavg`, and the Bun the command's child scripts resolve (`./node_modules/.bin/bun --version`, which `bun run` puts first on PATH) beside the parent `bun --version` go into the implementation report. On 2026-10-25 these were 1.4.3 and 1.4.4. (A,B)
- Validity: both sides need valid functional results. An unrelated red on base is reported as a limitation, not taken as proof.
- Not gated: the effect on full `framework:verify` is recorded only.
- No committed timing script: the loop runs ad hoc and is not kept in the tree.

## Standing design

Installed path: `/home/ivan/.claude/skills/chart-issues/assets/standing-design.md`.

Interpretation for this leaf:

- The product is the cheap script's runner. Criteria 1 and 3 are proven by real invocations of `bun run framework:verify:cheap` in the leaf worktree.
- Criterion 2 is a deliberate two-member break. It is run, recorded in the report with the output that names both members, and reverted. The stage stop is shown at the stage-runner boundary, `run-verify-stages.ts` with cheap as its first stage, not through a merge-check command. (A,B)
- Criterion 4's guard is shown by a deliberate break that lists one check alias in both stages, run and reverted. No new test is added for any of these. (A,B)
- Two expectations that cheap starts with `bun run --sequential --no-exit-on-error ` become false with this change. Each is changed deliberately to the parallel prefix, with its reason in the commit. (A,C)
  - `verify-aliases.test.ts`: the `framework:verify:cheap runner` expectation.
  - `run-with-root-state-guard.test.ts`: the test `framework cheap is the lone stage before core and runs its members in order`, including the "in order" claim in its name.
- The reach-once checks and the rest-lane runner expectation in `verify-aliases.test.ts` stay as they are.
- `browser-owner.test.ts` reads cheap's script and checks that it contains `test:browser-owner`. That stays true and is not edited.
- No test keeps a copy of cheap's member list. No machinery is added, and the timing loop is not committed.
- A real producer/consumer dependency found between members ends the leaf with its criteria reported unmet and the finding returned for re-chart. No ordering, alias, retry or second mode is added (correction above). (A,B)

## Leaf architecture

- **Owned surfaces**
  - `package.json` script `framework:verify:cheap`: the runner flag only, with the member list unchanged and no count written anywhere.
  - `.claude/hooks/tests/verify-aliases.test.ts`: the cheap-runner prefix expectation only.
  - `.claude/hooks/tests/run-with-root-state-guard.test.ts`: the cheap-runner prefix expectation and its test name only. (A,C)
- **Consumers of the changed state**
  - `.claude/hooks/scripts/run-verify-stages.ts` runs cheap and then core, and starts core only when cheap's exit status is 0. It relies on cheap exiting non-zero whenever any member fails. This was proven at charting for a flat `--parallel --no-exit-on-error` list with Bun 1.4.3: both failures ran, the exit was 3 and the stage runner printed `core not_run` (`issues/chart/check-speedups/forks/speedup-shape.md`, proof section, and `readiness.yaml` proofs). The real members are not covered by that proof. (A,B)
  - `akrogon config` `checks.cheap` runs `bun run framework:verify:cheap` after `akrogon guard own-modules`, and judges the exit code. It is unchanged.
  - Failure output is read by agents and the check log, which need each failing member named. Parallel output prefixes every line with `<member> |` and prints `<member> | Exited with code <n>` (same proof). (A,B)
- **Shared writes**
  - Open for the plan: before the flag change, trace what each member writes (files, temp roots, caches, ports) and name any pair that writes the same path, or where one reads what another writes.
  - Already seen: the backlink fixture tests use private scratch roots (`backlink-audit-spine.test.ts`, `offer-forms/run-fixtures.ts`, `disavow-build.test.ts`). `contracts-verify.ts` appends its ledger as a single writer. The typecheck members emit nothing (`tsconfig.base.json` noEmit).
  - Members `test:browser-owner` (browser processes) and `test:sb-*` / `test:backlink-*` (fixtures) need the closest check.
- **Exclusions**
  - `framework:verify:core` and its members.
  - `run-verify-stages.ts` and `run-with-root-state-guard.ts`.
  - `akrogon config` checks.
  - The playback test, owned by playback-pause-wait.
