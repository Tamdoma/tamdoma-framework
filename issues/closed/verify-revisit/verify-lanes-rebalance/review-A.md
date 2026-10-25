# Review A: verify-lanes-rebalance

Base `a0d51d5cc`, reviewed head `127c09e21`. Diff: three commits (`f3c758588` test pins, `be0ce71e4` shard split + timings regen + AREA.md, `127c09e21` lane re-deal).

## Criterion check

1. **Re-dealt from medians, report records table/moves/results** — met. `implementation/medians.txt` (161 rows, member × 6 green merge logs + median); report records log paths and merge revisions for all six leaves, the LPT re-deal, and both full runs with keep/drop verdicts. Set equality 126 members verified (`redeal-structure` + python check).
2. **Two-shard split tried, ≤8 workers, full discovery once, non-empty, same verdicts, keep-rule verdict, count comparison recorded (B F12)** — met. `verify-split` log: `hooks:selftest:1` 114/300 files 1672 tests 126.0s; `hooks:selftest:2` 186/300 files 2870 tests 124.8s — 300 total = before-run's 300, each non-empty. Test count 1672+2870=4542 vs unsharded 4540 (+2 = this leaf's new cases). Workers 4+4=8. Verdicts green both runs. Keep verdict recorded with the load caveat.
3. **Cheap before core, isolation flags, emdash unit→e2e in one lane** — met. verify-aliases pins green (cheap-before-core stage test, runner prefixes, emdash adjacency+order in rest-a); `parallel-selftest-exit` asserts `--isolate` on each shard.
4. **Clean runs before/after with revision, load, slowest member** — met. `verify-before` 284.3s core at `a0d51d5cc` (load 1.41), `verify-redeal` 219.1s at `127c09e21` (load 3.16); slowest member after = `framework:verify:rest-c` 219.1s.

## Verification evidence

- `check verify-before: 0` / `verify-split: 0` / `verify-redeal: 0` — three clean runs.
- `akrogon verify` green on `127c09e21` (`check-cheap-1792885309088-1810796.log`).
- `check shard-structure-2: 0` 44/44; `check redeal-structure: 0` 27/27.
- Plan-time reds recorded in plan.md with log paths; mid-implementation coverage defect (`shard-structure: 1`) found and repaired in `be0ce71e4`.

## Doc check

`.claude/hooks/AREA.md` selftest line updated, paths verified present (the flagged "missing" entries are pre-existing prose tokens, not paths). `.claude/docs/validation.md` row still true (selftest runs `bun test --isolate --parallel`, now twice). No other documented behavior changed.

## Nits

- N1: `validation.md`'s selftest cell doesn't mention the two-shard split; the claim remains true and no reader takes an action from it. Evidence to promote: a consumer depending on one selftest process.
- N2: Split-only run read 295.0s under loadavg ~27 vs baseline's ~1.4; the composite verdict still favors keeping, but a same-load split-only A/B would be cleaner. Deferred: one-at-a-time suite rule makes further full runs expensive.
- N3: Timings file regenerated under PATH bun 1.4.4, not the pinned canary; balancing worked in live runs. Promoted only if shard balance measurably skews later.

## Verdict: ready

No Fixes. All four criteria proven by the planned commands; known limitations are recorded, not hidden.
