# Brief: verify-lanes-rebalance

## What

After the six cost leaves land, the existing rest lists (`framework:verify:rest-a` to `rest-d`) are re-dealt from per-script medians across those leaves' kept merge logs, and a two-shard `hooks:selftest` split from a fresh `.claude/hooks/selftest-timings.json` is tried. Each move stays only if a full run is green and shorter. Consumes: the post-cut scripts and their kept merge logs from lighthouse-proof-shrink, spaced-checkout-shrink, fixture-flakes, variant-parity-fold, verify-dedup-guard and factory-update-one-process.

## Why

Rest-d sets the merge wall today (359 s clean). Once its heavy scripts shrink, the lanes are unbalanced again, and rest-c (235 s) and meta-content-coverage become the wall unless the work is re-dealt. "Rest-d stops being the pole" means balanced work, not a renamed lane.

## Done-criteria

1. The rest lists are re-dealt from medians of at least the cost leaves' kept merge logs, and `implementation/report.md` records the median table with log paths and revisions, each move, and the full-run result that kept or dropped it.
2. The two-shard hooks:selftest split is tried with no more total workers than today's 8; the shards together discover every hooks test file once, none is empty, verdicts match the unsharded run, and the split is kept or dropped by the keep-rule; the count comparison is evidence in `implementation/report.md` (B F12).
3. Cheap still runs before core, isolation flags are unchanged, and `test:emdash-kit` and `test:e2e:emdash-kit` still run in that order in one lane.
4. `implementation/report.md` records clean `framework:verify` execution before and after on this host with revision and load, and the slowest member after. A whole run is the proof because lane wall only exists in a whole run.
