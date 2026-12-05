# merge-gate, proposed final shape 1d (A, 2026-12-05)

Dropped 2026-12-05 by the operator ("scrap your plan and clean it up"); no leaves. The full verify stays at merge, made cheaper by verify-fixture-builds (V2) and verify-input-cache (V3). Kept as evidence only.

The operator answered "go" to: merge runs a smaller fast test set, plus a full run on main as a safety net. Evidence: merge-gate-usefulness-B.md (43 product catches in 255 red episodes; 3 cheap, 11 same-folder, 21 cross-folder of which 17 real, 18 of 21 in `.claude/hooks/tests`, 17 of 21 failing files name a changed product file; about 150 machine-hours in five weeks).

## A correction to the shape A first offered

A first offered "full run on main when akrogon's base-compare runs". Dropped: akrogon `verify.ts` runs the base compare only after a red head, and `greenRun` reuses any green receipt with the same tree and command, so a main tree that landed green under the light command is never re-run in full. The safety net must be a plain `bun run framework:verify` outside `akrogon verify`.

## Shape

1. Merge gate (`issues/config.yaml` `merge_checks.verify`): one fixed framework script, `framework:verify:merge`, that runs:
   - `framework:verify:cheap` (or relies on `merge_covers [cheap]` as today);
   - every test file under a directory the candidate changed against `AKROGON_BASE`;
   - every test file whose text names a changed file path;
   - all of `.claude/hooks/tests` (31 files, about 89 s recorded);
   - the full `framework:verify` when the change touches shared wiring (`package.json`, `bunfig.toml`, `tsconfig*`, `.claude/hooks/scripts/run-verify-stages.ts`, `_shared` libraries), when `AKROGON_BASE` is unset, when the diff is empty or the diff command fails.
2. Safety net: a host `systemd --user` timer runs `bun run framework:verify` on the exact `origin/main` SHA once a night (and on demand), outside akrogon, under the CPU cap, never while a land holds the merge lock. Green advances a `verified-main` ref.
3. Release: `.github/workflows/release-branch.yml` publishes from `verified-main`, not every push to main. This reopens wiring 3a (per-merge release); the operator's "go" accepts that.
4. Red nightly run: the timer seeds one intake issue naming the failing tests and the merged leaves since the last green SHA; releases hold until a later run is green.
5. CPU cap (3a, ships first, independent of 1-4): process cap inlined in the verify scripts (lanes times inner workers at or under a measured bound) plus `taskset` to half the cores from `nproc`, applied to verify and its rerun; values measured on this host.
6. Leaves: L1 CPU cap; L2 `framework:verify:merge` script and its selection test; L3 timer, verified ref and release workflow change; L4 switch `merge_checks.verify` after L2 lands and one shadow week where both commands run on each land and the misses are counted. L1 first; L2 and L3 independent; L4 behind L2, L3 and the shadow count.

## Known costs

- Main can be red between nightly runs; leaves that branch from it inherit the break until it is fixed.
- Akrogon's main-red tracking does not see timer failures.
- Two real cross-folder misses in five weeks would not be caught at merge (`checkout`, `accept-covered-edits`) and would surface at the nightly run.

## After the final check (B, C, D, 2026-12-05; A adopts)

Returns: merge-gate-final-B.md, -C.md, -D.md. All three: agree with named changes.

1. Merge command is fixed, never switching: cheap run explicitly (merge_covers drops it at merge scope), plus named, measured hooks lanes and fast headless journeys. A diff-dependent or switching `merge_checks.verify` still breaks `greenRun` base reuse (known-red fails), `resolvedOnMain` (clears main-red for tests it never ran) and `decideSlow` (B, C, D).
2. Diff-selected tests (changed folders, files naming a changed path) move to a leaf-scope `checks` entry listed in `merge_covers`; `phase.ts` already needs a green leaf receipt before review (B). Selection unit is the owning `package.json` verify script, mapped as `rerun-named-failures.ts` does (B, C). Full run at leaf scope only for root wiring (`package.json`, `bun.lock`, `bunfig.toml`, `tsconfig*`, `run-verify-stages.ts`), not `_shared` (A, from B's 15% vs 40%).
3. No lock exists for a whole land: the timer serializes with a shared host lock or checks live land runs in `~/.akrogon/runs/*.yaml`; it runs the existing rerun step before calling red (B, C, D).
4. `verified-main` is a remote branch, fast-forward only; `release-branch.yml` triggers on it; `release-build.ts` reads `GITHUB_SHA` unchanged (B, C, D). Red seeding is a CLI step, deduplicated (B, C).
5. Shadow week: no second `merge_checks` entry (both run in parallel and both gate); the full command logs what the light set would have caught (B, C, D).
6. CPU: akrogon-land.slice now has `CPUQuota=1600%` (akrogon door V1, live). L1 is a process cap only (`TAMDOMA_VERIFY_JOBS` default on outer entrypoints, cheap and core bodies left plain for `lanePlanFor`), no `taskset` (C, t57w).
7. Open for the operator: releases publish only after a green nightly full run (D); merge-run-shape fork in issues/chart/verify-input-cache (1d vs V3).
