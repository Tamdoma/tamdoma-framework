# Implementation report: trap-armed-evidence

Resumed pass (a prior pass was lost after writing sub-briefs, creating the u1 worker worktree and
leaving complete but uncommitted u1 edits in it). Branch refreshed onto `origin/main`
`d26110e93704474a205e8c2e7d4213433b8c2ebc` before any unit work; a second refresh after the last
unit found the branch already up to date (no movement, prior head `272b1e5ba4`).

## What changed (lane commits)

- `03c5b4d833` test commit (planning-era, rebased): criterion tests and checker fixtures.
- `1fe8336f82` feat: preload writes `{"event":"armed","at"}` with `appendFileSync` at load when
  `SATELLITE_REPLAY_TRAP_LOG` is set, before the fetch wrapper installs, nothing when unset;
  `satellite-replay-consumer.ts` gains `parseTrapLog` (armed count + hits, throws naming a
  malformed line) and `readTrapHitsArmed` (refuses `trap-not-armed` when the preload flag is set
  and no armed line exists, missing file included; `[]` without refusing for an empty path);
  `readTrapHits` parses through the shared parser. Files: `lib/satellite-replay-fetch-trap.ts`,
  `lib/satellite-replay-consumer.ts`.
- `ad15daf923` feat: `checkTrap` in `check-satellite-live-replay.ts` — missing log
  `trap-not-armed`, parse throw `shape-invalid`, any hit `trap-hit` (judged before the armed
  count), zero armed `trap-not-armed`; private line filter deleted.
- `bb0f96d6f7` feat: the four runners read trap hits through `readTrapHitsArmed`;
  cadence-capture's `stageFinal` uses the armed read only when `state.stage_error === undefined`
  and the plain read otherwise, refusal uncaught.
- `272b1e5ba4` docs: lesson line removed from `learnings/LESSONS.md`, `Applied` line appended to
  `learnings/history/2026-09-29-missing-guard-evidence-must-fail.md` in the same commit.
- `be66fdc36d` fix: `parseTrapLog` definite-assignment repair (TS2454, direct throw in the catch
  instead of calling a `never`-returning arrow — behavior identical) and type-level correction
  `String(run.stderr ?? '')` in the three new cadence test cases (TS18048; expectations and
  behavior unchanged). Commit carries the `Test-Change:` trailer for
  `run-satellite-cadence-capture.test.ts`.

## Worker runs (delegated, waves per plan)

- U1: prior pass's worker died mid-work in worktree `trap-armed-evidence-u1`; A inspected, the
  edits matched brief-1 exactly. Targeted tests in the worktree: `check u1-preload-wt2: 0`
  (5 pass), `check u1-consumer-wt: 0` (19 pass), after the brief's locked flock install fixed a
  `js-yaml` resolution gap. A committed the completed work as `11c6589b46` and cherry-picked it;
  post-pick `check u1-pick-check: 0` (24 pass across both files).
- U2/U3 (wave 2, parallel): each in its own worktree at lane HEAD `1fe8336f82`, briefs filled
  with the creation commit. U2 returned `71a04868f7` (exactly `check-satellite-live-replay.ts`,
  its checker test 32/32 green: `check u2-checker-test: 0`). U3 returned `8d34a0a4ad` (exactly the
  four runner files, cadence 15/15 green `check u3-cadence-test: 0`, consumer smoke 19/19
  `check u3-consumer-smoke: 0`). Cherry-picked serially as `ad15daf923` and `bb0f96d6f7`;
  post-pick targeted reruns green: `check u2-pick-check3: 0` (32 pass — note: `u2-pick-check` and
  `u2-pick-check2` never started, waiting on another leaf's land; rerun as `u2-pick-check3`),
  `check u3-pick-check: 0` (34 pass).
- U4 (wave 3): brief-4 written and delegated; worker returned `9fba883f5c` (exactly the two
  lesson files, one removal + one Applied append). Cherry-picked as `272b1e5ba4`. No test command
  named for this unit (diff-only proof, criterion 6).
- All worker worktrees removed; `git worktree list` shows only the lane.

## Done-criterion proofs

| Criterion | Command | Commit | Result |
|---|---|---|---|
| 1 | `bun test ./.claude/hooks/tests/satellite-replay-fetch-trap.test.ts` | `be66fdc36d` (post-fix head) | green: `check fix-cadence-retest: 0` (39 pass across 3 files incl. consumer + cadence); earlier `check u1-preload-wt2: 0` / `check u1-pick-check: 0` |
| 2, 5 | `bun test ./.claude/hooks/tests/check-satellite-live-replay.test.ts` | `be66fdc36d` | green: `check c2-final-head: 0` (32 pass — passing fixture, 4 new trap fixtures, all matrix cases) |
| 3 | `bun test ./.claude/hooks/tests/satellite-replay-consumer.test.ts` + `bun test ./.claude/workflow/scripts/run-satellite-cadence-capture.test.ts` | `be66fdc36d` | green: `check fix-cadence-retest: 0` (refusal matrix, positive, no-mask cases all pass) |
| 3 — runner call sites (review-assigned) | read, no test | `be66fdc36d` | `run-satellite-live-replay.ts:2143` `readTrapHitsArmed(consumer)`; `run-satellite-update-replay.ts:2399` `readTrapHitsArmed(ctx.consumer)`; `record-homepage-chain.ts:1152` `readTrapHitsArmed(consumer)`; `run-satellite-cadence-capture.ts:1114` armed / `:1115` plain under the stage_error conditional. Each runner reads trap hits only through these lines. |
| 4 | `bun test` the three stub suites | `be66fdc36d` | green: `check c4-final-head: 0` (16 pass, unchanged expectations — D8 vacuous-clause confirmed) |
| 6 | the leaf diff itself | `272b1e5ba4` | line removed + `Applied` line appended in the same diff |

## akrogon verify

First run on `272b1e5ba4`: red, `verify cheap: 2` — leaf-caused type errors
(`check-cheap-1796220653713-681694.log`): TS2454 in the new `parseTrapLog` (u1's never-returning
arrow did not satisfy definite assignment) and TS18048 in the leaf's own new cadence test cases.
Repaired inline per the red-criterion/checks sub-brief rule (small, single-file edits), targeted
retest green (`check fix-cadence-retest: 0`), committed `be66fdc36d` with the `Test-Change:`
trailer. Second run on `be66fdc36d`: **`verify leaf be66fdc36da56b75c176e47691fe6999970665e5: green`**
— `verify setup: 0` (`check-setup-1796220752805-719688.log`), `verify cheap: 0`
(`check-cheap-1796220776229-719688.log`).

## Timings (wall)

- u2/u3 worker runs: ~10 min wall for the pair, run in parallel (~9 min the slower of the two).
- u4 worker run: ~2 min.
- `akrogon verify` (each run): ~4 min wall (setup ~1 min + cheap ~3 min).
- All other run-check commands: seconds.

## Known limitations

- Cadence's first `materialize` `runScript` (build-pools) runs before `applyConsumerEnv`, so that
  one spawn is untrapped — pre-existing, plan D9 open limitation, out of scope.
- bun scripts inside `claude -p` sessions of a live replay carry no preload (design exclusion,
  recorded in the chart's Off route).

## Unverified criteria

None.
