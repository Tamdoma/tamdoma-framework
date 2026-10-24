# Merged opening map: accepted-residue-phase

Sources: map-A.md, map-B.md, map-C.md (blind, 2026-10-21, HEAD 5ccdda904).

## Cause (A,B,C)

Confirmed in live code. `readResidueFreshness` carries only the active entry time (residue-triage.ts:82-85). `residueDisposition` voids on any entry mismatch without checking the acceptance's phase (residue-triage.ts:451-453). The Skill rule judges every unretired checker problem of every phase with that one value (verification-gate-failure.ts:41, 83-91). Close judges with the closing entry (advance-phase.ts:699), so close and admission disagree on one acceptance. (A,B,C)
The block came from the orphan-problem loop because acceptance deletes the pending finding (record-residue-acceptance.ts:154). (B,C)
B ran the real `residueDisposition` in memory: accepted at entry 100, void at entry 200. (B)
#240's delivery (32c0c992f, 82bdfcc5d) did not cover this transition. (B)
No close path (advance-phase.ts:892, posttool-core.ts:474, hook-state-checkpoint.ts:403) touches triage_problems. (C)

## Operator lock found (C), verified by A

issues/chart/phase-outcomes/forks/accepted-residue.md Taken, operator 2026-10-06: "a changed artifact or re-entry voids it"; "one scope-aware disposition check is read by close, Skill admission and effort reconciliation; acceptance is never recorded as retirement."

## F-fix: where the fix lives

- Phase-aware freshness inside `residueDisposition`; entry-time void only when the problem's phase is the current entry's phase. Heals stalled walks with no state write, covers every reader and every close path. (A,C)
- Retire accepted-current problems on successful close; terminal history; later artifact change cannot revive. (B) Conflicts with the lock "acceptance is never recorded as retirement"; needs a write in every close path (C F6 lists three); stalled walks need a separate repair (B D3).
- Gate-only filter by current phase. Rejected by all: other readers keep the bug, unaccepted old problems get silently dropped. (A,B,C)
- Restamp `entered_at` on advance. Rejected: rewrites the operator record. (C)
- Retire at acceptance time. Rejected. (B)

## F-identity: what "current entry's phase" means

- Current slot's phase set (cohort-safe: siblings share one entry time; a re-entered sibling still voids). (A)
- Snapshot phase name only; cohort siblings fall outside it and stay honored. (C) Weakness: a re-entered cohort sibling not named by the snapshot keeps an old-entry acceptance. (A)
- Blueprint plus phase: problems carry no blueprint field; out of proportion; named residual risk. (C)

## F-revival: later phase changes the accepted problem's bound artifact or bindings

- Keep live currency; operator lock says a changed artifact voids. Checker problem `location` is `checker:<gate>:<finding>`, so revival only through bindings. (C, A agrees given the lock)
- Terminal at close. (B) Needs an operator reversal of the lock.

## F-message: block advice "Re-run its skill" is wrong after advance (C D4)

- Change the message for foreign-phase blocks. (C)
- Leave as is; destination is accepted residue only. (A)

## Pitfalls (merged)

- Re-entry of the accepted phase still voids; residue-disposition-branches.test.ts:159 guards it. (A,B,C)
- Unaccepted old-phase checker problems still block. (A,B,C)
- Null entry stamps under a known entry stay void for the problem's own phase. (B,C)
- `{ phaseEnteredAt }` literal callers in advance-phase.ts judge only the closing phase's own problems; missing field keeps today's rule. (A,C)
- Prove through the real acceptance CLI, advance and Skill rule, not a helper alone. (B,C)
- `--print-report` stops listing the accepted old problem. (C)

## Recorded only

- Effort-failure leg of the same rule is global and entry-based; maybe the same class. (C Q3)
- Block message could name a voided acceptance's operator words on re-entry. (C Q4)
