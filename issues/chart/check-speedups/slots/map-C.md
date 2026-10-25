# Seat C map — merge `framework:verify` wall time is the measured sink

## Baseline (all measured, files cited)

- `issues/verify-runs.jsonl`: merge-scope runs n=504, avg 416s, total 58.3h; leaf scope n=699, avg 32s, total 6.2h. Failing merge runs cost the same as passing (med 311s vs 351s) because `bun run --no-exit-on-error` executes every lane to completion.
- `issues/merge-attempts.jsonl`: 495 attempts, 184 red (37%), 119 holders merged only after >=1 red verify. Each red burns a full ~400s run plus a repair cycle.
- Live measurement (32-core box, tree has pre-existing fails so times are the load-free floor):
  - Critical path ≈150s: `rest-c` 150s, `rest-d` 149s, `rest-b` 130s, `test:render-satellite` 122s, `rest-a` 109s, `test:playback-probe` 101s, `test:motion-probe` 101s, `test:cf-workers-deploy` 108s.
  - Per-task walls inside lanes: `test:satellite-network` 106s, `test:satellite-network-plan` 61s, `test:audit-design-impeccable` 57s, `test:satellite-update-discard` 32s, `test:cf-pages-deploy` ~25s, `test:meta-content-coverage` 63s.
- `--parallel=4` experiments, all green except pre-existing tree fails:
  - `test:satellite-network`: 106s → 23s (127 tests / 23 files). Each test file owns a unique mkdtemp spec root (`createTempProjectRoot` / `setTestSpecRoot`), so same-name networks across files cannot collide.
  - `test:satellite-network-plan`: 39s serial → 17.5s parallel (same one pre-existing fail in both).
  - `test:satellite-update-discard`: 32s → 2.4s.
  - `test:cf-pages-deploy`: ~25s → 9.3s (158+skip pass).
  - `test:meta-content-coverage` (test-verify dir): 63s → 35s.
  - `test:render-satellite`: `--parallel=4` → `--parallel=8` gives 122s → 65s; the extra fails appear identically when its files run serially (favicon-e2e 5 fails serial), i.e. tree state, not concurrency.

## C1 (primary): parallelize the six heaviest leaf tasks and re-deal the four rest lanes

1. **Change.** In `package.json`: add `--parallel=4` to `test:satellite-network`, `test:satellite-network-plan`, `test:satellite-update-discard`, `test:cf-pages-deploy`, `test:meta-content-coverage`; raise `test:render-satellite` to `--parallel=8`; move `test:audit-design-impeccable`, `test:satellite-network`, `test:satellite-network-plan`, `test:cf-pages-deploy` out of their `rest-*` chains into floor-level members of `framework:verify:core` so no sequential lane exceeds ~90s.
2. **Baseline.** Merge verify avg 416s (`issues/verify-runs.jsonl`, python delta over start/end); idle critical path 150s (timed this session). Moves speed; secondarily quality (shorter runs = less load-shaped flake exposure).
3. **Gain.** Idle floor 190s (30s cheap + 150s critical) → ~125s (−34%). Modelling verify wall ≈ 40s setup + 2.7x×critical for contention: 416 → ~330s (−21%). If contention is additive rather than multiplicative the gain is larger. Even the conservative model clears 20%.
4. **Mechanism.** `framework:verify:core` (`package.json`) runs 14 parallel members but four of them are `--sequential` chains of ~30 tasks each; lane membership was re-dealt by task *count*, not duration (commit ab5a3874f kept "the re-dealt rest lanes"). Single-task durations of 25–106s sit serially inside lanes while 20+ cores idle; `bun test` defaults to one file at a time so the parallel flag that already powers `hooks:selftest` (8 workers) and `test:render-satellite` (4 workers) was never applied to the skill/workspaces dirs.
5. **Risks.** (a) New browser/process concurrency could add flakes — mitigated: satellite-network dirs are process-light, each file owns a temp spec root, and all five additions measured green this session; render-satellite already runs browsers at 4 workers. (b) Peak workers roughly doubles (~14→~28) during rest-lane tail; akrogon admits runs against a 48 GiB memory budget, and these are test processes of ~200–500MB — headroom exists at 123 GiB but the leaf should watch `akrogon` admission logs on the first runs; falling back to `--parallel=4` on render-satellite still leaves the deal at ~−25%. (c) `test:render-satellite` at 8 workers showed 12 fails vs 3 at 4 — verified pre-existing (same files fail serially on this dirty tree).
6. **Proof.** Leaf records `verify-stage` wall_time lines plus per-lane `time` around each member in its worktree, compares against the last-30 merge-verify median from `verify-runs.jsonl`, and must show new critical path ≤ ~80% of the old 150s. Deliberate break: revert the lane edit → critical path returns to ~150s; remove a `--parallel` flag → that task's wall multiplies back.
7. **Confidence: high** on the mechanism and idle numbers (all measured live); medium on the 20% wall-time claim under production load — the leaf's fresh-worktree `framework:verify` run and the next ~20 merge verifies in `timings.jsonl` settle it. What would change my mind: admission pressure or new flakes appearing on the first real merges; the mitigations are per-flag reverts.

## C2 (secondary): collapse `framework:verify`'s two serial stages into one parallel stage

1. **Change.** `framework:verify` currently runs `run-verify-stages.ts -- bun run framework:verify:cheap -- bun run framework:verify:core` serially; make it a single `bun run --parallel --no-exit-on-error` over both stage bodies (or one extra parallel member `framework:verify:cheap` inside a parallel wrapper). `issues/config.yaml` leaf `cheap` check is untouched.
2. **Baseline.** Same merge-verify runs: ~30s of every run is the serial cheap stage (leaf-scope cheap avg 29.8s, n=836, `issues/timings.jsonl`).
3. **Gain.** ~30s/416s ≈ 7% wall on passes; on fails it is neutral (core already runs fully on cheap-red runs only when cheap passes — red cheap runs end early today, so this slightly *increases* cost of cheap-red merges, ~5% of merge runs). Does not clear 20% alone.
4. **Mechanism.** `run-verify-stages.ts` executes stages in order and skips later stages on failure — the serial split exists only to save core compute when cheap fails, which is rare (4% of merge runs).
5. **Risks.** Merge runs where cheap fails now also pay core compute (~5% of runs, −~2% net). Stage-boundary logging (`verify-stage` lines) disappears; downstream parsers may read it. Tests pin the staged shape (`run-with-root-state-guard.test.ts:58`, `verify-aliases.test.ts:12`) and would need updating.
6. **Proof.** `verify-stage` wall_time sum vs today; break = revert.
7. **Confidence: medium.** Worth folding into C1's leaf as a second paragraph, not a standalone leaf.

## C3 (fallback, smallest diff): extract `test:satellite-network` from `rest-d` and parallelize it

1. **Change.** `test:satellite-network` gets `--parallel=4` and moves from `rest-d` to a floor member of `framework:verify:core`.
2. **Baseline / gain.** rest-d 149s → ~43s; critical path becomes `test:render-satellite` 122s → rest-c 150s still dominates unless `test:satellite-network-plan` also moves (then ~130s). Idle gain ~15%, under 20% — insufficient alone; useful only if C1 is judged too broad.
3. **Mechanism/risk/proof.** Same as C1, subset.
4. **Confidence: high** on measurement; low on clearing the bar.

## Forks for the operator

- **F1.** Parallelism ceiling: C1 doubles peak test workers during the lane tail. If the 48 GiB admission budget or browser stability trumps wall time, cap render-satellite at 4 and accept ~−25%.
- **F2.** Whether `framework:verify`'s cheap-first serial gate is deliberate policy (save compute on cheap-red merges) or accident; C2 trades ~2% extra fail cost for ~7% pass speed.
- **F3.** `akrogon flaky` history is stale — its top entry (`handoff-schema-subroutine-contracts`, 15 units) was deleted by 9247e844a. If a fresh flake exists, fixing it may beat C1 on quality axis; no current data names one.

## Practitioner questions

- Q1: Does `bun run --parallel` under `--no-exit-on-error` hold memory steady or fan all 14 members at once? (Measured: all at once — fine here.)
- Q2: Do merge worktrees share a bun module cache that makes `--parallel` speedups differ from this timing box? Workers pay per-file module load; speedup holds.
- Q3: Is `test:playback-probe`'s 68s `pause persistence` test (real Chrome, hidden-tab IO polling) reducible? It is the residual critical path after C1; splitting it costs a second browser launch, so ~−35s max.

## Evidence tiers

- Operator tier: `issues/verify-runs.jsonl`, `issues/timings.jsonl`, `issues/merge-attempts.jsonl` aggregates — measured.
- Practitioner tier: per-lane and per-task timings I produced by running all 14 `framework:verify:core` members live; `git show` of ab5a3874f/f6713dfd6 for the 4-worker and count-based re-deal history; `satellite-ledger-concurrency.test.ts` read for the spawn-per-iteration mechanism.
- Better-than-training: `--parallel` semantics verified via `bun test --help` and live runs on this exact bun build (1.4.3-canary.1).
- Model-knowledge: contention model (2.7x) — estimate only; the leaf must re-measure, per C1 §6.
