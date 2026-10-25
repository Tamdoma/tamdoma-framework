# Implementation report: verify-lanes-rebalance

Serial-solo run (every wave one unit). Base at implement `a0d51d5cc`; refreshed onto `bcdfb8e16` during check.fix (rebase replayed all four commits clean: `1292acb3c` tests, `8397bb99b` shard+timings, `b67799419` re-deal, `ab5a3874f` shard drop). Head `ab5a3874f`.

## Changed files

- `f3c758588` (plan-test commit): `verify-aliases.test.ts`, `parallel-selftest-exit.test.ts`, `run-with-checkout-guard.test.ts` — shard-structure pins, committed red at plan.
- `be0ce71e4`: `package.json` `hooks:selftest` → composition alias over `hooks:selftest:1`/`hooks:selftest:2` (`bun test --shard=<n>/2 --parallel=4` under the checkout guard, 8 workers total); `.claude/hooks/selftest-timings.json` regenerated (300 files, +41 absent entries, −2 stale); `.claude/hooks/AREA.md` selftest line; `verify-aliases.test.ts` coverage-key repair (`Test-Change` trailer).
- `127c09e21`: `package.json` `framework:verify:rest-a..d` re-dealt per medians below (126 members preserved, emdash pair adjacent in rest-a).

## Median table (criterion 1)

Parsed `Done in` rows from the six cost leaves' green merge verify logs (lane | member | Done in Ns|Nms; nested sub-member rows ignored):

| Leaf | Merge head | Kept log | core wall |
|---|---|---|---|
| lighthouse-proof-shrink | `d4ed84c1c4` | `lighthouse-proof-shrink/implementation/check-verify-1792873639959-4038716.log` | 383.2 s |
| spaced-checkout-shrink | `9095fdc441` | `spaced-checkout-shrink/implementation/check-verify-1792872688848-2139553.log` | 358.5 s |
| fixture-flakes | `b2d1699d46` | `fixture-flakes/implementation/check-verify-1792872280883-1069918.log` | 445.9 s |
| variant-parity-fold | `d6368bf3bf` | `variant-parity-fold/implementation/check-verify-1792874036753-664692.log` | 319.8 s |
| verify-dedup-guard | `a0d51d5ccb` | `verify-dedup-guard/implementation/check-verify-1792883478994-636211.log` | 316.1 s |
| factory-update-one-process | `a12f5014fb` | `factory-update-one-process/implementation/check-verify-1792874430837-1215981.log` | 330.4 s |

Lane walls from member medians (before): rest-a 209.1 s, rest-b 207.1 s, rest-c 221.8 s, rest-d 308.4 s (median core members shown at plan time; full member table in plan.md basis — same parser). Fair share 236.6 s. Re-deal: LPT assignment, emdash kit+e2e locked as one 177 s item → four lanes at ~236.6 s each. Per-member table: see `implementation/medians.txt`.

## Commands and full-run results

- `check verify-before: 0` `check-verify-before-1792884310674-903010.log` — clean `framework:verify` on detached base `a0d51d5cc`, 2026-10-25T01:19, loadavg 1.41/3.41/8.46: cheap 26.8 s, **core 284.3 s**, exit 0.
- `check verify-split: 0` `check-verify-split-1792884898230-1272754.log` — shard commit `be0ce71e4`, loadavg 27.43/16.72/12.89: cheap 33.4 s, **core 295.0 s**, exit 0. Shard evidence: `hooks:selftest:1` 114/300 files 1672 tests in 126.0 s; `hooks:selftest:2` 186/300 files 2870 tests in 124.8 s — 300 total, each non-empty, all green (B F12 count comparison).
- `check verify-redeal: 0` `check-verify-redeal-1792885214482-1603941.log` — head `127c09e21`, loadavg 3.16/13.35/13.81: cheap 27.3 s, **core 219.1 s**, exit 0. Lane walls: rest-a 183.8, rest-b 198.7, rest-c 219.1, rest-d 212.7 s; slowest member `framework:verify:rest-c` 219.1 s (driven by `test:factory-update` 116.0 s this run).
- `check shard-structure: 1` `check-shard-structure-1792884479153-1165887.log` — complementary shards flagged as double-cover (coverage-key defect found and fixed).
- `check shard-structure-2: 0` `check-shard-structure-2-1792884530397-1224231.log` — 44/44 green at `be0ce71e4`.
- `check redeal-structure: 0` `check-redeal-structure-1792884958241-1602633.log` — verify-aliases 27/27 green on the re-dealt lists.
- `akrogon verify` on head `127c09e21` — `verify leaf 127c09e214daeb1e823afd366797e5c2af95517e: green` (`check-cheap-1792885309088-1810796.log`).
- `check drop-targeted: 0` `check-drop-targeted-1792885519048-1990401.log` — 42/42 green after the drop commit `5d87f94ec` (restored base test files + unsharded script).
- `check verify-redeal-solo: 0` `check-verify-redeal-solo-1792886843508-2453701.log` — head `ab5a3874f`, 2026-10-25, loadavg 1.70/7.72/11.45: cheap 26.7 s, **core 214.9 s**, exit 0. Lane walls: rest-a 175.5, rest-b 198.0, rest-c 211.4, rest-d 214.9 s; unsharded `hooks:selftest` 4540 tests / 300 files in 106.2 s. Slowest member: `framework:verify:rest-d` 214.9 s (rest-c within 3.4 s — balanced, not a renamed pole).
- `akrogon verify` on head `ab5a3874f` — `verify leaf ab5a3874fe41ed91690e16fa7fa115c2c0c7a5f3: green` (`check-cheap-1792886883313-2647632.log`).

## Keep-rule verdicts

- **Shard split: dropped (B F1).** Its own keep-run read 295.0 s core / 33.4 s cheap vs the unsharded baseline's 284.3 s / 26.8 s — green but slower. Discovery was exact (114+186=300 files, non-empty, 4542 vs 4540 tests, 4+4 workers) but the timing fails the keep-rule, and the composite 219.1 s run cannot isolate it. Reverted in `5d87f94ec` (scripts + shard assertions + AREA line); timings regen retained.
- **Lane re-deal: kept, proven twice.** `verify-redeal` (with split, pre-rebase): core 219.1 s, load 3.16; `verify-redeal-solo` (without split, rebased `ab5a3874f`): core 214.9 s, load 1.70 — both green and shorter than the 284.3 s baseline. The pair also isolates the split's cost: identical lanes, same quiet load, 219.1 sharded vs 214.9 unsharded — the drop loses no time.

## Limitations

- Timings regen ran under PATH bun 1.4.4 (bun-runtime-pin fails outside `bun run`); the file set is complete and shard balancing worked in the live runs.
- Two unexplained fails in the timings regen run (beyond the 7 intended + 1 runtime-pin) did not reproduce in either full run.
- Plan order revised: shard commit precedes the re-deal because plan-time tests pin the shard structure; a shard drop would have reverted `be0ce71e4` plus the shard assertions.
