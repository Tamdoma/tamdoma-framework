# Verdict replay after a copy halt (#535)

## Question

Q1. How does an accept or repair_again decision for a residual recorded by a VERIFY_COPY_BOUND or VERIFY_COPY_RESIDUAL halt apply on the rerun of the unchanged verdict?
Q2. After the decision rerun, how does the halted gate record stop blocking advance-phase?

### Carries

- Contract: write-satellite-content verify.md sections 3-5 (decisions apply on the rerun of the unchanged verdict; exhaustion is never acceptance).
- Lesson: learnings/LESSONS.md 2026-10-29 (a blocking verdict stalls a walk when its only recovery is illegal in a reachable state).

## Findings

- Mechanism holds on main (A,B,C), RESIDUAL path too: halts call `persist` (.claude/skills/write-satellite-content/scripts/verify-network.ts:2502, :2510, :2515); `persistedCycle` (:2472-2480) stores the halting verdict as `verdict_snapshot` and the collected entries as `baseline`; on rerun `copyFindingReferences` (:1916-1924) returns null for a finding with no `reference`; the accept skip (:2046-2049) misses; the new-finding branch (:2058-2069) throws `COPY_VERDICT_INVALID: new finding names no changed page`.
- Decisions bind by `snapshot_reference = Number(ref.slice(1))` (:1984, :1995), the index in the halting verdict, so keeping the prior snapshot (C's opening pick, withdrawn) would bind decisions to other findings (A, C rebuttal).
- Existing tests supply `reference: 0` before acceptance (.claude/skills/write-satellite-content/test/verify-network.test.ts:2651), missing the unreferenced replay (B).
- Q2: advance-phase supersedes a failed record by a later clean completion of the same worker (.claude/workflow/scripts/advance-phase.ts:231-283); `hook-state-tracking.ts:982` stamps completion without clearing failure evidence (B). The report's hand rerun was outside a dispatch, so a further dispatch was needed (A,C). B withdrew the same-attempt-clean leaf and asks for a regression proving the sanctioned sequence (map-rebuttal-B.md R2).
- verify.md section 3 says changed is measured against the latest judged pass; code advances the baseline on halts too (A fact read).

## Taken

A's pick (autopilot, 2026-11-03), A and B agree, C withdrew its option:
Q1: when the rerun verdict's findings and `bound_evidence_sha256` equal the stored snapshot's, each finding maps to its own snapshot index before new-finding routing, so `f<i>` decisions bind; the baseline stays advanced. Covers BOUND, RESIDUAL and unanswered RESIDUAL, mixed old and new findings, repeated decisions idempotent, a changed verdict still validated as today.
Q2: no advance-phase change. One regression proves halt, then a newly admitted decision-bearing content-verify dispatch, then completion, then advance-phase succeeds with the failed attempt preserved and an unrelated failure still refusing; verify.md section 5 gains one sentence that the decision rerun runs as a fresh content-verify dispatch, if absent.
Reason: smallest change at the defect; the snapshot already holds what identity needs; the lifecycle path for failed records already exists.
Rejected: halts keep the prior snapshot (breaks decision binding); operator adds `reference` (hand edit of the verdict); matching findings by prose (merges unrelated judgments); clearing failure evidence on pass (erases unrelated failures).
Dissent: none after rebuttals.
Final-shape check 2026-11-03 (issues/chart/stale-dispatch-close/slots/final-shape-{B,C}.md): B and C hold.
Leaf review 2026-11-03: B no disagreement; C: equality test is canonical findings plus bound_evidence_sha256 (verdictSha256 struck), repair_again criterion limited to the bound halt. No decision change.
