# Rebuttal: merge-gate (slot C)

## Disagreements with merged notes

- **`## Facts` (wrapper safety misattribution):** C never claimed fail-closed rules make a switching wrapper safe. `HEAD==AKROGON_BASE` fixes `compares`, but `verify.ts` `resolvedOnMain` still falsely clears open `main-red` units when any later light `verify` passes, and `decideSlow` still fires false slow alerts.
- **`## Facts` (dates & counts):** `merge-attempts.jsonl` `members` starts **2026-10-10** (not 10-15); `6640ab5f` (Oct 14) first dropped stacking before `6e7a33ff` (Oct 19). 997 is *total* head rows since Nov 1; 985 completed (12 incomplete).
- **`## Q2 positions` (O2r gap):** Fixed `cheap + hooks` skips all skill/workspace tests, missing C's 27 same-area non-`cheap` regressions plus non-hooks cross-area breaks, poisoning `main` for branching leaves; B's 127/255 no-fix reds make batch reds unreadable today.
- **`## Q3 positions` (CPU caps & misattribution):** B's `TAMDOMA_VERIFY_JOBS` alone fails (`constructedEnv` strips unlisted vars, standalone `checks.cheap` bypasses `run-verify-stages.ts`, child pools span 32 cores). D's fixed `taskset -c 0-7` breaks <8-core hosts and thrashes `hooks:selftest --parallel=8` without lowering inner `--parallel`. Benchmarking `verify-lane-split` under the cap was C's open question, not an agreed decision.

## Changes to Q1–Q3 picks

- **Q1 changes:** B/D's `.github/workflows/release-branch.yml` finding (untested publish on every `main` push) invalidates O1 under push-to-`main` releases, since C's 1–4 local cross-area breaks/10d would ship before nightly runs. **If per-merge releases stay, C flips to O4 + Q3 CPU cap now + D's shadow trial.** **If releases gate on a green full-verify ref, C prefers Hardened O1 (+ `hooks:selftest`) over O2r** to still block same-area breaks before `main`.
- **Q2 & Q3 unchanged.**

## Missing material question

- Does the operator reopen `wiring 3a (M1)` (auto-release per `main` merge) to gate releases behind a verified ref, and what daily `main`-red rate affecting other leaves is acceptable?

## One-line answers

1. **Yes, buildable without akrogon changes** (fixed light `merge_checks.verify`, host timer running full verify on `origin/main` to advance a `verified-main` ref/tag triggering `release-branch.yml`), **but what breaks:** unrun same-area breaks red `main` for branching leaves, `knownRedReceipt`/`mainRedCover` cannot see timer-run failures, `wiring 3a (M1)` per-merge releases stop, and current flakes (127/255 no-fix reds) stall releases with multi-commit blame ambiguity.
2. **Yes—ship the CPU cap now, ahead of the merge-gate choice:** unbounded `bun run --parallel` on `akrogon-land.slice` independently hurts O4, O1, O2r, and `verify-lane-split`, fixes cheaply in one framework leaf, and removes load-65 urgency from the gate decision.
