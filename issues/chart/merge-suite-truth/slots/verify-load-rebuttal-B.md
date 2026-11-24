# Rebuttal: merge-suite-truth / verify-load, slot B

Checked 2026-11-23 on HEAD `cd021adb3d`. Akrogon moved from release `ddff2ddccc` to `079d4447d9` since my notes. The akrogon lines cited below were re-read on `079d4447d9`.

## R1. Q2 Evidence: "so most pressure comes from outside the verify (B)"

I did not write this conclusion. My notes hold the two facts and leave the source open as Q2x. The facts do not support it.

- "171 of 184 ran with no other merge verify" counts other merge verifies only. It says nothing about leaf `cheap` runs or agent sessions.
- Load 20-40 with no merge running is a base. It does not size what the verify adds: 13 lanes at once (`package.json:193`, `framework:verify:core`) plus `--parallel=8` inside `hooks:selftest` (`package.json:8`).
- No record splits the two. A `merge-attempts.jsonl` row holds one `pressure.cpu` total per attempt.

Ask: drop the conclusion or tag it to its author. Keep the two facts and Q2x.

## R2. Q2 Differ: "B and C want the cap connected"

This overstates my pick. I set the cap only if M1 and M2 still show load reds after Q1 lands. Until then my action equals A's O3: no lane change, with the measure that reopens it. A's pitfall on a conditional leaf is met the same way. The measure is a chart step, and the leaf is cut only after it. The one real difference between A and me is O2.

## R3. Q2 O2: delete the limit machinery as "behavior-neutral removal" (A)

I disagree with doing it in this chart. It is neutral only while nothing sets the variable, and it removes the one-line test of Q2x before M1 and M2 are read. That test is `env TAMDOMA_VERIFY_JOBS=<N>` in `merge_checks.verify` (`issues/config.yaml:12`). The limit landed on 2026-11-18 (f9c52f7519) with its own tests (`run-with-root-state-guard.test.ts`, "TAMDOMA_VERIFY_JOBS caps running lanes" and its neighbours). Order: Q1, read M1 and M2, then delete only if the reds are gone or the measure shows the load is outside.

## R4. Q2 O1 and Q3 O2: `process.execPath` at `run-verify-stages.ts:77` and `verify-history-free.test.ts:33` (C)

Both are outside the #851 class. `spawnLane` at `run-verify-stages.ts:77` passes `stdio` only, so it inherits `PATH`. The `spawn` helper at `verify-history-free.test.ts:33` always gets `consumerEnv()`, a copy of `process.env` with four keys deleted and `PATH` kept (`:46-53`). Neither belongs in the #851 leaf. The #851 class is a spawn under `scriptEnv(consumer)`, which exists only at `capture-audit.ts:196` and `:313`.

## R5. Q5 G2: file `tested_top` on red rows (A,C)

I hold "drop", with one more fact. Red merge rows already carry the commit. `verify-runs.jsonl` has 1499 `scope: merge` rows, each with `sha` and `tree`, and red ones record `commands[].exit: 1` (example: `sha` c8275085, `tree` 3927ad2f). Akrogon sets `tested_top` only after a green verify (`phase.ts:761`) and the land check reads it as "this top was tested" (`phase.ts:812-813`). Writing it on red rows changes what that check reads.

## No disagreement

Q1, Q3 O1 and O3, Q4, Q5 G1 and G3, and the extra question.
