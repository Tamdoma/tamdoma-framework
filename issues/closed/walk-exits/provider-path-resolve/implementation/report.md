# Implementation report: provider-path-resolve

Slot A, implement pass, 2026-12-03. Base `8db219ee4b` (unchanged — branch was already current at both refreshes; no rebase moved anything). Committed head `6b376f8647`.

## Changed files and reasons

Lane commits on top of base `8db219ee4b`:

- `c04295a93a` — the planned criterion tests, written and committed in plan.synthesis before any product code (two new test files, `Test-Change:` trailers on the commit).
- `1a96395073` — U1 worker commit (cherry-pick of `e9805d849b`): new `scripts/path-args.ts` exporting `resolveRepoPathArg` (normalize, absolute pass-through, leading-`..` refusal `HALT: INPUT_PATH_REFUSED`, else `resolveRepoPathField`); `build-providers.ts` resolves `--network-config/--observations/--output-dir/--operator-ranking` at end of `parseArgs` before the `defaultRankingPath` join, parse-catch HALT branch returns 1 with no usage line, `runCheck` reads and validates `--network-config` plus `readExclusionList` above the observations verdict; `build-pools.ts`, `dilutor-fit.ts`, `topic-facts.ts` resolve their path flags at end of parse with the same parse-catch branch; `--recording` never resolved (inline JSON, per plan D6).
- `6b376f8647` — U2 worker commit (cherry-pick of `de6a34b6d8`): the nine doc pages rewritten to `bun .claude/skills/arch-discover-providers/scripts/<script>.ts` commands from the repo root; every "skill directory" instruction gone; 29/29 pure substitutions, flags and placeholders untouched.

## Wave execution

Delegated run, one wave of two workers (`implement: subagents`, plan D8):

- U1 worker (hc `t4w6`, brief-1.md): returned `e9805d849b`, 14 pass / 2 fail with exactly the two criterion-5 tests red (parallel unit's scope), tsc exit 0, biome exit 0, scan-skill-shape exit 0. Cherry-picked as `1a96395073`.
- U2 worker (hc `t4w7`, brief-2.md): returned `de6a34b6d8`, criterion-5 tests 2 pass 0 fail. Cherry-picked as `6b376f8647`. Judgment note: the worker also rewrote two bare `build-providers.ts --check …` / `build-pools.ts --check …` invocations in quickref.md into full `bun` commands — beyond the scan's literal requirement but exactly what criterion 5 asks (each documented command runs from the repo root); accepted.
- Both worker worktrees removed, both hc terminals removed. No WIP resets needed; each worker returned one commit.

## Proofs

| Proof | Command | Commit | Result |
|---|---|---|---|
| Criteria 1, 3, 4, 5 + criterion-2 missing-outdir case | `bun test ./.claude/skills/arch-discover-providers/test/provider-paths.test.ts ./.claude/skills/arch-discover-providers/test/provider-paths-cwd.test.ts` | `6b376f8647` | green, 16 pass 0 fail — `check wave1-after-u2: 0` `implementation/check-wave1-after-u2-1796295366614-589068.log` |
| Intermediate wave proof (after U1 pick, before U2) | same command | `1a96395073` | 14 pass, exactly the 2 criterion-5 tests red — `check wave1-after-u1: 1` `implementation/check-wave1-after-u1-1796295351108-585405.log` (expected mid-wave state, not a regression) |
| Criterion 2, existing case | `bun test ./.claude/skills/arch-discover-providers/test/build-providers.test.ts -t "exits 3 when provider-observations.json is absent"` | `6b376f8647` | green — `check ppr-existing-missing: 0` `implementation/check-ppr-existing-missing-1796295398940-597002.log` |
| Configured checks | `akrogon verify` | `6b376f8647` | `verify setup: 0`, `verify cheap: 0`, `verify leaf 6b376f8647...: green` |

Criterion-to-evidence links:

1. Unreadable config exits 1 HALT naming the path, never MISSING — `provider-paths.test.ts` criterion-1 describe (both observations-absent and observations-present cases), green in `wave1-after-u2`.
2. MISSING verdict on readable config incl. missing `--output-dir` — `provider-paths.test.ts` criterion-2 case plus the existing `build-providers.test.ts` case, both green.
3. Same result from repo root and skill directory, absolute passthrough — `provider-paths-cwd.test.ts` all five cases green: build-providers `STALE providers.json`, build-pools `OK 16 files pass`, dilutor-fit `OK 75 pages`, topic-facts `OK 42 pages` identical from both cwds.
4. Leading-`..` refusal in all four scripts — the 17-case matrix plus `./../x` case green; `HALT: INPUT_PATH_REFUSED` exit 1, no usage line.
5. Docs — both scans green.

## Known limitations

- The criterion-3 snapshot verdicts are pinned to the current pilot-trials snapshot content (`OK 16 files pass`, `OK 75 pages`, `OK 42 pages`, `STALE providers.json`); a future fixture update that changes those counts must update the pins, not the other way around. Recorded in the test comments.
- `--recording` reaching its read is untested beyond the non-path scan reasoning in plan C4's condition trace — a full bound network is required to reach it, and the only violation corrupts inline JSON before any read, which the resolution loop's flag selection makes impossible for non-listed flags (traced, plan D6).
- `run-satellite-live-replay.ts` passes absolute paths and is unaffected by design; no test added, none needed (the absolute-passthrough case covers the behavior class).

## Unverified criteria

None. All five done-criteria have green proofs on the committed head.

## Lessons

None found. Nothing reusable beyond existing lessons: the fresh-worktree `bun install` need is already in the worker protocol.

## Environment / blockers

No credentials needed, none missing. No paid, live or network operation ran. All commands seconds-scale; no wall-time table needed.

## check.fix round 1 — review F1 (2026-12-03)

Review B's F1: the shared resolver's artifact-field convention re-rooted an absolute input whose first segment exists under the repo root, violating criterion 3's absolute pass-through.

- Reproduction test committed red first at `46b6e4388d` (collision case in `provider-paths-cwd.test.ts`): `check ppr-fix-f1-red: 1`, failing exactly as B described (`PROVIDERS_SCHEMA_INVALID` naming the re-rooted doubled path).
- Worker `ppr-fix-f1` (brief-f1.md) repaired `scripts/path-args.ts` at `a756b7e373`: absolute inputs whose first segment is not a repo-root marker now resolve as the plain absolute path via `resolve(value)`; marker forms (`/.spec`, `/.claude`, `/.temp`, slashed or unslashed) and all relative inputs flow through `resolveRepoPathField` unchanged. The excluded shared resolver was not touched; the refusal order is unchanged.
- Green on the repaired head: `check ppr-fix-f1-green: 0` (6/6, collision case green), `check ppr-fix-f1-flags: 0` (11/11), `check ppr-fix-existing-missing: 0` (1/1), lane re-proofs `check f1-lane-cwd: 0` and `check f1-lane-flags: 0` on `a756b7e373`.
- `akrogon verify` on `a756b7e373`: green.

Done criteria 1, 2, 4, 5 unaffected by the repair (they exercise relative and refusal paths only); criterion 3 now holds including the collision case. Known limitations from the first pass stand; the collision-pin shares the same fixture-independence property (no snapshot counts involved).

## check.fix round 2 — review F1 marker branch (2026-12-03)

Review B's re-check found the round-1 repair incomplete: slashed `/.spec/...`, `/.claude/...` and `/.temp/...` inputs still reached `resolveRepoPathField` and redirected into the repo, misrouting a missing-observations exit 3 into exit 4.

Why round 1 retained the defect: that repair read the design's `.spec` preservation line as covering the slashed marker forms too, and deliberately routed marker-prefixed absolutes through the shared resolver. That reading was wrong — criterion 3's pass-through has no marker exception, the design correction names only relative `.spec/...` inputs, and slashed marker inputs were never a working form for these CLIs before this leaf (the leading slash rooted them at the filesystem root). The marker convention belongs to handoff artifact fields, not CLI arguments.

- Reproduction test committed red first at `10ca068ac6` (marker cases in `provider-paths-cwd.test.ts`): `check ppr-fix-f1m-red: 1`, failing exactly as B recorded — expected 3, received 4, the redirected read finding the staged repo observations.
- Worker `ppr-fix-f1m` (brief-f1m.md) repaired `scripts/path-args.ts` at `b4ed2738b1` (cherry-picked from `87979d6e84`): the `REPO_ROOT_MARKERS` exception is removed entirely — every input classified as absolute resolves as the plain path it names; relative inputs, including `.spec/...` forms, still flow through `resolveRepoPathField`; the leading-`..` refusal is untouched. Because all four scripts resolve every path argument through this one helper at parse time, the common repair covers all four callers with no per-script change. One worker deviation: `run-check` needed `--leaf` because the `-f1m` worktree suffix does not match the `-u<N>` pattern — receipts landed in the leaf correctly.
- Green on the lane head: worker proofs `ppr-fix-f1m-green` (7/7), `ppr-fix-f1m-flags` (11/11), `ppr-fix-f1m-existing-missing` (1/1); lane re-proofs `check f1m-lane-cwd: 0` and `check f1m-lane-flags: 0` on `b4ed2738b1`.
- `akrogon verify` on `b4ed2738b1`: green.

The branch was refreshed onto current main during this round (rebase, base `126cf64723`); all round-2 proofs ran on the rebased lane.
