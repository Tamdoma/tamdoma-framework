# Residue verdicts

## Question
Q1: When does a recorded gate finding or hard break stop blocking admission, completion, recheck and phase close?
- One evaluation that all four read. A finding stops blocking when a later run of the same gate for the same work replaces it, pass or fail, with its history kept, or when the operator's acceptance of it is current. A hard break stops blocking when a later completed attempt on the same handoff, or a newer handoff for the same phase and skill, replaced it. An unfinished rerun or an unrelated handoff never clears it (B,C 2026-10-15, A agreed).
- Patch each reader's gap separately: completion learns acceptance, findings clear on any run, close learns stale hard breaks.

### Carries
- Lock, [accepted-residue](../../phase-outcomes/forks/accepted-residue.md) line 33: a still-live hard break stays blocking.
- Lock, new-rules-pilot (merged on main `e5c0d452d`): a failed record blocks close until a later same-skill dispatch supersedes it or the operator accepts it.
- Lock, agent-latitude [check-retirement](../../agent-latitude/forks/check-retirement.md) Taken 2a: the operator decides every change to what blocks. This fork removes or demotes no check. It makes the outflows the operator already decided (acceptance, supersession) reach every reader. Every check keeps blocking while its evidence is live.
- Related: dispatch-records [terminal-evidence](../../dispatch-records/forks/terminal-evidence.md) Q2, which owns re-reading a dispatch record's verdict.

## Findings
Re-grounded at `e5c0d452d`, 2026-10-17 (door Explore, A checked the lines a decision depends on):
- Admission honors an accepted-current finding (`verification-gate-failure.ts:47-50`). `skill-completion.ts` never calls `residueDisposition`, and `failGate` (`:1174-1199`) records the finding regardless (#240 item 2, S2). Not traced: the `residueDisposition` call in `deliverable-verification.ts:527`.
- `clearGateFindings` runs only on a pass (`skill-completion.ts:1459`, `:1539`), so a binding-error finding outlives a later correctly bound failing run (#240 item 4, S4).
- Acceptance is pinned to the bindings at answer time (`residue-triage.ts:210-211`) and voided on a bindings mismatch (`:450-453`). The bindings refresh C named in `record-residue-acceptance.ts` is gone, so S4 needs no acceptance rewrite.
- A hard break is always current (`residue-triage.ts:439`). `recordExcusedByAcceptance` (`advance-phase.ts:216-226`) counts every problem carrying the dispatch key, which for a slot dispatch is the handoff key. The pilot's `recordSuperseded` (`:231-240`) needs a separate later record with no `failure_evidence`. `isStaleHardBreak` (`:535-542`) treats a window that still has `failure_evidence` as live and runs only in `triageRefusals` (`:669`), not in the plain-phase loop (`:770-775`). So a same-handoff rerun that ends with accepted residue still leaves the old hard break counted (#261).
- Not checked: whether a same-handoff rerun replaces or keeps the earlier attempt's `failure_evidence` in the window ("same-handoff reruns overwrite the window", `advance-phase.ts:533`). It decides whether #261's observed clean-rerun case is already fixed on main.
- Comment and code differ: `advance-phase.ts:211-215` says the coverage rule "never consults acceptance", while `checkManifestRule` uses `acceptedCoverageUnits` (`:393-394`).

## Taken
2026-10-17, A's pick in autopilot (not an operator answer), after [merged](../slots/forks-merged.md) from A's fork notes and [B](../slots/forks-B.md), [B's rebuttal](../slots/forks-rebuttal-B.md).

1. One evaluation that admission, completion, recheck and phase close all read (A,B).
   1. Same work means the same workspace walk, phase entry, skill and gate, plus the unit for unit-scoped phases. Gate id or handoff path alone never relates two runs (B R6). Today's clear matches only skill and gate (`hook-state-tracking.ts:1248`) and receipts add only phase (`:923`). Those are the identities to repair.
   2. A finished run of the same gate for the same work replaces the earlier active findings, pass or fail. A failing replacement blocks on its own new findings unless they are accepted. History is kept and never re-enters the active set (B R4).
   3. Acceptance is current only for its own evidence, phase entry, bindings and artifacts. Where the current phase entry is known, an acceptance stamped with a null entry time is not current (`residue-triage.ts:443`). Contexts with no blueprint entry keep today's null handling (B R5).
   4. A hard break stays blocking until a later completed attempt that satisfied the same work, or a newer handoff for the same phase and skill, replaced it. A missing window or one without failure evidence is not proof of replacement (`advance-phase.ts:535-541`) (B). A still-live hard break is never acceptable (accepted-residue lock).
   5. Completion keeps the failing gate result as evidence and takes the blocking decision from the shared evaluation, not from the exit code alone (B).
   Rejected: patching each reader separately, because each reader would keep its own meaning of "current" (A,B).
   Reason: one sensor for "is this evidence still live" removes the reader disagreement behind #240 items 2 and 4 and #261. No check is removed or demoted, so check-retirement 2a is kept.
