# Review A: shell-stall-notice

- Base reviewed: `ebf3f03b6c`
- Head reviewed: `1bf2e7ef54` (commits `cedcc10406` tests, `1bf2e7ef54` product + doc)

## Verification evidence

- Criterion proofs: `check shell-stall-criteria: 0` `check-shell-stall-criteria-1795472189647-64999.log` — 5/5 shell-stall tests green on reviewed head.
- Full file: `check fork-terminal-stop-file: 0` `check-fork-terminal-stop-file-1795472211174-67423.log` — 30/30.
- `akrogon verify` on `1bf2e7ef54`: green (`verify leaf 1bf2e7ef54...: green`).
- `p12-missing-list` flake on the pre-commit full run: `check-fork-terminal-stop-file-1795472161298-4165068.log` red → retry `check-fork-terminal-stop-file-1795472172705-8842.log` green → `inconsistent`, no cause in the leaf diff (`evaluateAgentStopOnMap` untouched).

## Judgment

- D1–D7 from `plan.md` implemented as decided. The notice branch is its own path in both the live stop handler and the early-stop drain, outside the `child-not-terminal` re-judge gate; the hook kills and refuses nothing (design exclusions held).
- `handed_back` is frozen at the held stop's own judgment instant; the drain gates on the drain-computed `conditions`, so a superseded held stop stays silent — both proven by the new tests.
- The notice names shell id and description; the dedup key matches the sibling child-notice shape; a queued shell notice is overwritten by the completion line on the dispatch's completion (D5, proven by the T-A tail).
- `invoke-contract.md` clause matches the live behavior; no other doc names this channel. No `AREA.md` in the diff.
- Criteria 1 and 2 each have green proof on the reviewed head.

## Findings

- Nit — `handed_back` upgrade seam: a `PendingSkillStop` persisted before this leaf lacks `handed_back`, so a held handed-back stop on a running shell drains silently if the bind crosses the deploy boundary. Deferred: the consequence self-heals — the drain leaves the suspension open and the worker's next stop re-judges with the ledger handback and queues the notice then; `prunePendingSkillStops` also expires old held stops, and a stop held across a deploy is a one-time upgrade seam, not a steady-state path. Promotion evidence: a case where the miss is unrecoverable (e.g. the held stop is the last stop the worker ever emits while the dispatch stays open indefinitely), or a showing that the drain should judge handback at drain time without regressing the before-handback silence (criterion 2 forbids that reading).

## Verdict

`nits`
