# merge-gate notes, slot B (2026-12-05)

Tiers: T1 measured here today. T2 practitioner measurement. T3 practitioner model.

## Corrections to `## Findings` (T1)

- F1. 985 completed head merge runs since 2026-11-01 (base-compare runs excluded), 433 red (44%). Weeks 48 and 49: 65 red of 260 (25%).
- F2. Failing tests can be counted. `verify-runs.jsonl` stores `failures` names on 317 of 433 red runs.
- F3. `members` is explained. Akrogon stacked waiting leaves until commit 6e7a33ff (2026-10-19, "delete member stacking"). Stacks of 5 or more: 53 attempts, 0 merged. Today `buildStack` takes one holder head, so akrogon verifies one leaf per attempt.
- F4. `.github/workflows/release-branch.yml` publishes on every push to main and runs no tests. A red main ships to consumers.

## Q1. Is the full run at merge necessary?

Pick: yes, a full run before main moves is necessary today. Keep O4 and re-ask when the Q2 conditions hold.

- F5 (T1). I grouped red runs into 255 episodes per leaf and compared the leaf patch at first red and at the next green. 127 went green with the patch unchanged (flake or main moved). 106 went green after the leaf changed: the failing test sat outside every directory the leaf touched in 60, inside in 17, not located in 29. 22 never went green.
- F6 (T1). Those 60 are what "cheap plus changed areas' tests" would miss: 8, 29, 16 and 7 in weeks 46 to 49. 43 live in `.claude/hooks/tests` (`write-lane-reachability`, `client-voice-spine`, `csp-spine`). 60 is an upper bound: titles are matched to files by text and area is a directory.
- Cost: 153 wall hours in five weeks (24 h in week 48), median green run 597 s.

Rejected:
- O1: a directory selector misses up to 60 breaks in five weeks and F4 ships them. An import-graph selector is untested here.
- O3: larger loss.

Outside evidence:
- T2, agentihooks PR #11913, 2026-11-18, agent-run repo, 598 pushes: "no go" on post-merge testing at a 33.4% red baseline, "51 % of red streaks clear on the next grade with no fix". F5 matches (127 of 255).
- T2, kzarzycki/agent-skills PR #1876, 2026-11-22: selector plus nightly accepted that "Main may stay broken".
- No in-window source reports a measured miss rate for affected-test selection.

Pitfall: O4 cost grows with the coming smaller-leaf akrogon change. A shorter suite and a lower red rate remove it.

## Q2. One full run per batch, framework only

Pick: none today. The one sound form is O2r, after two conditions.

- O2r, release gate. Merge runs a fixed lighter command: cheap plus the hooks lanes, which hold 43 of the 60 catches. The full suite runs on main once per batch, and the release workflow publishes only a ref that a green full run advances. The check set is fixed per tree, so akrogon's reuse and base compare stay correct.
  - Cost: main can be red between releases. It needs a runner and an owner who files the fix with the merge range.
  - Condition 1: the operator accepts red main between releases, with F4 changed.
  - Condition 2: no-fix red episodes drop first. At 127 of 255 a batch run cannot be read.

Rejected:
- O2w, a `merge_checks` wrapper choosing full or light from the diff or a merge counter. T1: `verify.ts` `greenRun` reuses a green run by tree and command string, so a light green satisfies a later full. Base compare runs the same command on main, where the diff is empty, so it blames the leaf.
- Akrogon stacking, out of scope: the real once-per-batch. F3 shows why it went. T3, Théo Penavaire, 2026-08-16: keep `N × p < 1`, so batches of 3 at 25% red and 2 at 44%.

`merge_covers: [cheap]` stays valid while the merge command contains cheap. `rerun.verify` is keyed by check name and runs once on 3 or fewer named failures: 61 runs went green through it, 39 stayed red.

## Q3. CPU cap

Pick: set `TAMDOMA_VERIFY_JOBS` on the merge command, starting at 8, chosen from three measured runs (6, 8, 12) recording wall time, peak load and result. Cost: wall time may rise, so `verify-lane-split` measures its 6-minute target with the cap on.

- T1: bun 1.4.5 help lists no concurrency flag for `bun run --parallel`. Core starts 15 entries at once on 32 cores.
- T2, "The Tests Weren't Flaky. The Queue Was.", Theo, 2026-10-26, solo operator with three AI sessions: five of nine gate runs failed in untouched code from a shared-resource backlog, and sharding gave six of six green. A cap may also cut the 127 no-fix episodes.

Rejected:
- `--max-concurrency`: bounds tests inside one `bun test` process. `--parallel=N`: no such flag.
- No cap: land slice CPUWeight 1000, seats 20.
- `taskset -c` prefix: a hard core ceiling, kept as fallback. CPUQuota on the land slice: out of scope.

Pitfalls:
- The cap limits lanes, not cores. The trial's peak load removes the guess.
- Lane mode prints lines itself. Confirm a red capped run still records `failures`.
- Only 4 red runs record `timeouts`. Load-caused red is unproven.

## Questions the fork does not ask

- Q-a. May main be red between releases if the release moves only on a green full run?
- Q-b. How many merges per day will the smaller-leaf akrogon change produce?
- Q-c. What are the 127 no-fix red episodes made of?
